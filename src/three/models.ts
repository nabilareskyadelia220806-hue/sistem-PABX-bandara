import * as THREE from 'three';
import {
  createMdfKroneTexture,
  createPatchPanelTexture,
  createPhoneFaceplateTexture,
  createRoipFaceplateTexture,
  createScreenTexture,
  createServerBladeTexture,
  createUpsFrontTexture,
} from './textures';

export interface ModelMaterials {
  darkSteel: THREE.MeshStandardMaterial;
  brushedMetal: THREE.MeshStandardMaterial;
  mattePlastic: THREE.MeshStandardMaterial;
  whitePlastic: THREE.MeshStandardMaterial;
  redPlastic: THREE.MeshStandardMaterial;
  woodDesk: THREE.MeshStandardMaterial;
  fabricSeat: THREE.MeshStandardMaterial;
  glassPanel: THREE.MeshPhysicalMaterial;
  hiVisOrange: THREE.MeshStandardMaterial;
  uniformNavy: THREE.MeshStandardMaterial;
  skinTone: THREE.MeshStandardMaterial;
  copperWire: THREE.MeshStandardMaterial;
  blueCable: THREE.MeshStandardMaterial;
  yellowAccent: THREE.MeshStandardMaterial;
}

export function createModelMaterials(isSoftwareGl: boolean): ModelMaterials {
  return {
    darkSteel: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.42,
      metalness: 0.8,
    }),
    brushedMetal: new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.25,
      metalness: 0.88,
    }),
    mattePlastic: new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.68,
      metalness: 0.08,
    }),
    whitePlastic: new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.52,
      metalness: 0.06,
    }),
    redPlastic: new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.34,
      metalness: 0.14,
    }),
    woodDesk: new THREE.MeshStandardMaterial({
      color: 0xd8b4c8,
      roughness: 0.58,
      metalness: 0.08,
    }),
    fabricSeat: new THREE.MeshStandardMaterial({
      color: 0xdb2777,
      roughness: 0.82,
      metalness: 0.02,
    }),
    glassPanel: new THREE.MeshPhysicalMaterial({
      color: 0xfbcfe8,
      roughness: 0.06,
      metalness: 0.05,
      transparent: true,
      opacity: isSoftwareGl ? 0.3 : 0.35,
      depthWrite: false,
    }),
    hiVisOrange: new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      roughness: 0.5,
      metalness: 0.05,
    }),
    uniformNavy: new THREE.MeshStandardMaterial({
      color: 0x831843,
      roughness: 0.72,
      metalness: 0.05,
    }),
    skinTone: new THREE.MeshStandardMaterial({
      color: 0xd6a37a,
      roughness: 0.7,
      metalness: 0.0,
    }),
    copperWire: new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.4,
      metalness: 0.6,
    }),
    blueCable: new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      roughness: 0.45,
      metalness: 0.15,
    }),
    yellowAccent: new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.4,
      metalness: 0.2,
    }),
  };
}

export function tagDeviceHitbox(
  group: THREE.Group,
  deviceId: string,
  roomId: string,
  size: [number, number, number],
  centerOffset: [number, number, number] = [0, size[1] / 2, 0]
) {
  const hitGeo = new THREE.BoxGeometry(size[0], size[1], size[2]);
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const hitbox = new THREE.Mesh(hitGeo, hitMat);
  hitbox.position.set(centerOffset[0], centerOffset[1], centerOffset[2]);
  hitbox.layers.enable(1);
  hitbox.userData.deviceId = deviceId;
  hitbox.userData.roomId = roomId;
  group.add(hitbox);

  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh && child !== hitbox) {
      child.castShadow = true;
      child.receiveShadow = true;
      child.userData.deviceId = deviceId;
      child.userData.roomId = roomId;
    }
  });
}

function createCoiledCord(
  start: THREE.Vector3,
  end: THREE.Vector3,
  coils: number,
  coilRadius: number,
  tubeRadius: number,
  material: THREE.Material
): THREE.Mesh {
  const pts: THREE.Vector3[] = [];
  const totalSteps = coils * 10;
  for (let i = 0; i <= totalSteps; i++) {
    const t = i / totalSteps;
    const base = new THREE.Vector3().lerpVectors(start, end, t);
    const angle = t * coils * Math.PI * 2;
    const sag = Math.sin(t * Math.PI) * 0.035;
    base.x += Math.cos(angle) * coilRadius;
    base.y += Math.sin(angle) * coilRadius - sag;
    pts.push(base);
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, totalSteps, tubeRadius, 6, false);
  return new THREE.Mesh(geo, material);
}

