import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ROOM_ZONES } from '../data/airportData';
import { ActiveCallState, CameraPreset, ViewMode } from '../types/pabx';
import {
  buildBaggageCart,
  buildCommercialAircraft,
  buildConsoleStation,
  buildCoreSwitchRack,
  buildDeskSet,
  buildExternalTelecomInfrastructure,
  buildFieldOperatorWithDevice,
  buildMdfOrIdfRack,
  buildServerRack,
  buildTelephone,
  buildUpsUnit,
  buildWirelessInfra,
  createModelMaterials,
} from './models';
import {
  createApronTarmacTexture,
  createRaisedFloorTexture,
  createRunwayTexture,
  createTaxiwayTexture,
  createTerrazzoTexture,
} from './textures';

export interface SceneCallbacks {
  onSelectRoom: (roomId: string) => void;
  onSelectDevice: (deviceId: string, roomId: string) => void;
  onLabelsUpdate: (
    labels: Array<{
      id: string;
      code: string;
      shortName: string;
      category: string;
      x: number;
      y: number;
      visible: boolean;
    }>
  ) => void;
}

export interface SceneSimulationState {
  viewMode: ViewMode;
  focusedRoomId: string | null;
  selectedDeviceId: string | null;
  activeCall: ActiveCallState | null;
  primaryServerFailed: boolean;
  upsOnBattery: boolean;
  showCables: boolean;
}

