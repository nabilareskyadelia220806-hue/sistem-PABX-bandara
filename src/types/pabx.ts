export type ViewMode = 'overview' | 'room' | 'monitor';

export type CameraPreset = 'isometric' | 'top' | 'side';

export type RoomCategory = 'external' | 'core' | 'distribution' | 'wired' | 'wireless';

export type MediaType = 'Kabel' | 'Nirkabel' | 'Eksternal';

export type DeviceStatus =
  | 'Idle'
  | 'Calling'
  | 'Ringing'
  | 'Connected'
  | 'Priority Alert'
  | 'ACTIVE'
  | 'STANDBY'
  | 'FAULT'
  | 'Normal'
  | 'Battery Backup';

export type CallStage =
  | 'idle'
  | 'stage1_initiation'
  | 'stage2_signaling_server'
  | 'stage3_pabx_routing'
  | 'stage4_ringing'
  | 'stage5_connected'
  | 'stage6_teardown';

export type CallType =
  | 'Kabel ke Kabel'
  | 'Nirkabel ke Nirkabel'
  | 'Lintas-Media'
  | 'Eksternal';

export interface Vector3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface DeviceInfo {
  id: string;
  roomId: string;
  name: string;
  shortLabel: string;
  extension?: string;
  media?: MediaType;
  role: string;
  functionDesc: string;
  howItWorks: string;
  connections: string[];
  signalPath: string;
  isEndpoint?: boolean;
  defaultStatus: DeviceStatus;
}

export interface RoomZoneInfo {
  id: string;
  code: string;
  name: string;
  shortName: string;
  category: RoomCategory;
  mediaLabel: string;
  extension?: string;
  primaryEndpointDeviceId?: string;
  description: string;
  signalFlowSummary: string;
  boundsCenter: Vector3Tuple;
  cameraPosition: Vector3Tuple;
  cameraTarget: Vector3Tuple;
  labelPosition: Vector3Tuple;
  accentHex: string;
  devices: DeviceInfo[];
}

export interface EndpointOption {
  deviceId: string;
  roomId: string;
  extension: string;
  roomName: string;
  deviceName: string;
  media: MediaType;
  infraLabel: string;
  routeSteps: string[];
  isPriority?: boolean;
}

export interface ActiveCallState {
  callId: string;
  sourceDeviceId: string;
  targetDeviceId: string;
  stage: CallStage;
  callType: CallType;
  isCrossMedia: boolean;
  isPriority: boolean;
  startedAt: number | null;
  connectedAt: number | null;
  durationSec: number;
  activeServerName: 'Server Utama' | 'Server Cadangan';
}

export interface CdrRecord {
  id: string;
  timestamp: string;
  sourceExt: string;
  sourceRoom: string;
  targetExt: string;
  targetRoom: string;
  durationSec: number;
  mediaTransition: string;
  callType: CallType;
  serverUsed: string;
  status: 'Selesai' | 'Terputus (Failover)' | 'Prioritas Darurat' | 'Dibatalkan';
}

export interface SystemEventLog {
  id: string;
  timestamp: string;
  category: 'CALL' | 'ROUTING' | 'FAILOVER' | 'POWER' | 'CDR';
  message: string;
  serverTag: string;
}

export interface SimulationScenarioPreset {
  id: string;
  title: string;
  subtitle: string;
  sourceDeviceId: string;
  targetDeviceId: string;
  isCrossMedia: boolean;
}