function createSculptedHandset(
  bodyMat: THREE.Material,
  accentMat: THREE.Material,
  scale = 1
): THREE.Group {
  const handset = new THREE.Group();

  // Curved ergonomic handle using CatmullRomCurve3 + TubeGeometry
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.025 * scale, -0.13 * scale),
    new THREE.Vector3(0, 0.015 * scale, -0.06 * scale),
    new THREE.Vector3(0, 0.02 * scale, 0),
    new THREE.Vector3(0, 0.015 * scale, 0.06 * scale),
    new THREE.Vector3(0, -0.025 * scale, 0.13 * scale),
  ]);
  const spine = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 18, 0.024 * scale, 10, false),
    bodyMat
  );
  handset.add(spine);

  // Flared acoustic earpiece & mouthpiece cups
  const cupGeo = new THREE.CylinderGeometry(
    0.044 * scale,
    0.032 * scale,
    0.048 * scale,
    14
  );
  const earCup = new THREE.Mesh(cupGeo, bodyMat);
  earCup.position.set(0, -0.028 * scale, -0.13 * scale);
  earCup.rotation.x = 0.2;

  const mouthCup = new THREE.Mesh(cupGeo, bodyMat);
  mouthCup.position.set(0, -0.028 * scale, 0.13 * scale);
  mouthCup.rotation.x = -0.2;

  // Acoustic grille discs
  const grilleGeo = new THREE.CylinderGeometry(
    0.034 * scale,
    0.034 * scale,
    0.008 * scale,
    12
  );
  const earGrille = new THREE.Mesh(grilleGeo, accentMat);
  earGrille.position.set(0, -0.05 * scale, -0.134 * scale);
  earGrille.rotation.x = 0.2;
  const mouthGrille = new THREE.Mesh(grilleGeo, accentMat);
  mouthGrille.position.set(0, -0.05 * scale, 0.134 * scale);
  mouthGrille.rotation.x = -0.2;

  handset.add(earCup, mouthCup, earGrille, mouthGrille);
  return handset;
}

export function buildServerRack(
  mats: ModelMaterials,
  deviceId: string,
  roomId: string,
  isPrimary: boolean,
  maxAniso = 4
): {
  group: THREE.Group;
  statusLedMat: THREE.MeshStandardMaterial;
  beaconMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  // Heavy leveling feet + ventilated plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.12, 1.16), mats.darkSteel);
  plinth.position.y = 0.06;
  group.add(plinth);

  // Inner dark rack enclosure
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.04, 2.32, 1.04), mats.mattePlastic);
  cabinet.position.y = 1.28;
  group.add(cabinet);

  // Structural corner pillars & top cooling fan exhaust housing
  for (const sx of [-0.52, 0.52]) {
    for (const sz of [-0.52, 0.52]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.36, 0.07), mats.darkSteel);
      post.position.set(sx, 1.28, sz);
      group.add(post);
    }
  }

  // Dual top cooling fan rings
  for (const fx of [-0.24, 0.24]) {
    const fanRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.05, 16),
      mats.brushedMetal
    );
    fanRing.position.set(fx, 2.46, 0);
    group.add(fanRing);
  }

  // 5 Detailed 2U Server Chassis with SAS/NVMe drive bays & OLED status panels
  const bladeTex = createServerBladeTexture(isPrimary, maxAniso);
  const bladeFrontMat = new THREE.MeshStandardMaterial({
    map: bladeTex,
    roughness: 0.35,
    metalness: 0.55,
  });

  for (let i = 0; i < 5; i++) {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.3, 0.88), mats.darkSteel);
    chassis.position.set(0, 0.44 + i * 0.37, 0.06);
    const faceplate = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.28), bladeFrontMat);
    faceplate.position.set(0, 0.44 + i * 0.37, 0.505);
    group.add(chassis, faceplate);
  }

  // Framed glass front door + stainless handle
  const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.05, 0.04), mats.darkSteel);
  doorFrameTop.position.set(0, 2.35, 0.57);
  const doorFrameBot = doorFrameTop.clone();
  doorFrameBot.position.y = 0.2;
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.94, 2.12, 0.02), mats.glassPanel);
  doorGlass.position.set(0, 1.28, 0.57);
  const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.05), mats.brushedMetal);
  doorHandle.position.set(0.41, 1.28, 0.6);
  group.add(doorFrameTop, doorFrameBot, doorGlass, doorHandle);

  // Status LED Bar (ACTIVE green vs STANDBY amber)
  const initialColor = isPrimary ? 0x10b981 : 0xf59e0b;
  const statusLedMat = new THREE.MeshStandardMaterial({
    color: initialColor,
    emissive: initialColor,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.07, 0.04), statusLedMat);
  ledStrip.position.set(0, 2.28, 0.55);
  group.add(ledStrip);

  // Top Beacon dome
  const beaconMat = new THREE.MeshStandardMaterial({
    color: initialColor,
    emissive: initialColor,
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });
  const beaconBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.08, 16),
    mats.darkSteel
  );
  beaconBase.position.set(0, 2.48, 0);
  const beaconDome = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 12), beaconMat);
  beaconDome.position.set(0, 2.56, 0);
  group.add(beaconBase, beaconDome);

  tagDeviceHitbox(group, deviceId, roomId, [1.3, 2.75, 1.3]);
  return { group, statusLedMat, beaconMat };
}