const _projVec = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class AirportPabxScene {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private clock = new THREE.Clock();
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private frameId = 0;
  private disposed = false;

  // Camera smooth transition target
  private camTransitionActive = false;
  private camTargetPos = new THREE.Vector3(4, 27, 42);
  private camTargetLook = new THREE.Vector3(2, 1, 9);

  // Interactive & animated refs
  private roomFloorMeshes: THREE.Object3D[] = [];
  private deviceGroups = new Map<string, THREE.Object3D>();
  private phoneRefs = new Map<
    string,
    { handsetGroup: THREE.Group; ringLedMat: THREE.MeshStandardMaterial }
  >();
  private primaryServerLeds: {
    statusLedMat: THREE.MeshStandardMaterial;
    beaconMat: THREE.MeshStandardMaterial;
  } | null = null;
  private standbyServerLeds: {
    statusLedMat: THREE.MeshStandardMaterial;
    beaconMat: THREE.MeshStandardMaterial;
  } | null = null;
  private upsLedMat: THREE.MeshStandardMaterial | null = null;
  private switchBlinkLeds: THREE.MeshStandardMaterial[] = [];
  private runwayAircraft: {
    group: THREE.Group;
    landingGearGroup: THREE.Group;
    strobeMat: THREE.MeshStandardMaterial;
  } | null = null;
  private parkedAircraftStrobe: THREE.MeshStandardMaterial | null = null;
  private runwayEdgeLightMat: THREE.MeshStandardMaterial | null = null;

  // RF Wave rings
  private rfWaveRings: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    phase: number;
    zoneId: string;
  }> = [];

  // Static network cable groups & active call dynamic route
  private networkOverlayGroup = new THREE.Group();
  private activeRouteGroup = new THREE.Group();
  private activeRouteCurves: THREE.CatmullRomCurve3[] = [];
  private signalPackets: THREE.Mesh[] = [];
  private activeCallSignature = '';
  private simState: SceneSimulationState = {
    viewMode: 'overview',
    focusedRoomId: null,
    selectedDeviceId: null,
    activeCall: null,
    primaryServerFailed: false,
    upsOnBattery: false,
    showCables: true,
  };

  // Pointer tracking to differentiate drag vs click
  private pointerDownPos = { x: 0, y: 0 };
  private lastHoverCheck = 0;

  // Node world anchors for routing paths (all calls pass through Server PABX)
  private deviceAnchors = new Map<string, THREE.Vector3>();

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x2b1528);
    this.scene.fog = new THREE.FogExp2(0x2b1528, 0.0058);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.2, 260);
    this.camera.position.copy(this.camTargetPos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 95;
    this.controls.target.copy(this.camTargetLook);
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.camTransitionActive = false;
    });

    this.raycaster.layers.enable(1);

    this.setupLighting();
    this.buildAirportCampus();
    this.buildStaticNetworkPaths();
    this.scene.add(this.networkOverlayGroup);
    this.scene.add(this.activeRouteGroup);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.tick();
  }

  private setupLighting() {
    const hemi = new THREE.HemisphereLight(0xfbcfe8, 0x3b1d35, 0.8);
    hemi.position.set(0, 40, 0);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1f6, 1.5);
    keyLight.position.set(22, 38, 28);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -54;
    keyLight.shadow.camera.right = 54;
    keyLight.shadow.camera.top = 40;
    keyLight.shadow.camera.bottom = -38;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 130;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf472b6, 0.65);
    rimLight.position.set(-28, 18, -24);
    this.scene.add(rimLight);
  }

  private buildAirportCampus() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const mats = createModelMaterials(this.isSoftwareGl);

    // 1. Extended Apron, Taxiway & Runway Ground Terrain
    const tarmacTex = createApronTarmacTexture(maxAniso);
    const groundMat = new THREE.MeshStandardMaterial({
      map: tarmacTex,
      roughness: 0.88,
      metalness: 0.06,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(195, 145), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, 12);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Perimeter apron safety bollards (leave west & east taxiways unobstructed)
    const bollardGeo = new THREE.CylinderGeometry(0.08, 0.1, 0.7, 8);
    const bollardMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.4,
      metalness: 0.3,
    });
    const bollardInst = new THREE.InstancedMesh(bollardGeo, bollardMat, 18);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 18; i++) {
      dummy.position.set(-15.5 + i * 2.05, 0.35, 18.6);
      dummy.updateMatrix();
      bollardInst.setMatrixAt(i, dummy.matrix);
    }
    bollardInst.computeBoundingSphere();
    this.scene.add(bollardInst);

    // 1B. Runway 09/27, Taxiway Connectors & Runway Edge/Threshold Lights
    const runwayShoulder = new THREE.Mesh(
      new THREE.BoxGeometry(128, 0.02, 13.6),
      new THREE.MeshStandardMaterial({ color: 0x3a2035, roughness: 0.92, metalness: 0.04 })
    );
    runwayShoulder.position.set(0, 0.01, 34.5);
    runwayShoulder.receiveShadow = true;
    this.scene.add(runwayShoulder);

    const runwayTex = createRunwayTexture(maxAniso);
    const runwayMat = new THREE.MeshStandardMaterial({
      map: runwayTex,
      roughness: 0.82,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const runway = new THREE.Mesh(new THREE.PlaneGeometry(124, 11.4), runwayMat);
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(0, 0.032, 34.5);
    runway.receiveShadow = true;
    this.scene.add(runway);

    // Taxiway connectors linking Apron <-> Runway
    const taxiTex = createTaxiwayTexture(maxAniso);
    const taxiMat = new THREE.MeshStandardMaterial({
      map: taxiTex,
      roughness: 0.85,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    for (const tx of [-21.5, 25.5]) {
      const connector = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 11.4), taxiMat);
      connector.rotation.x = -Math.PI / 2;
      connector.position.set(tx, 0.026, 23.6);
      connector.receiveShadow = true;
      this.scene.add(connector);
    }

    const apronLaneTex = taxiTex.clone();
    apronLaneTex.needsUpdate = true;
    apronLaneTex.repeat.set(1, 5);
    const apronLane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 54),
      new THREE.MeshStandardMaterial({
        map: apronLaneTex,
        roughness: 0.85,
        metalness: 0.06,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    apronLane.rotation.x = -Math.PI / 2;
    apronLane.rotation.z = Math.PI / 2;
    apronLane.position.set(3.5, 0.022, 21.0);
    apronLane.receiveShadow = true;
    this.scene.add(apronLane);

    // Runway Edge Lights (44 instances)
    const edgeLightGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.24, 8);
    this.runwayEdgeLightMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    });
    const edgeLightInst = new THREE.InstancedMesh(edgeLightGeo, this.runwayEdgeLightMat, 44);
    let lightIdx = 0;
    for (let i = 0; i < 22; i++) {
      const lx = -58 + i * (116 / 21);
      for (const lz of [28.5, 40.5]) {
        dummy.position.set(lx, 0.12, lz);
        dummy.updateMatrix();
        edgeLightInst.setMatrixAt(lightIdx++, dummy.matrix);
      }
    }
    edgeLightInst.computeBoundingSphere();
    this.scene.add(edgeLightInst);

    // Runway Threshold Green/Rose Approach Lights
    const threshMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 1.8,
      roughness: 0.25,
    });
    const threshInst = new THREE.InstancedMesh(edgeLightGeo, threshMat, 20);
    let tIdx = 0;
    for (let i = 0; i < 10; i++) {
      const lz = 29.5 + i * 1.1;
      for (const lx of [-62.2, 62.2]) {
        dummy.position.set(lx, 0.12, lz);
        dummy.updateMatrix();
        threshInst.setMatrixAt(tIdx++, dummy.matrix);
      }
    }
    threshInst.computeBoundingSphere();
    this.scene.add(threshInst);

    // 1C. Parked Commercial Jet at Apron Gate Stand (near Zona 8 Ground Handling)
    const parkedJet = buildCommercialAircraft(mats, 0xf472b6);
    parkedJet.group.scale.setScalar(0.84);
    parkedJet.group.position.set(28.5, 0.0, 12.8);
    parkedJet.group.rotation.y = Math.PI * 0.84;
    this.parkedAircraftStrobe = parkedJet.strobeMat;
    this.scene.add(parkedJet.group);

    // 1D. Active Animated Commercial Jet on Runway 09/27
    this.runwayAircraft = buildCommercialAircraft(mats, 0xec4899);
    this.runwayAircraft.group.scale.setScalar(0.92);
    this.runwayAircraft.group.position.set(-44, 0.03, 34.5);
    this.scene.add(this.runwayAircraft.group);

    // 2. Main Terminal Building Plinth
    const buildingPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(33.5, 0.14, 21.5),
      new THREE.MeshStandardMaterial({ color: 0x7a4267, roughness: 0.72, metalness: 0.12 })
    );
    buildingPlinth.position.set(2.0, 0.07, -3.0);
    buildingPlinth.receiveShadow = true;
    this.scene.add(buildingPlinth);

    // Helper for cutaway room floor + translucent architectural walls
    const raisedFloorTex = createRaisedFloorTexture(maxAniso);
    const terrazzoTex = createTerrazzoTexture('#57304d', maxAniso);
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xf9a8d4,
      roughness: 0.55,
      metalness: 0.08,
    });
    const glassWallMat = new THREE.MeshPhysicalMaterial({
      color: 0xfce7f3,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: this.isSoftwareGl ? 0.3 : 0.28,
      depthWrite: false,
    });

    const addRoomShell = (
      roomId: string,
      cx: number,
      cz: number,
      w: number,
      d: number,
      h: number,
      floorMat: THREE.Material,
      accentColor: number
    ) => {
      const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), floorMat);
      floor.position.set(cx, 0.15, cz);
      floor.receiveShadow = true;
      floor.layers.enable(1);
      floor.userData.roomId = roomId;
      this.roomFloorMeshes.push(floor);
      this.scene.add(floor);

      // Floor perimeter accent trim
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.08, 0.03, d + 0.08),
        new THREE.MeshStandardMaterial({
          color: accentColor,
          emissive: accentColor,
          emissiveIntensity: 0.35,
          roughness: 0.4,
        })
      );
      trim.position.set(cx, 0.135, cz);
      this.scene.add(trim);

      // Back wall (North, full height) & Side walls (cutaway stepped height so interior stays visible)
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), wallMat);
      backWall.position.set(cx, 0.15 + h / 2, cz - d / 2);
      backWall.castShadow = true;
      backWall.receiveShadow = true;

      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, h * 0.68, d), wallMat);
      leftWall.position.set(cx - w / 2, 0.15 + (h * 0.68) / 2, cz);
      leftWall.castShadow = true;
      leftWall.receiveShadow = true;

      const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, h * 0.68, d), wallMat);
      rightWall.position.set(cx + w / 2, 0.15 + (h * 0.68) / 2, cz);
      rightWall.castShadow = true;
      rightWall.receiveShadow = true;

      // Front cutaway glass facade (low curtain wall so view is unobstructed)
      const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.42, 0.08), glassWallMat);
      frontGlass.position.set(cx, 0.15 + (h * 0.42) / 2, cz + d / 2);

      // Subtle roof cornice frame (open top cutaway)
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.14, 0.28), mats.darkSteel);
      cornice.position.set(cx, 0.15 + h, cz - d / 2);

      this.scene.add(backWall, leftWall, rightWall, frontGlass, cornice);
    };

    // ==================== A. ZONA EKSTERNAL ====================
    const extPad = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 0.12, 9.5),
      new THREE.MeshStandardMaterial({ color: 0x522d48, roughness: 0.8 })
    );
    extPad.position.set(-25, 0.06, -2);
    extPad.receiveShadow = true;
    extPad.layers.enable(1);
    extPad.userData.roomId = 'zona-eksternal';
    this.roomFloorMeshes.push(extPad);
    this.scene.add(extPad);

    const { pstnGroup, sipGroup, gwGroup } = buildExternalTelecomInfrastructure(
      mats,
      'zona-eksternal'
    );
    pstnGroup.position.set(-27, 0.12, -4.5);
    sipGroup.position.set(-23.5, 0.12, -4.2);
    gwGroup.position.set(-23.2, 0.12, 0.6);
    this.scene.add(pstnGroup, sipGroup, gwGroup);
    this.deviceGroups.set('dev-pstn', pstnGroup);
    this.deviceGroups.set('dev-sip-trunk', sipGroup);
    this.deviceGroups.set('dev-gateway-fxo', gwGroup);
    this.deviceAnchors.set('dev-pstn', new THREE.Vector3(-27, 1.5, -4.5));
    this.deviceAnchors.set('dev-sip-trunk', new THREE.Vector3(-23.5, 1.2, -4.2));
    this.deviceAnchors.set('dev-gateway-fxo', new THREE.Vector3(-23.2, 1.0, 0.6));

    // ==================== B. RUANG SERVER UTAMA ====================
    addRoomShell(
      'ruang-server',
      -8.5,
      -8.5,
      11.0,
      8.8,
      3.4,
      new THREE.MeshStandardMaterial({ map: raisedFloorTex, roughness: 0.55, metalness: 0.2 }),
      0x10b981
    );

    const primaryRack = buildServerRack(mats, 'dev-pabx-active', 'ruang-server', true, maxAniso);
    primaryRack.group.position.set(-11.8, 0.18, -11.0);
    this.scene.add(primaryRack.group);
    this.primaryServerLeds = {
      statusLedMat: primaryRack.statusLedMat,
      beaconMat: primaryRack.beaconMat,
    };
    this.deviceGroups.set('dev-pabx-active', primaryRack.group);
    this.deviceAnchors.set('dev-pabx-active', new THREE.Vector3(-11.8, 1.5, -11.0));

    const standbyRack = buildServerRack(mats, 'dev-pabx-standby', 'ruang-server', false, maxAniso);
    standbyRack.group.position.set(-9.8, 0.18, -11.0);
    this.scene.add(standbyRack.group);
    this.standbyServerLeds = {
      statusLedMat: standbyRack.statusLedMat,
      beaconMat: standbyRack.beaconMat,
    };
    this.deviceGroups.set('dev-pabx-standby', standbyRack.group);
    this.deviceAnchors.set('dev-pabx-standby', new THREE.Vector3(-9.8, 1.5, -11.0));

    const coreSwitch = buildCoreSwitchRack(mats, 'dev-switch-utama', 'ruang-server', maxAniso);
    coreSwitch.group.position.set(-7.6, 0.18, -11.0);
    this.scene.add(coreSwitch.group);
    this.switchBlinkLeds = coreSwitch.blinkLeds;
    this.deviceGroups.set('dev-switch-utama', coreSwitch.group);
    this.deviceAnchors.set('dev-switch-utama', new THREE.Vector3(-7.6, 1.4, -11.0));

    const mdfRack = buildMdfOrIdfRack(mats, 'dev-mdf', 'ruang-server', true, maxAniso);
    mdfRack.position.set(-5.0, 0.18, -11.0);
    this.scene.add(mdfRack);
    this.deviceGroups.set('dev-mdf', mdfRack);
    this.deviceAnchors.set('dev-mdf', new THREE.Vector3(-5.0, 1.3, -11.0));

    const upsUnit = buildUpsUnit(mats, 'dev-ups', 'ruang-server', maxAniso);
    upsUnit.group.position.set(-12.3, 0.18, -6.5);
    this.scene.add(upsUnit.group);
    this.upsLedMat = upsUnit.upsLedMat;
    this.deviceGroups.set('dev-ups', upsUnit.group);
    this.deviceAnchors.set('dev-ups', new THREE.Vector3(-12.3, 1.0, -6.5));

    const mgmtStation = buildConsoleStation(
      mats,
      'dev-manajemen',
      'ruang-server',
      'MANAJEMEN PABX',
      ['DIAL PLAN: 101-204', 'TRUNK: SIP + FXO/FXS', 'PRIORITAS: EXT 199', 'REDUNDANSI: HA SYNC'],
      '#10b981',
      maxAniso
    );
    mgmtStation.position.set(-8.8, 0.18, -6.3);
    this.scene.add(mgmtStation);
    this.deviceGroups.set('dev-manajemen', mgmtStation);

    const cdrStation = buildConsoleStation(
      mats,
      'dev-cdr',
      'ruang-server',
      'MODUL CDR LOGGER',
      ['CATATAN PANGGILAN', 'ASAL -> TUJUAN -> DURASI', 'MEDIA & STATUS SERVER', 'SYNC: REAL-TIME'],
      '#38bdf8',
      maxAniso
    );
    cdrStation.position.set(-5.3, 0.18, -6.3);
    this.scene.add(cdrStation);
    this.deviceGroups.set('dev-cdr', cdrStation);

    // ==================== C. RUANG PANEL IDF ====================
    addRoomShell(
      'ruang-idf',
      4.0,
      -8.5,
      9.0,
      8.8,
      3.2,
      new THREE.MeshStandardMaterial({ map: raisedFloorTex, roughness: 0.6, metalness: 0.15 }),
      0x3b82f6
    );

    const idfRack = buildMdfOrIdfRack(mats, 'dev-idf-rack', 'ruang-idf', false, maxAniso);
    idfRack.position.set(5.2, 0.18, -10.5);
    this.scene.add(idfRack);
    this.deviceGroups.set('dev-idf-rack', idfRack);
    this.deviceAnchors.set('dev-idf-rack', new THREE.Vector3(5.2, 1.3, -10.5));

    const idfBackbone = buildUpsUnit(mats, 'dev-idf-backbone', 'ruang-idf', maxAniso);
    idfBackbone.group.scale.set(0.85, 0.9, 0.85);
    idfBackbone.group.position.set(1.6, 0.18, -10.5);
    this.scene.add(idfBackbone.group);
    this.deviceGroups.set('dev-idf-backbone', idfBackbone.group);
    this.deviceAnchors.set('dev-idf-backbone', new THREE.Vector3(1.6, 1.1, -10.5));

    // ==================== D. 4 RUANGAN JALUR KABEL ====================
    const terrazzoMat = new THREE.MeshStandardMaterial({
      map: terrazzoTex,
      roughness: 0.65,
      metalness: 0.08,
    });

    // Ruangan 1: AOCC (Ext. 101)
    addRoomShell('ruang-1-aocc', -9.5, 2.2, 8.8, 8.4, 3.0, terrazzoMat, 0x2563eb);
    const aoccDesk = buildDeskSet(mats, 2.4, 1.1);
    aoccDesk.position.set(-9.5, 0.18, 1.8);
    this.scene.add(aoccDesk);
    const aoccMonitor = buildConsoleStation(
      mats,
      'dev-tel-101',
      'ruang-1-aocc',
      'AOCC TERMINAL OPS',
      ['EXT: 101 OPERATOR', 'STATUS: SIAGA KOORDINASI', 'JALUR: KABEL -> IDF -> PABX', 'AIRSIDE & GATE LINK'],
      '#38bdf8',
      maxAniso
    );
    aoccMonitor.position.set(-10.8, 0.18, 1.8);
    aoccMonitor.scale.set(0.7, 0.85, 0.7);
    this.scene.add(aoccMonitor);

    const tel101 = buildTelephone(mats, 'dev-tel-101', 'ruang-1-aocc', 'operator', maxAniso);
    tel101.group.position.set(-9.1, 0.98, 1.9);
    this.scene.add(tel101.group);
    this.deviceGroups.set('dev-tel-101', tel101.group);
    this.phoneRefs.set('dev-tel-101', {
      handsetGroup: tel101.handsetGroup,
      ringLedMat: tel101.ringLedMat,
    });
    this.deviceAnchors.set('dev-tel-101', new THREE.Vector3(-9.1, 1.1, 1.9));

    // Ruangan 2: Kantor Administrasi & Operasional (Ext. 102)
    addRoomShell('ruang-2-admin', 0.5, 2.2, 8.8, 8.4, 3.0, terrazzoMat, 0x2563eb);
    const adminDesk = buildDeskSet(mats, 2.0, 0.95);
    adminDesk.position.set(0.5, 0.18, 1.8);
    this.scene.add(adminDesk);
    const tel102 = buildTelephone(mats, 'dev-tel-102', 'ruang-2-admin', 'ip', maxAniso);
    tel102.group.position.set(0.8, 0.98, 1.85);
    this.scene.add(tel102.group);
    this.deviceGroups.set('dev-tel-102', tel102.group);
    this.phoneRefs.set('dev-tel-102', {
      handsetGroup: tel102.handsetGroup,
      ringLedMat: tel102.ringLedMat,
    });
    this.deviceAnchors.set('dev-tel-102', new THREE.Vector3(0.8, 1.1, 1.85));

    // Ruangan 3: Area Publik & Gate Terminal (Ext. 103)
    addRoomShell('ruang-3-gate', 11.5, 2.2, 10.5, 8.4, 3.0, terrazzoMat, 0x2563eb);
    // Gate podium counter + waiting benches
    const gatePodium = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.05, 0.8), mats.whitePlastic);
    gatePodium.position.set(11.5, 0.7, 0.8);
    gatePodium.castShadow = true;
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.45, 0.7), mats.fabricSeat);
    bench.position.set(11.5, 0.4, 4.2);
    bench.castShadow = true;
    // Wall pillar holding wall-mount analog phone
    const gatePillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.4, 0.65), mats.darkSteel);
    gatePillar.position.set(14.5, 1.38, 1.2);
    gatePillar.castShadow = true;
    this.scene.add(gatePodium, bench, gatePillar);

    const tel103 = buildTelephone(mats, 'dev-tel-103', 'ruang-3-gate', 'analog', maxAniso);
    tel103.group.rotation.x = Math.PI / 2;
    tel103.group.rotation.z = Math.PI / 2;
    tel103.group.position.set(14.12, 1.55, 1.2);
    this.scene.add(tel103.group);
    this.deviceGroups.set('dev-tel-103', tel103.group);
    this.phoneRefs.set('dev-tel-103', {
      handsetGroup: tel103.handsetGroup,
      ringLedMat: tel103.ringLedMat,
    });
    this.deviceAnchors.set('dev-tel-103', new THREE.Vector3(14.12, 1.55, 1.2));

    // Ruangan 4: Pos Hotline Darurat (Ext. 199)
    addRoomShell('ruang-4-hotline', 14.0, -8.5, 7.6, 8.8, 3.2, terrazzoMat, 0xef4444);
    const hotlineDesk = buildDeskSet(mats, 1.9, 0.95);
    hotlineDesk.position.set(14.0, 0.18, -8.6);
    this.scene.add(hotlineDesk);
    const tel199 = buildTelephone(mats, 'dev-tel-199', 'ruang-4-hotline', 'hotline', maxAniso);
    tel199.group.position.set(14.0, 0.98, -8.55);
    this.scene.add(tel199.group);
    this.deviceGroups.set('dev-tel-199', tel199.group);
    this.phoneRefs.set('dev-tel-199', {
      handsetGroup: tel199.handsetGroup,
      ringLedMat: tel199.ringLedMat,
    });
    this.deviceAnchors.set('dev-tel-199', new THREE.Vector3(14.0, 1.1, -8.55));

    // ==================== E. 4 ZONA JALUR NIRKABEL ====================
    const createZonePad = (roomId: string, cx: number, cz: number, colorHex: number) => {
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(7.5, 0.08, 7.8),
        new THREE.MeshStandardMaterial({ color: 0x47223e, roughness: 0.85, metalness: 0.1 })
      );
      pad.position.set(cx, 0.04, cz);
      pad.receiveShadow = true;
      pad.layers.enable(1);
      pad.userData.roomId = roomId;
      this.roomFloorMeshes.push(pad);

      const border = new THREE.Mesh(
        new THREE.BoxGeometry(7.65, 0.03, 7.95),
        new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 0.28,
        })
      );
      border.position.set(cx, 0.025, cz);
      this.scene.add(pad, border);
    };

    const addRfRingSet = (zoneId: string, origin: THREE.Vector3) => {
      for (let i = 0; i < 3; i++) {
        const ringGeo = new THREE.RingGeometry(0.45, 0.56, 32);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0xfacc15,
          transparent: true,
          opacity: 0.5,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(origin.x, 0.16, origin.z);
        this.scene.add(ring);
        this.rfWaveRings.push({ mesh: ring, mat: ringMat, phase: i * 0.33, zoneId });
      }
    };

    // Zona 5: Terminal & Apron (IP-DECT)
    createZonePad('zona-5-dect', -12, 14, 0xf59e0b);
    const dectPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 10), mats.darkSteel);
    dectPole.position.set(-12, 1.6, 11.2);
    this.scene.add(dectPole);
    const bsDect = buildWirelessInfra(mats, 'dev-bs-dect', 'zona-5-dect', 'dect', maxAniso);
    bsDect.group.position.set(-12, 2.75, 11.35);
    this.scene.add(bsDect.group);
    this.deviceGroups.set('dev-bs-dect', bsDect.group);
    this.deviceAnchors.set('dev-bs-dect', new THREE.Vector3(-12, 3.0, 11.35));

    const op201 = buildFieldOperatorWithDevice(mats, 'dev-tel-201', 'zona-5-dect', 'dect', false, maxAniso);
    op201.group.position.set(-12, 0.08, 15.0);
    op201.group.rotation.y = Math.PI;
    this.scene.add(op201.group);
    this.deviceGroups.set('dev-tel-201', op201.group);
    this.deviceAnchors.set('dev-tel-201', new THREE.Vector3(-12, 1.5, 15.0));
    addRfRingSet('zona-5-dect', new THREE.Vector3(-12, 0.15, 11.35));

    // Zona 6: Gudang & Kantor Luar (Wi-Fi)
    createZonePad('zona-6-wifi', -2, 14, 0xf59e0b);
    const crate1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 1.1), mats.woodDesk);
    crate1.position.set(-3.8, 0.58, 12.2);
    crate1.castShadow = true;
    const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.95), mats.hiVisOrange);
    crate2.position.set(-3.7, 1.5, 12.2);
    crate2.castShadow = true;
    const wifiMast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.1, 10), mats.darkSteel);
    wifiMast.position.set(-2, 1.55, 11.3);
    this.scene.add(crate1, crate2, wifiMast);

    const apWifi = buildWirelessInfra(mats, 'dev-ap-wifi', 'zona-6-wifi', 'wifi', maxAniso);
    apWifi.group.position.set(-2, 3.1, 11.3);
    this.scene.add(apWifi.group);
    this.deviceGroups.set('dev-ap-wifi', apWifi.group);
    this.deviceAnchors.set('dev-ap-wifi', new THREE.Vector3(-2, 3.1, 11.3));

    const op202 = buildFieldOperatorWithDevice(
      mats,
      'dev-tel-202',
      'zona-6-wifi',
      'smartphone',
      false,
      maxAniso
    );
    op202.group.position.set(-2, 0.08, 15.0);
    op202.group.rotation.y = Math.PI;
    this.scene.add(op202.group);
    this.deviceGroups.set('dev-tel-202', op202.group);
    this.deviceAnchors.set('dev-tel-202', new THREE.Vector3(-2, 1.5, 15.0));
    addRfRingSet('zona-6-wifi', new THREE.Vector3(-2, 0.15, 11.3));

    // Zona 7: Lapangan / Airside (Radio RoIP)
    createZonePad('zona-7-radio', 8, 14, 0xf59e0b);
    const gwRoip = buildWirelessInfra(mats, 'dev-gw-roip', 'zona-7-radio', 'roip', maxAniso);
    gwRoip.group.position.set(8, 0.08, 11.2);
    this.scene.add(gwRoip.group);
    this.deviceGroups.set('dev-gw-roip', gwRoip.group);
    this.deviceAnchors.set('dev-gw-roip', new THREE.Vector3(8, 2.2, 11.2));

    const op203 = buildFieldOperatorWithDevice(mats, 'dev-tel-203', 'zona-7-radio', 'radio', true, maxAniso);
    op203.group.position.set(8, 0.08, 15.0);
    op203.group.rotation.y = Math.PI;
    this.scene.add(op203.group);
    this.deviceGroups.set('dev-tel-203', op203.group);
    this.deviceAnchors.set('dev-tel-203', new THREE.Vector3(8, 1.5, 15.0));
    addRfRingSet('zona-7-radio', new THREE.Vector3(8, 0.15, 11.2));

    // Zona 8: Unit Maskapai & Ground Handling (Ext. 204)
    createZonePad('zona-8-ground', 18, 14, 0xf59e0b);
    const cart = buildBaggageCart(mats);
    cart.position.set(19.5, 0.08, 12.6);
    cart.rotation.y = -0.35;
    this.scene.add(cart);

    const op204 = buildFieldOperatorWithDevice(
      mats,
      'dev-tel-204',
      'zona-8-ground',
      'mobile',
      true,
      maxAniso
    );
    op204.group.position.set(17.2, 0.08, 14.8);
    op204.group.rotation.y = Math.PI * 0.85;
    this.scene.add(op204.group);
    this.deviceGroups.set('dev-tel-204', op204.group);
    this.deviceAnchors.set('dev-tel-204', new THREE.Vector3(17.2, 1.5, 14.8));
    addRfRingSet('zona-8-ground', new THREE.Vector3(17.2, 0.15, 14.8));
  }

  private createSolidTube(points: THREE.Vector3[], color: number, radius = 0.055): THREE.Mesh {
    const curve = new THREE.CatmullRomCurve3(points);
    const geo = new THREE.TubeGeometry(curve, 24, radius, 8, false);
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.2,
    });
    return new THREE.Mesh(geo, mat);
  }

  private createDashedLink(points: THREE.Vector3[], color: number): THREE.Line {
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineDashedMaterial({
      color,
      dashSize: 0.45,
      gapSize: 0.25,
    });
    const line = new THREE.Line(geo, mat);
    line.computeLineDistances();
    return line;
  }

  private buildStaticNetworkPaths() {
    const BLUE = 0x3b82f6;
    const BACKBONE = 0x06b6d4;
    const YELLOW = 0xfacc15;

    const pabx = this.deviceAnchors.get('dev-pabx-active')!;
    const sw = this.deviceAnchors.get('dev-switch-utama')!;
    const mdf = this.deviceAnchors.get('dev-mdf')!;
    const idf = this.deviceAnchors.get('dev-idf-rack')!;
    const idfBackbone = this.deviceAnchors.get('dev-idf-backbone')!;

    // 1. External Zone -> Server Room
    const pstn = this.deviceAnchors.get('dev-pstn')!;
    const sip = this.deviceAnchors.get('dev-sip-trunk')!;
    const fxo = this.deviceAnchors.get('dev-gateway-fxo')!;
    this.networkOverlayGroup.add(
      this.createSolidTube([pstn, fxo, new THREE.Vector3(-15, 0.6, -4), mdf], BLUE, 0.065),
      this.createSolidTube([sip, new THREE.Vector3(-16, 0.7, -8), sw], BACKBONE, 0.065)
    );

    // 2. Server Room Internal Backbone (PABX <-> Switch <-> MDF <-> IDF)
    this.networkOverlayGroup.add(
      this.createSolidTube([pabx, sw, mdf], BACKBONE, 0.075),
      this.createSolidTube([mdf, new THREE.Vector3(-1.5, 2.5, -10.7), idfBackbone, idf], BACKBONE, 0.085)
    );

    // 3. IDF -> 4 Wired Rooms (Solid Blue Horizontal Cabling)
    for (const devId of ['dev-tel-101', 'dev-tel-102', 'dev-tel-103', 'dev-tel-199']) {
      const target = this.deviceAnchors.get(devId)!;
      const mid1 = new THREE.Vector3(idf.x, 2.4, idf.z + 2.5);
      const mid2 = new THREE.Vector3(target.x, 2.2, target.z - 2.2);
      this.networkOverlayGroup.add(this.createSolidTube([idf, mid1, mid2, target], BLUE, 0.05));
    }

    // 4. Switch Utama -> Wireless Infra (Solid Blue IP Uplinks) + Infra -> User Devices (Dashed Yellow RF)
    const wirelessPairs: Array<[string, string]> = [
      ['dev-bs-dect', 'dev-tel-201'],
      ['dev-ap-wifi', 'dev-tel-202'],
      ['dev-gw-roip', 'dev-tel-203'],
    ];
    for (const [infraId, userId] of wirelessPairs) {
      const infra = this.deviceAnchors.get(infraId)!;
      const user = this.deviceAnchors.get(userId)!;
      this.networkOverlayGroup.add(
        this.createSolidTube(
          [
            sw,
            new THREE.Vector3(sw.x, 2.8, -3.5),
            new THREE.Vector3(infra.x, 2.8, 8.2),
            infra,
          ],
          BLUE,
          0.045
        ),
        this.createDashedLink([infra, user], YELLOW)
      );
    }

    // Zona 8 Ground Handling RF link via Airside AP/Node
    const op204 = this.deviceAnchors.get('dev-tel-204')!;
    const apronNode = new THREE.Vector3(15.5, 2.8, 8.0);
    this.networkOverlayGroup.add(
      this.createSolidTube(
        [sw, new THREE.Vector3(4, 2.8, -3.5), apronNode],
        BLUE,
        0.045
      ),
      this.createDashedLink([apronNode, op204], YELLOW)
    );
  }

  private getDeviceRoutingWaypoints(deviceId: string): THREE.Vector3[] {
    const pabx = this.deviceAnchors.get(
      this.simState.primaryServerFailed ? 'dev-pabx-standby' : 'dev-pabx-active'
    )!;
    const sw = this.deviceAnchors.get('dev-switch-utama')!;
    const mdf = this.deviceAnchors.get('dev-mdf')!;
    const idf = this.deviceAnchors.get('dev-idf-rack')!;
    const dev = this.deviceAnchors.get(deviceId) || pabx;

    switch (deviceId) {
      case 'dev-tel-101':
      case 'dev-tel-102':
      case 'dev-tel-103':
      case 'dev-tel-199':
        return [
          dev,
          new THREE.Vector3(dev.x, 2.25, dev.z - 2.2),
          new THREE.Vector3(idf.x, 2.45, idf.z + 2.5),
          idf,
          mdf,
          sw,
          pabx,
        ];
      case 'dev-tel-201': {
        const infra = this.deviceAnchors.get('dev-bs-dect')!;
        return [dev, infra, new THREE.Vector3(infra.x, 2.85, 8.2), new THREE.Vector3(sw.x, 2.85, -3.5), sw, pabx];
      }
      case 'dev-tel-202': {
        const infra = this.deviceAnchors.get('dev-ap-wifi')!;
        return [dev, infra, new THREE.Vector3(infra.x, 2.85, 8.2), new THREE.Vector3(sw.x, 2.85, -3.5), sw, pabx];
      }
      case 'dev-tel-203': {
        const infra = this.deviceAnchors.get('dev-gw-roip')!;
        return [dev, infra, new THREE.Vector3(infra.x, 2.85, 8.2), new THREE.Vector3(sw.x, 2.85, -3.5), sw, pabx];
      }
      case 'dev-tel-204': {
        const apronNode = new THREE.Vector3(15.5, 2.85, 8.0);
        return [dev, apronNode, new THREE.Vector3(4, 2.85, -3.5), sw, pabx];
      }
      case 'dev-pstn': {
        const fxo = this.deviceAnchors.get('dev-gateway-fxo')!;
        return [dev, fxo, new THREE.Vector3(-15, 0.7, -4), mdf, sw, pabx];
      }
      default:
        return [dev, sw, pabx];
    }
  }

  private rebuildActiveCallRoute() {
    while (this.activeRouteGroup.children.length > 0) {
      const child = this.activeRouteGroup.children.pop()!;
      if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose();
    }
    this.activeRouteCurves = [];
    this.signalPackets = [];

    const call = this.simState.activeCall;
    if (!call || call.stage === 'idle') return;

    const legA = this.getDeviceRoutingWaypoints(call.sourceDeviceId);
    const legB = this.getDeviceRoutingWaypoints(call.targetDeviceId).slice().reverse();

    const routeColor = call.isCrossMedia || call.isPriority ? 0xef4444 : 0x38bdf8;
    const tubeMat = new THREE.MeshStandardMaterial({
      color: routeColor,
      emissive: routeColor,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });

    const curveA = new THREE.CatmullRomCurve3(legA);
    const curveB = new THREE.CatmullRomCurve3(legB);
    this.activeRouteCurves.push(curveA, curveB);

    const tubeA = new THREE.Mesh(new THREE.TubeGeometry(curveA, 36, 0.09, 8, false), tubeMat);
    const tubeB = new THREE.Mesh(new THREE.TubeGeometry(curveB, 36, 0.09, 8, false), tubeMat);
    this.activeRouteGroup.add(tubeA);

    if (
      call.stage === 'stage4_ringing' ||
      call.stage === 'stage5_connected' ||
      call.stage === 'stage3_pabx_routing'
    ) {
      this.activeRouteGroup.add(tubeB);
    }

    // Animated data signal packets
    const packetMat = new THREE.MeshBasicMaterial({
      color: call.isCrossMedia || call.isPriority ? 0xfca5a5 : 0x7dd3fc,
    });
    for (let i = 0; i < 6; i++) {
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), packetMat);
      this.activeRouteGroup.add(sphere);
      this.signalPackets.push(sphere);
    }
  }

  public updateSimulationState(next: SceneSimulationState) {
    this.simState = next;
    this.networkOverlayGroup.visible = next.showCables;

    // Update Server Primary & Standby LEDs
    if (this.primaryServerLeds && this.standbyServerLeds) {
      if (next.primaryServerFailed) {
        this.primaryServerLeds.statusLedMat.color.setHex(0xef4444);
        this.primaryServerLeds.statusLedMat.emissive.setHex(0xef4444);
        this.primaryServerLeds.beaconMat.color.setHex(0xef4444);
        this.primaryServerLeds.beaconMat.emissive.setHex(0xef4444);

        this.standbyServerLeds.statusLedMat.color.setHex(0x10b981);
        this.standbyServerLeds.statusLedMat.emissive.setHex(0x10b981);
        this.standbyServerLeds.beaconMat.color.setHex(0x10b981);
        this.standbyServerLeds.beaconMat.emissive.setHex(0x10b981);
      } else {
        this.primaryServerLeds.statusLedMat.color.setHex(0x10b981);
        this.primaryServerLeds.statusLedMat.emissive.setHex(0x10b981);
        this.primaryServerLeds.beaconMat.color.setHex(0x10b981);
        this.primaryServerLeds.beaconMat.emissive.setHex(0x10b981);

        this.standbyServerLeds.statusLedMat.color.setHex(0xf59e0b);
        this.standbyServerLeds.statusLedMat.emissive.setHex(0xf59e0b);
        this.standbyServerLeds.beaconMat.color.setHex(0xf59e0b);
        this.standbyServerLeds.beaconMat.emissive.setHex(0xf59e0b);
      }
    }

    if (this.upsLedMat) {
      const upsHex = next.upsOnBattery ? 0xf59e0b : 0x22c55e;
      this.upsLedMat.color.setHex(upsHex);
      this.upsLedMat.emissive.setHex(upsHex);
    }

    const sig = next.activeCall
      ? `${next.activeCall.callId}-${next.activeCall.stage}-${next.primaryServerFailed}`
      : 'idle';
    if (sig !== this.activeCallSignature) {
      this.activeCallSignature = sig;
      this.rebuildActiveCallRoute();
    }
  }

  public focusRoom(roomId: string) {
    const room = ROOM_ZONES.find((r) => r.id === roomId);
    if (!room) return;
    this.camTargetPos.set(room.cameraPosition.x, room.cameraPosition.y, room.cameraPosition.z);
    this.camTargetLook.set(room.cameraTarget.x, room.cameraTarget.y, room.cameraTarget.z);
    this.camTransitionActive = true;
  }

  public setCameraPreset(preset: CameraPreset) {
    if (preset === 'isometric') {
      this.camTargetPos.set(4, 27, 42);
      this.camTargetLook.set(2, 1, 9);
    } else if (preset === 'top') {
      this.camTargetPos.set(0, 56, 12);
      this.camTargetLook.set(0, 0, 10);
    } else {
      this.camTargetPos.set(-44, 14, 18);
      this.camTargetLook.set(2, 1.5, 10);
    }
    this.camTransitionActive = true;
  }

  private bindEvents() {
    const dom = this.renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      if (Math.hypot(dx, dy) > 6) return; // Dragged camera, not a click

      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);

      // 1. Check devices first
      const deviceHits = this.raycaster.intersectObjects(
        Array.from(this.deviceGroups.values()),
        true
      );
      if (deviceHits.length > 0) {
        const hitData = deviceHits[0].object.userData;
        if (hitData.deviceId && hitData.roomId) {
          this.callbacks.onSelectDevice(hitData.deviceId, hitData.roomId);
          return;
        }
      }

      // 2. Fallback to room floor click
      const roomHits = this.raycaster.intersectObjects(this.roomFloorMeshes, false);
      if (roomHits.length > 0 && roomHits[0].object.userData.roomId) {
        this.callbacks.onSelectRoom(roomHits[0].object.userData.roomId);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - this.lastHoverCheck < 50) return;
      this.lastHoverCheck = now;

      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);

      const hits = this.raycaster.intersectObjects(
        [...Array.from(this.deviceGroups.values()), ...this.roomFloorMeshes],
        true
      );
      dom.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointermove', onPointerMove);
    window.addEventListener('resize', onResize);

    this.cleanupListeners = () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
    };
  }

  private cleanupListeners: () => void = () => {};

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const delta = Math.min(this.clock.getDelta(), 0.1);
    const elapsed = this.clock.getElapsedTime();

    // Smooth camera preset / room focus damping
    if (this.camTransitionActive) {
      this.camera.position.x = THREE.MathUtils.damp(
        this.camera.position.x,
        this.camTargetPos.x,
        5.5,
        delta
      );
      this.camera.position.y = THREE.MathUtils.damp(
        this.camera.position.y,
        this.camTargetPos.y,
        5.5,
        delta
      );
      this.camera.position.z = THREE.MathUtils.damp(
        this.camera.position.z,
        this.camTargetPos.z,
        5.5,
        delta
      );
      this.controls.target.x = THREE.MathUtils.damp(
        this.controls.target.x,
        this.camTargetLook.x,
        6.0,
        delta
      );
      this.controls.target.y = THREE.MathUtils.damp(
        this.controls.target.y,
        this.camTargetLook.y,
        6.0,
        delta
      );
      this.controls.target.z = THREE.MathUtils.damp(
        this.controls.target.z,
        this.camTargetLook.z,
        6.0,
        delta
      );

      if (
        this.camera.position.distanceTo(this.camTargetPos) < 0.08 &&
        this.controls.target.distanceTo(this.camTargetLook) < 0.08
      ) {
        this.camTransitionActive = false;
      }
    }

    this.controls.update();

    // Switch port activity blinking
    for (let i = 0; i < this.switchBlinkLeds.length; i++) {
      const activeFactor = this.simState.activeCall ? 2.4 : 0.85;
      const blink = Math.sin(elapsed * (6 + i * 1.9)) > 0.1 ? activeFactor : 0.15;
      this.switchBlinkLeds[i].emissiveIntensity = blink;
    }

    // RF Wave Ring expansion animations
    const call = this.simState.activeCall;
    for (let i = 0; i < this.rfWaveRings.length; i++) {
      const r = this.rfWaveRings[i];
      const isCallZone =
        call &&
        call.stage !== 'idle' &&
        (call.sourceDeviceId.includes('20') || call.targetDeviceId.includes('20'));
      const speed = isCallZone ? 0.68 : 0.34;
      const p = (elapsed * speed + r.phase) % 1;
      const scale = 0.6 + p * 4.8;
      r.mesh.scale.set(scale, scale, 1);
      r.mat.opacity = (1 - p) * (isCallZone ? 0.65 : 0.3);
    }

    // Phone ringing / handset off-hook animation
    for (const [devId, ref] of this.phoneRefs.entries()) {
      const isSource = call?.sourceDeviceId === devId && call.stage !== 'idle';
      const isTarget = call?.targetDeviceId === devId && call.stage !== 'idle';

      if (isSource && call && call.stage !== 'stage6_teardown') {
        ref.handsetGroup.position.y = THREE.MathUtils.damp(
          ref.handsetGroup.position.y,
          0.32,
          10,
          delta
        );
        ref.ringLedMat.emissiveIntensity = 2.0;
      } else if (isTarget && call?.stage === 'stage4_ringing') {
        ref.handsetGroup.position.y = 0.16 + Math.abs(Math.sin(elapsed * 22)) * 0.06;
        ref.ringLedMat.emissiveIntensity = Math.sin(elapsed * 16) > 0 ? 2.6 : 0.2;
      } else if (isTarget && call?.stage === 'stage5_connected') {
        ref.handsetGroup.position.y = THREE.MathUtils.damp(
          ref.handsetGroup.position.y,
          0.32,
          10,
          delta
        );
        ref.ringLedMat.emissiveIntensity = 2.0;
      } else {
        ref.handsetGroup.position.y = THREE.MathUtils.damp(
          ref.handsetGroup.position.y,
          0.14,
          10,
          delta
        );
        ref.ringLedMat.emissiveIntensity = devId === 'dev-tel-199' ? 1.1 : 0.35;
      }
    }

    // Animate active call packets from Source -> Server PABX -> Target
    if (call && call.stage !== 'idle' && this.activeRouteCurves.length === 2) {
      const [curveA, curveB] = this.activeRouteCurves;
      for (let i = 0; i < this.signalPackets.length; i++) {
        const pkt = this.signalPackets[i];
        const t = (elapsed * 0.72 + i * 0.16) % 1;
        if (call.stage === 'stage1_initiation' || call.stage === 'stage2_signaling_server') {
          pkt.visible = true;
          curveA.getPointAt(t, pkt.position);
        } else if (call.stage === 'stage3_pabx_routing') {
          pkt.visible = i < 3;
          curveA.getPointAt(0.95 - (t * 0.15), pkt.position);
        } else if (call.stage === 'stage4_ringing' || call.stage === 'stage5_connected') {
          pkt.visible = true;
          if (i % 2 === 0) {
            curveA.getPointAt(t, pkt.position);
          } else {
            curveB.getPointAt(t, pkt.position);
          }
        } else {
          pkt.visible = false;
        }
      }
    }

    // Animate active aircraft on Runway 09/27 (Approach -> Touchdown -> Takeoff Roll -> Climb)
    if (this.runwayAircraft) {
      const cycle = (elapsed % 24) / 24;
      const ac = this.runwayAircraft;

      if (cycle < 0.22) {
        // Approach & landing descent
        const p = cycle / 0.22;
        ac.group.visible = true;
        ac.group.position.set(-76 + p * 32, 0.03 + 9.2 * Math.pow(1 - p, 1.7), 34.5);
        ac.group.rotation.set(0, 0, 0.06 * (1 - p));
        ac.landingGearGroup.visible = true;
      } else if (cycle < 0.56) {
        // Takeoff roll along runway
        const p = (cycle - 0.22) / 0.34;
        const distFactor = 0.42 * p + 0.58 * p * p;
        ac.group.visible = true;
        ac.group.position.set(-44 + distFactor * 66, 0.03, 34.5);
        ac.group.rotation.set(0, 0, 0);
        ac.landingGearGroup.visible = true;
      } else if (cycle < 0.9) {
        // Rotation & climb out
        const p = (cycle - 0.56) / 0.34;
        const alt = 18.5 * Math.pow(p, 1.35);
        ac.group.visible = true;
        ac.group.position.set(22 + p * 64, 0.03 + alt, 34.5);
        ac.group.rotation.set(0, 0, Math.min(0.24, p * 0.9));
        ac.landingGearGroup.visible = alt < 3.2;
      } else {
        // Off-camera turnaround before next approach
        ac.group.visible = false;
      }

      const strobePulse = Math.sin(elapsed * 9) > 0.85 ? 4.2 : 0.7;
      ac.strobeMat.emissiveIntensity = strobePulse;
    }

    if (this.parkedAircraftStrobe) {
      this.parkedAircraftStrobe.emissiveIntensity = Math.sin(elapsed * 4.5) > 0.8 ? 3.2 : 0.4;
    }
    if (this.runwayEdgeLightMat) {
      this.runwayEdgeLightMat.emissiveIntensity = 1.35 + Math.sin(elapsed * 2.2) * 0.25;
    }

    this.renderer.render(this.scene, this.camera);

    // Project 3D room labels to screen space
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const projected = ROOM_ZONES.map((room) => {
      _projVec.set(room.labelPosition.x, room.labelPosition.y, room.labelPosition.z);
      _projVec.project(this.camera);
      const sx = ((_projVec.x + 1) / 2) * w;
      const sy = ((-_projVec.y + 1) / 2) * h;
      const inFront = _projVec.z < 1 && sx > 20 && sx < w - 20 && sy > 56 && sy < h - 80;
      return {
        id: room.id,
        code: room.code,
        shortName: room.shortName,
        category: room.category,
        x: sx,
        y: sy,
        visible: inFront,
      };
    });
    this.callbacks.onLabelsUpdate(projected);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupListeners();
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