export function buildCoreSwitchRack(
  mats: ModelMaterials,
  deviceId: string,
  roomId: string,
  maxAniso: number
): { group: THREE.Group; blinkLeds: THREE.MeshStandardMaterial[] } {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.12, 1.02), mats.darkSteel);
  plinth.position.y = 0.06;
  group.add(plinth);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.02, 2.15, 0.92), mats.darkSteel);
  frame.position.y = 1.2;
  group.add(frame);

  const patchTex = createPatchPanelTexture(maxAniso);
  const patchMat = new THREE.MeshStandardMaterial({
    map: patchTex,
    roughness: 0.35,
    metalness: 0.45,
  });

  // 4 stacked enterprise PoE+ core switch units + cable management trays
  for (let i = 0; i < 4; i++) {
    const swBody = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.8), mats.mattePlastic);
    swBody.position.set(0, 0.62 + i * 0.4, 0.1);
    const swFace = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.22), patchMat);
    swFace.position.set(0, 0.62 + i * 0.4, 0.505);
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.12), mats.brushedMetal);
    tray.position.set(0, 0.46 + i * 0.4, 0.49);
    group.add(swBody, swFace, tray);
  }

  // Blinking port activity LEDs
  const blinkLeds: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 8; i++) {
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    blinkLeds.push(ledMat);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.03), ledMat);
    led.position.set(-0.36 + i * 0.1, 2.04, 0.51);
    group.add(led);
  }

  tagDeviceHitbox(group, deviceId, roomId, [1.25, 2.35, 1.2]);
  return { group, blinkLeds };
}

export function buildMdfOrIdfRack(
  mats: ModelMaterials,
  deviceId: string,
  roomId: string,
  isMdf: boolean,
  maxAniso: number
): THREE.Group {
  const group = new THREE.Group();

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.1, 0.72), mats.darkSteel);
  base.position.y = 0.05;
  group.add(base);

  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.15, 0.14), mats.brushedMetal);
  postL.position.set(-0.58, 1.12, 0);
  const postR = postL.clone();
  postR.position.x = 0.58;
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.1, 0.18), mats.darkSteel);
  topBar.position.set(0, 2.2, 0);
  group.add(postL, postR, topBar);

  const tex = isMdf ? createMdfKroneTexture(maxAniso) : createPatchPanelTexture(maxAniso);
  const panelMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.42,
    metalness: 0.3,
  });

  // Backplane + 4 Krone/Patch modules
  const backplate = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.9, 0.08), mats.darkSteel);
  backplate.position.set(0, 1.12, -0.05);
  group.add(backplate);

  for (let i = 0; i < 4; i++) {
    const block = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.3, 0.16), mats.whitePlastic);
    block.position.set(0, 0.5 + i * 0.42, 0.05);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.28), panelMat);
    face.position.set(0, 0.5 + i * 0.42, 0.135);
    group.add(block, face);

    // Curved jumper wire loop routed to side D-ring
    const jumperCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.36, 0.5 + i * 0.42, 0.15),
      new THREE.Vector3(0, 0.38 + i * 0.42, 0.23),
      new THREE.Vector3(0.46, 0.44 + i * 0.42, 0.17),
    ]);
    const jumper = new THREE.Mesh(
      new THREE.TubeGeometry(jumperCurve, 12, 0.022, 6, false),
      i % 2 === 0 ? mats.blueCable : isMdf ? mats.copperWire : mats.yellowAccent
    );
    group.add(jumper);
  }

  tagDeviceHitbox(group, deviceId, roomId, [1.45, 2.35, 0.95]);
  return group;
}

export function buildUpsUnit(
  mats: ModelMaterials,
  deviceId: string,
  roomId: string,
  maxAniso = 4
): { group: THREE.Group; upsLedMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.48, 0.96), mats.darkSteel);
  body.position.y = 0.74;
  group.add(body);

  const upsTex = createUpsFrontTexture(maxAniso);
  const frontFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 1.4),
    new THREE.MeshStandardMaterial({
      map: upsTex,
      roughness: 0.4,
      metalness: 0.25,
    })
  );
  frontFace.position.set(0, 0.74, 0.485);
  group.add(frontFace);

  const upsLedMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  const statusBar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.045, 0.03), upsLedMat);
  statusBar.position.set(0, 1.38, 0.49);
  group.add(statusBar);

  tagDeviceHitbox(group, deviceId, roomId, [1.1, 1.6, 1.1]);
  return { group, upsLedMat };
}

export function buildConsoleStation(
  mats: ModelMaterials,
  deviceId: string,
  roomId: string,
  title: string,
  lines: string[],
  accent: string,
  maxAniso: number
): THREE.Group {
  const group = new THREE.Group();

  const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.85), mats.woodDesk);
  top.position.y = 0.76;
  group.add(top);

  for (const dx of [-0.72, 0.72]) {
    for (const dz of [-0.34, 0.34]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 0.06), mats.darkSteel);
      leg.position.set(dx, 0.37, dz);
      group.add(leg);
    }
  }

  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.1), mats.darkSteel);
  stand.position.set(0, 0.94, -0.18);
  const monitorBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.24), mats.darkSteel);
  monitorBase.position.set(0, 0.815, -0.18);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.58, 0.05), mats.mattePlastic);
  frame.position.set(0, 1.24, -0.18);
  const screenTex = createScreenTexture(title, lines, accent, maxAniso);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 0.52),
    new THREE.MeshStandardMaterial({
      map: screenTex,
      emissive: 0xffffff,
      emissiveMap: screenTex,
      emissiveIntensity: 0.58,
    })
  );
  screen.position.set(0, 1.24, -0.152);
  group.add(stand, monitorBase, frame, screen);

  const kb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.025, 0.18), mats.mattePlastic);
  kb.position.set(-0.06, 0.81, 0.15);
  const mouse = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 0.11), mats.mattePlastic);
  mouse.position.set(0.3, 0.81, 0.15);
  group.add(kb, mouse);

  tagDeviceHitbox(group, deviceId, roomId, [1.7, 1.65, 1.0]);
  return group;
}

export function buildDeskSet(mats: ModelMaterials, width = 1.9, depth = 0.95): THREE.Group {
  const group = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(width, 0.07, depth), mats.woodDesk);
  top.position.y = 0.76;
  group.add(top);

  const lx = width / 2 - 0.1;
  const lz = depth / 2 - 0.08;
  for (const dx of [-lx, lx]) {
    for (const dz of [-lz, lz]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.74, 0.07), mats.darkSteel);
      leg.position.set(dx, 0.37, dz);
      group.add(leg);
    }
  }

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.52), mats.fabricSeat);
  seat.position.set(0, 0.48, 0.78);
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.58, 0.08), mats.fabricSeat);
  backrest.position.set(0, 0.82, 1.02);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 10), mats.darkSteel);
  stem.position.set(0, 0.26, 0.78);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 5), mats.darkSteel);
  base.position.set(0, 0.05, 0.78);
  group.add(seat, backrest, stem, base);

  group.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return group;
}

export function buildTelephone(
  mats: ModelMaterials,
  deviceId: string,
  roomId: string,
  variant: 'operator' | 'ip' | 'analog' | 'hotline',
  maxAniso = 4
): { group: THREE.Group; handsetGroup: THREE.Group; ringLedMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const bodyMat =
    variant === 'hotline'
      ? mats.redPlastic
      : variant === 'analog'
      ? mats.whitePlastic
      : mats.mattePlastic;

  const scale = variant === 'operator' ? 1.25 : 1.0;

  // Sculpted angled telephone wedge profile via ExtrudeGeometry
  const wedgeShape = new THREE.Shape();
  wedgeShape.moveTo(0, 0);
  wedgeShape.lineTo(0.32 * scale, 0);
  wedgeShape.lineTo(0.32 * scale, 0.045 * scale);
  wedgeShape.lineTo(0.04 * scale, 0.14 * scale);
  wedgeShape.lineTo(0, 0.14 * scale);
  wedgeShape.closePath();

  const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, {
    depth: 0.38 * scale,
    bevelEnabled: true,
    bevelThickness: 0.012 * scale,
    bevelSize: 0.01 * scale,
    bevelSegments: 2,
  });
  wedgeGeo.rotateY(-Math.PI / 2);
  wedgeGeo.center();

  const chassis = new THREE.Mesh(wedgeGeo, bodyMat);
  chassis.position.y = 0.075 * scale;
  group.add(chassis);

  // Keypad / Hotline Faceplate texture on angled right deck
  const faceplateTex = createPhoneFaceplateTexture(variant, maxAniso);
  const faceplate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.2 * scale, 0.18 * scale),
    new THREE.MeshStandardMaterial({
      map: faceplateTex,
      roughness: 0.45,
      metalness: 0.1,
    })
  );
  faceplate.position.set(0.08 * scale, 0.115 * scale, 0.055 * scale);
  faceplate.rotation.x = -Math.PI / 2 + 0.3;
  group.add(faceplate);

  // Tilted Color LCD Display for Operator AOCC & IP Phone
  if (variant === 'operator' || variant === 'ip') {
    const lcdFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.22 * scale, 0.15 * scale, 0.03 * scale),
      mats.darkSteel
    );
    lcdFrame.position.set(0.08 * scale, 0.18 * scale, -0.095 * scale);
    lcdFrame.rotation.x = -0.4;

    const screenTex = createScreenTexture(
      variant === 'operator' ? 'AOCC EXT 101' : 'IP PHONE 102',
      ['PABX: TERDAFTAR', 'SIAP PANGGILAN', 'VLAN SUARA: OK'],
      '#38bdf8',
      maxAniso
    );
    const lcd = new THREE.Mesh(
      new THREE.PlaneGeometry(0.19 * scale, 0.12 * scale),
      new THREE.MeshStandardMaterial({
        map: screenTex,
        emissive: 0xffffff,
        emissiveMap: screenTex,
        emissiveIntensity: 0.5,
      })
    );
    lcd.position.set(0.08 * scale, 0.186 * scale, -0.079 * scale);
    lcd.rotation.x = -0.4;
    group.add(lcdFrame, lcd);

    // Operator AOCC gets a physical 24-key BLF Expansion Module beside the phone
    if (variant === 'operator') {
      const blfModule = new THREE.Mesh(
        new THREE.BoxGeometry(0.14 * scale, 0.08 * scale, 0.28 * scale),
        mats.mattePlastic
      );
      blfModule.position.set(0.29 * scale, 0.055 * scale, 0);
      blfModule.rotation.x = 0.2;
      group.add(blfModule);
    }
  }

  // Sculpted ergonomic curved handset
  const handsetGroup = createSculptedHandset(bodyMat, mats.brushedMetal, scale);
  handsetGroup.position.set(-0.11 * scale, 0.16 * scale, 0);
  group.add(handsetGroup);

  // Coiled helical cord connecting phone base to handset
  const cord = createCoiledCord(
    new THREE.Vector3(-0.15 * scale, 0.05 * scale, 0.13 * scale),
    new THREE.Vector3(-0.12 * scale, 0.12 * scale, 0.13 * scale),
    8,
    0.018 * scale,
    0.006 * scale,
    bodyMat
  );
  group.add(cord);

  // Ring / Priority Beacon LED
  const ledColor = variant === 'hotline' ? 0xef4444 : 0x38bdf8;
  const ringLedMat = new THREE.MeshStandardMaterial({
    color: ledColor,
    emissive: ledColor,
    emissiveIntensity: variant === 'hotline' ? 1.4 : 0.4,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(variant === 'hotline' ? 0.052 : 0.025, 12, 10),
    ringLedMat
  );
  beacon.position.set(0.16 * scale, 0.165 * scale, -0.11 * scale);
  group.add(beacon);

  // Analog wall-mount includes a physical RJ11 roset wall jack box
  if (variant === 'analog') {
    const roset = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.16), mats.whitePlastic);
    roset.position.set(0.28, 0.025, 0.06);
    group.add(roset);
  }

  tagDeviceHitbox(group, deviceId, roomId, [0.85, 0.55, 0.85], [0, 0.25, 0]);
  return { group, handsetGroup, ringLedMat };
}

export function buildWirelessInfra(
  mats: ModelMaterials,
  deviceId: string,
  roomId: string,
  kind: 'dect' | 'wifi' | 'roip',
  maxAniso = 4
): { group: THREE.Group; ledMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();

  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.3,
    roughness: 0.2,
  });

  if (kind === 'dect') {
    // Sleek IP-DECT Base Station with rounded profile & dual dipole antennas
    const baseShape = new THREE.Shape();
    baseShape.moveTo(-0.2, 0);
    baseShape.lineTo(0.2, 0);
    baseShape.quadraticCurveTo(0.24, 0.25, 0.18, 0.48);
    baseShape.lineTo(-0.18, 0.48);
    baseShape.quadraticCurveTo(-0.24, 0.25, -0.2, 0);
    const bodyGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    const body = new THREE.Mesh(bodyGeo, mats.whitePlastic);
    body.position.z = -0.06;

    const ant1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.024, 0.36, 10),
      mats.mattePlastic
    );
    ant1.position.set(-0.14, 0.65, 0);
    const ant2 = ant1.clone();
    ant2.position.x = 0.14;
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.03), ledMat);
    led.position.set(0, 0.34, 0.085);
    group.add(body, ant1, ant2, led);
  } else if (kind === 'wifi') {
    // Smooth LatheGeometry industrial Wi-Fi AP Dome + MIMO paddles
    const domePts = [
      new THREE.Vector2(0, 0.15),
      new THREE.Vector2(0.18, 0.14),
      new THREE.Vector2(0.32, 0.08),
      new THREE.Vector2(0.34, 0.02),
      new THREE.Vector2(0, 0.02),
    ];
    const dome = new THREE.Mesh(new THREE.LatheGeometry(domePts, 24), mats.whitePlastic);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 8, 24), ledMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.145;
    group.add(dome, ring);

    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.018), mats.mattePlastic);
      paddle.position.set(Math.cos(ang) * 0.28, 0.19, Math.sin(ang) * 0.28);
      paddle.rotation.y = -ang;
      group.add(paddle);
    }
  } else {
    // RoIP Gateway Enclosure + VHF/UHF Base Transceiver + Collinear Antenna
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.05, 0.56), mats.darkSteel);
    cab.position.y = 0.525;

    const radioBox = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 0.48), mats.mattePlastic);
    radioBox.position.set(0, 1.2, 0);

    const roipFaceTex = createRoipFaceplateTexture(maxAniso);
    const radioFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.26),
      new THREE.MeshStandardMaterial({ map: roipFaceTex, roughness: 0.35 })
    );
    radioFace.position.set(0, 1.2, 0.245);

    // Rotary tuning & squelch knobs
    for (const kx of [0.16, 0.23]) {
      const knob = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.028, 0.03, 12),
        mats.brushedMetal
      );
      knob.rotation.x = Math.PI / 2;
      knob.position.set(kx, 1.13, 0.255);
      group.add(knob);
    }

    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.048, 2.2, 12),
      mats.brushedMetal
    );
    mast.position.set(0.18, 2.2, -0.1);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), ledMat);
    tip.position.set(0.18, 3.32, -0.1);

    group.add(cab, radioBox, radioFace, mast, tip);
  }

  tagDeviceHitbox(group, deviceId, roomId, [0.95, 1.5, 0.95]);
  return { group, ledMat };
}

export function buildFieldOperatorWithDevice(
  mats: ModelMaterials,
  deviceId: string,
  roomId: string,
  deviceKind: 'dect' | 'smartphone' | 'radio' | 'mobile',
  hiVis: boolean,
  maxAniso = 4
): { group: THREE.Group; deviceMesh: THREE.Group; ledMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();

  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.82, 10), mats.uniformNavy);
  legL.position.set(-0.14, 0.41, 0);
  const legR = legL.clone();
  legR.position.x = 0.14;
  group.add(legL, legR);

  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.65, 0.28),
    hiVis ? mats.hiVisOrange : mats.uniformNavy
  );
  torso.position.y = 1.14;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), mats.skinTone);
  head.position.y = 1.66;
  group.add(head);

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.19, 0.1, 14),
    hiVis ? mats.yellowAccent : mats.uniformNavy
  );
  cap.position.y = 1.78;
  group.add(cap);

  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.55, 8), mats.uniformNavy);
  armL.position.set(-0.31, 1.15, 0.04);
  armL.rotation.z = 0.18;
  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.52, 8), mats.uniformNavy);
  armR.position.set(0.32, 1.24, 0.18);
  armR.rotation.x = -0.75;
  group.add(armL, armR);

  const deviceMesh = new THREE.Group();
  deviceMesh.position.set(0.34, 1.38, 0.36);

  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.1,
    roughness: 0.25,
  });

  if (deviceKind === 'smartphone' || deviceKind === 'mobile') {
    const phone = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.28, 0.028), mats.mattePlastic);
    const screenTex = createScreenTexture(
      deviceKind === 'smartphone' ? 'VoWiFi 202' : 'MOBILE 204',
      ['SIP: TERHUBUNG', 'SINYAL RF: KUAT'],
      '#facc15',
      maxAniso
    );
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.12, 0.22),
      new THREE.MeshStandardMaterial({
        map: screenTex,
        emissive: 0xffffff,
        emissiveMap: screenTex,
        emissiveIntensity: 0.45,
      })
    );
    screen.position.z = 0.016;
    deviceMesh.add(phone, screen);
  } else {
    // Rugged Handset DECT or Airside HT Radio with rotary knobs & PTT button
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.29, 0.085), mats.mattePlastic);
    const ant = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.018, deviceKind === 'radio' ? 0.28 : 0.12, 8),
      mats.mattePlastic
    );
    ant.position.set(0.04, deviceKind === 'radio' ? 0.26 : 0.18, 0);

    // Rotary knobs for radio
    if (deviceKind === 'radio') {
      const knob1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, 0.04, 10),
        mats.brushedMetal
      );
      knob1.position.set(-0.025, 0.16, 0);
      const pttBtn = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.09, 0.04), mats.redPlastic);
      pttBtn.position.set(-0.07, 0.03, 0);
      deviceMesh.add(knob1, pttBtn);
    }

    const indicator = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), ledMat);
    indicator.position.set(-0.03, 0.12, 0.046);
    deviceMesh.add(body, ant, indicator);
  }

  group.add(deviceMesh);
  tagDeviceHitbox(group, deviceId, roomId, [1.0, 2.0, 1.0]);
  return { group, deviceMesh, ledMat };
}

export function buildExternalTelecomInfrastructure(
  mats: ModelMaterials,
  roomId: string
): {
  pstnGroup: THREE.Group;
  sipGroup: THREE.Group;
  gwGroup: THREE.Group;
} {
  // 1. PSTN / ISDN Telecom Monopole with Parabolic Dish & Sector Panels
  const pstnGroup = new THREE.Group();
  const pad = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 1.5), mats.darkSteel);
  pad.position.y = 0.08;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.24, 4.7, 14), mats.brushedMetal);
  mast.position.y = 2.45;
  const ringMount = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 18), mats.darkSteel);
  ringMount.rotation.x = Math.PI / 2;
  ringMount.position.y = 4.1;

  // 3 Sector Panel Antennas around top
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.85, 0.12), mats.whitePlastic);
    panel.position.set(Math.cos(ang) * 0.36, 4.15, Math.sin(ang) * 0.36);
    panel.rotation.y = -ang + Math.PI / 2;
    pstnGroup.add(panel);
  }

  // Parabolic Microwave Dish using LatheGeometry
  const dishPts = [
    new THREE.Vector2(0.02, 0),
    new THREE.Vector2(0.24, 0.05),
    new THREE.Vector2(0.48, 0.18),
  ];
  const dish = new THREE.Mesh(new THREE.LatheGeometry(dishPts, 20), mats.whitePlastic);
  dish.rotation.z = -Math.PI / 2.2;
  dish.position.set(0.32, 3.1, 0);

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.5 })
  );
  beacon.position.y = 4.88;
  pstnGroup.add(pad, mast, ringMount, dish, beacon);
  tagDeviceHitbox(pstnGroup, 'dev-pstn', roomId, [1.8, 5.0, 1.8]);

  // 2. SIP Trunk / E1 Fiber Outdoor NEMA Splice Cabinet
  const sipGroup = new THREE.Group();
  const sipBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 0.95), mats.darkSteel);
  sipBase.position.y = 0.07;
  const sipCab = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.72, 0.78), mats.whitePlastic);
  sipCab.position.y = 0.98;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 0.8), mats.blueCable);
  stripe.position.y = 1.56;
  const latch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.05), mats.darkSteel);
  latch.position.set(0.36, 0.98, 0.4);
  sipGroup.add(sipBase, sipCab, stripe, latch);
  tagDeviceHitbox(sipGroup, 'dev-sip-trunk', roomId, [1.2, 1.9, 1.0]);

  // 3. Gateway Lokal FXO/FXS Finned Enclosure
  const gwGroup = new THREE.Group();
  const gwBase = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.14, 0.95), mats.darkSteel);
  gwBase.position.y = 0.07;
  const gwCab = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.46, 0.82), mats.darkSteel);
  gwCab.position.y = 0.87;
  for (let i = 0; i < 6; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, 0.08), mats.brushedMetal);
    fin.position.set(-0.35 + i * 0.14, 0.85, 0.43);
    gwGroup.add(fin);
  }
  const gwLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.06, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1.5 })
  );
  gwLed.position.set(0, 1.45, 0.43);
  gwGroup.add(gwBase, gwCab, gwLed);
  tagDeviceHitbox(gwGroup, 'dev-gateway-fxo', roomId, [1.3, 1.7, 1.1]);

  return { pstnGroup, sipGroup, gwGroup };
}

export function buildBaggageCart(mats: ModelMaterials): THREE.Group {
  const group = new THREE.Group();
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 1.25), mats.yellowAccent);
  chassis.position.y = 0.36;
  const cage = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.85, 1.15), mats.darkSteel);
  cage.position.y = 0.88;
  group.add(chassis, cage);

  for (const wx of [-0.78, 0.78]) {
    for (const wz of [-0.58, 0.58]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 14), mats.mattePlastic);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.2, wz);
      group.add(wheel);
    }
  }

  group.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return group;
}

export function buildCommercialAircraft(
  mats: ModelMaterials,
  liveryHex = 0xec4899
): {
  group: THREE.Group;
  landingGearGroup: THREE.Group;
  strobeMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  const fuselageMat = new THREE.MeshStandardMaterial({
    color: 0xfff5f8,
    roughness: 0.24,
    metalness: 0.14,
  });
  const liveryMat = new THREE.MeshStandardMaterial({
    color: liveryHex,
    roughness: 0.28,
    metalness: 0.16,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    roughness: 0.32,
    metalness: 0.2,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.35,
    metalness: 0.32,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.12,
    metalness: 0.65,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.85,
    metalness: 0.05,
  });

  // 1. Sculpted Fuselage via LatheGeometry (nose pointing +X)
  const fusePts = [
    new THREE.Vector2(0.01, -6.9),
    new THREE.Vector2(0.24, -6.2),
    new THREE.Vector2(0.54, -4.8),
    new THREE.Vector2(0.84, -3.2),
    new THREE.Vector2(0.88, 0.2),
    new THREE.Vector2(0.88, 3.6),
    new THREE.Vector2(0.76, 4.7),
    new THREE.Vector2(0.52, 5.5),
    new THREE.Vector2(0.25, 6.05),
    new THREE.Vector2(0.01, 6.28),
  ];
  const fuselage = new THREE.Mesh(new THREE.LatheGeometry(fusePts, 28), fuselageMat);
  fuselage.rotation.z = -Math.PI / 2;
  fuselage.position.set(0, 1.56, 0);
  group.add(fuselage);

  // Cute pink nose radome accent & belly wing-root fairing
  const noseTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.62, 20),
    liveryMat
  );
  noseTip.rotation.z = -Math.PI / 2;
  noseTip.position.set(6.0, 1.56, 0);
  const bellyFairing = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.42, 1.62), bellyMat);
  bellyFairing.position.set(0.1, 1.02, 0);
  group.add(noseTip, bellyFairing);

  // Pink livery cheatline stripe along cabin sides
  const stripeGeo = new THREE.BoxGeometry(6.8, 0.11, 1.79);
  const sideStripe = new THREE.Mesh(stripeGeo, liveryMat);
  sideStripe.position.set(0.2, 1.46, 0);
  group.add(sideStripe);

  // Tinted Cockpit Windshield panes
  const cockpitCenter = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.56), windowMat);
  cockpitCenter.position.set(4.92, 1.88, 0);
  cockpitCenter.rotation.z = -0.36;
  const cockpitLeft = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.24, 0.42), windowMat);
  cockpitLeft.position.set(4.74, 1.84, -0.38);
  cockpitLeft.rotation.set(0, 0.42, -0.32);
  const cockpitRight = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.24, 0.42), windowMat);
  cockpitRight.position.set(4.74, 1.84, 0.38);
  cockpitRight.rotation.set(0, -0.42, -0.32);
  group.add(cockpitCenter, cockpitLeft, cockpitRight);

  // Passenger Cabin Windows (InstancedMesh)
  const winGeo = new THREE.BoxGeometry(0.18, 0.14, 0.04);
  const winInst = new THREE.InstancedMesh(winGeo, windowMat, 28);
  const dummy = new THREE.Object3D();
  let winIdx = 0;
  for (let i = 0; i < 14; i++) {
    const wx = -2.4 + i * 0.46;
    for (const side of [-1, 1]) {
      dummy.position.set(wx, 1.66, side * 0.88);
      dummy.updateMatrix();
      winInst.setMatrixAt(winIdx++, dummy.matrix);
    }
  }
  winInst.computeBoundingSphere();
  group.add(winInst);

  // 2. Swept Main Wings with Pink Winglets
  const wingShape = new THREE.Shape();
  wingShape.moveTo(1.4, 0);
  wingShape.lineTo(-0.75, 5.75);
  wingShape.lineTo(-1.58, 5.75);
  wingShape.lineTo(-1.35, 0);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });

  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.position.set(0.25, 1.32, 0.55);
  rightWing.rotation.x = Math.PI / 2 - 0.055;

  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.position.set(0.25, 1.2, -0.55);
  leftWing.rotation.x = -Math.PI / 2 + 0.055;
  group.add(rightWing, leftWing);

  // Upward Canted Pink Winglets + Navigation Lights
  const wingletShape = new THREE.Shape();
  wingletShape.moveTo(0.45, 0);
  wingletShape.lineTo(-0.08, 0.78);
  wingletShape.lineTo(-0.52, 0.78);
  wingletShape.lineTo(-0.42, 0);
  wingletShape.closePath();
  const wingletGeo = new THREE.ExtrudeGeometry(wingletShape, {
    depth: 0.05,
    bevelEnabled: false,
  });

  const rightWinglet = new THREE.Mesh(wingletGeo, liveryMat);
  rightWinglet.position.set(-0.92, 1.56, 6.26);
  rightWinglet.rotation.x = 0.22;

  const leftWinglet = new THREE.Mesh(wingletGeo, liveryMat);
  leftWinglet.position.set(-0.92, 1.56, -6.31);
  leftWinglet.rotation.x = -0.22;
  group.add(rightWinglet, leftWinglet);

  const navRed = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 2.0 })
  );
  navRed.position.set(-0.8, 1.62, -6.34);
  const navGreen = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 2.0 })
  );
  navGreen.position.set(-0.8, 1.62, 6.34);
  const strobeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xf9a8d4,
    emissiveIntensity: 1.8,
  });
  const dorsalBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), strobeMat);
  dorsalBeacon.position.set(0.6, 2.46, 0);
  group.add(navRed, navGreen, dorsalBeacon);

  // 3. Tail Empennage (Vertical Fin + Horizontal Stabilizers)
  const vTailShape = new THREE.Shape();
  vTailShape.moveTo(1.15, 0);
  vTailShape.lineTo(-0.65, 2.25);
  vTailShape.lineTo(-1.68, 2.25);
  vTailShape.lineTo(-1.45, 0);
  vTailShape.closePath();

  const vTail = new THREE.Mesh(
    new THREE.ExtrudeGeometry(vTailShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    }),
    liveryMat
  );
  vTail.position.set(-4.85, 1.85, -0.07);
  group.add(vTail);

  // White airline emblem disc on both sides of vertical tail
  const tailBadge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.21, 18),
    fuselageMat
  );
  tailBadge.rotation.x = Math.PI / 2;
  tailBadge.position.set(-5.55, 3.05, 0);
  group.add(tailBadge);

  const hStabShape = new THREE.Shape();
  hStabShape.moveTo(0.55, 0);
  hStabShape.lineTo(-0.45, 2.15);
  hStabShape.lineTo(-1.05, 2.15);
  hStabShape.lineTo(-0.85, 0);
  hStabShape.closePath();
  const hStabGeo = new THREE.ExtrudeGeometry(hStabShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 1,
  });
  const rightStab = new THREE.Mesh(hStabGeo, liveryMat);
  rightStab.position.set(-5.3, 1.86, 0.2);
  rightStab.rotation.x = Math.PI / 2 - 0.06;
  const leftStab = new THREE.Mesh(hStabGeo, liveryMat);
  leftStab.position.set(-5.3, 1.78, -0.2);
  leftStab.rotation.x = -Math.PI / 2 + 0.06;
  group.add(rightStab, leftStab);

  // 4. Twin Under-Wing Turbofan Engines
  for (const side of [-1, 1]) {
    const engGroup = new THREE.Group();
    engGroup.position.set(0.85, 0.94, side * 2.35);

    const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 0.16), wingMat);
    pylon.position.set(-0.2, 0.36, 0);

    const cowling = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.36, 1.48, 20),
      fuselageMat
    );
    cowling.rotation.z = Math.PI / 2;

    const liveryRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.41, 0.405, 0.32, 20),
      liveryMat
    );
    liveryRing.rotation.z = Math.PI / 2;
    liveryRing.position.x = -0.25;

    const intakeLip = new THREE.Mesh(
      new THREE.TorusGeometry(0.39, 0.045, 10, 22),
      mats.brushedMetal
    );
    intakeLip.rotation.y = Math.PI / 2;
    intakeLip.position.x = 0.74;

    const fanDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 16), mats.darkSteel);
    fanDisk.rotation.z = Math.PI / 2;
    fanDisk.position.x = 0.62;

    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 14), liveryMat);
    spinner.rotation.z = -Math.PI / 2;
    spinner.position.x = 0.74;

    const exhaust = new THREE.Mesh(
      new THREE.ConeGeometry(0.26, 0.55, 16),
      mats.darkSteel
    );
    exhaust.rotation.z = Math.PI / 2;
    exhaust.position.x = -0.82;

    engGroup.add(pylon, cowling, liveryRing, intakeLip, fanDisk, spinner, exhaust);
    group.add(engGroup);
  }

  // 5. Tricycle Landing Gear (grounded at y = 0)
  const landingGearGroup = new THREE.Group();

  // Nose Gear
  const noseStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.92, 10), mats.brushedMetal);
  noseStrut.position.set(4.15, 0.68, 0);
  landingGearGroup.add(noseStrut);
  for (const nz of [-0.14, 0.14]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.11, 14), tireMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(4.15, 0.22, nz);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 12), mats.brushedMetal);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(4.15, 0.22, nz);
    landingGearGroup.add(wheel, hub);
  }

  // Main Left & Right Gear
  for (const side of [-1, 1]) {
    const mz = side * 1.42;
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.05, 10), mats.brushedMetal);
    strut.position.set(-0.55, 0.82, mz);
    landingGearGroup.add(strut);
    for (const offset of [-0.18, 0.18]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.16, 16), tireMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(-0.55, 0.32, mz + offset);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.17, 12), mats.brushedMetal);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(-0.55, 0.32, mz + offset);
      landingGearGroup.add(wheel, hub);
    }
  }
  group.add(landingGearGroup);

  group.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });

  return { group, landingGearGroup, strobeMat };
}

