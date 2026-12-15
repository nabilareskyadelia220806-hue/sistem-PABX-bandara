import React from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Cpu,
  PhoneCall,
  Radio,
  Server,
  ShieldAlert,
  X,
} from 'lucide-react';
import { ROOM_ZONES } from '../data/airportData';
import {
  ActiveCallState,
  DeviceInfo,
  DeviceStatus,
  RoomZoneInfo,
} from '../types/pabx';

interface RoomFocusDrawerProps {
  room: RoomZoneInfo;
  selectedDevice: DeviceInfo | null;
  activeCall: ActiveCallState | null;
  primaryServerFailed: boolean;
  upsOnBattery: boolean;
  onSelectDevice: (device: DeviceInfo) => void;
  onClearSelectedDevice: () => void;
  onBackToOverview: () => void;
  onSwitchRoom: (roomId: string) => void;
  onTestCallFromRoom: (deviceId: string) => void;
  onOpenMonitor: () => void;
}

export const RoomFocusDrawer: React.FC<RoomFocusDrawerProps> = ({
  room,
  selectedDevice,
  activeCall,
  primaryServerFailed,
  upsOnBattery,
  onSelectDevice,
  onClearSelectedDevice,
  onBackToOverview,
  onSwitchRoom,
  onTestCallFromRoom,
  onOpenMonitor,
}) => {
  const currentIdx = ROOM_ZONES.findIndex((r) => r.id === room.id);
  const prevRoom = ROOM_ZONES[(currentIdx - 1 + ROOM_ZONES.length) % ROOM_ZONES.length];
  const nextRoom = ROOM_ZONES[(currentIdx + 1) % ROOM_ZONES.length];

  const getDynamicDeviceStatus = (device: DeviceInfo): DeviceStatus => {
    if (device.id === 'dev-pabx-active') {
      return primaryServerFailed ? 'FAULT' : 'ACTIVE';
    }
    if (device.id === 'dev-pabx-standby') {
      return primaryServerFailed ? 'ACTIVE' : 'STANDBY';
    }
    if (device.id === 'dev-ups') {
      return upsOnBattery ? 'Battery Backup' : 'Normal';
    }
    if (activeCall && activeCall.stage !== 'idle') {
      const isSrc = activeCall.sourceDeviceId === device.id;
      const isTgt = activeCall.targetDeviceId === device.id;
      if (isSrc || isTgt) {
        if (activeCall.isPriority && device.id === 'dev-tel-199') {
          return 'Priority Alert';
        }
        if (
          isSrc &&
          (activeCall.stage === 'stage1_initiation' ||
            activeCall.stage === 'stage2_signaling_server' ||
            activeCall.stage === 'stage3_pabx_routing')
        ) {
          return 'Calling';
        }
        if (isTgt && activeCall.stage === 'stage4_ringing') {
          return 'Ringing';
        }
        if (activeCall.stage === 'stage5_connected') {
          return 'Connected';
        }
      }
    }
    return device.defaultStatus;
  };

  const getStatusColorClass = (status: DeviceStatus) => {
    switch (status) {
      case 'ACTIVE':
      case 'Connected':
      case 'Normal':
        return 'text-emerald-700';
      case 'STANDBY':
      case 'Battery Backup':
      case 'Ringing':
        return 'text-amber-700';
      case 'Calling':
        return 'text-pink-600';
      case 'FAULT':
      case 'Priority Alert':
        return 'text-rose-600';
      default:
        return 'text-[#8c436b]';
    }
  };

  return (
    <aside
      aria-label="Detail Ruangan dan Perangkat 3D"
      className="fixed top-16 left-4 z-20 flex max-h-[calc(100vh-148px)] w-[390px] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-xl border border-pink-200 bg-[#fff5f9]/95 shadow-2xl"
    >
      {/* Header Navigation Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-pink-100 px-4 py-3">
        <button
          type="button"
          onClick={onBackToOverview}
          className="flex items-center gap-1.5 text-xs font-semibold text-pink-600 hover:text-pink-700 whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Menyeluruh</span>
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onSwitchRoom(prevRoom.id)}
            title={`Sebelumnya: ${prevRoom.shortName}`}
            className="rounded border border-pink-200 bg-white p-1 text-[#6a264d] hover:bg-pink-50 cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onSwitchRoom(nextRoom.id)}
            title={`Berikutnya: ${nextRoom.shortName}`}
            className="rounded border border-pink-200 bg-white p-1 text-[#6a264d] hover:bg-pink-50 cursor-pointer"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Room Switcher Select */}
      <div className="border-b border-pink-100 bg-pink-50/70 px-4 py-2">
        <select
          aria-label="Pilih Ruangan atau Zona"
          value={room.id}
          onChange={(e) => onSwitchRoom(e.target.value)}
          className="w-full rounded-md border border-pink-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#4a1235] focus:border-pink-500 focus:outline-none"
        >
          {ROOM_ZONES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.code} — {r.shortName}
            </option>
          ))}
        </select>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {/* Room Identity */}
        <div>
          <div className="flex items-center gap-2 text-xs text-[#8c436b]">
            <span className="font-mono font-semibold text-pink-600">{room.code}</span>
            <span aria-hidden="true">·</span>
            <span>{room.mediaLabel}</span>
          </div>
          <h2 className="font-display mt-1 text-base font-bold text-[#4a1235]">
            {room.name}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#6a264d]">
            {room.description}
          </p>
        </div>

        {/* Signal Flow Box */}
        <div className="border-t border-pink-100 pt-3">
          <div className="text-xs font-semibold text-[#4a1235]">
            Alur Jalur Komunikasi
          </div>
          <p className="mt-1 font-mono text-[11px] leading-relaxed text-pink-700">
            {room.signalFlowSummary}
          </p>
        </div>

        {/* Test Call CTA for Endpoint Rooms */}
        {room.primaryEndpointDeviceId && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onTestCallFromRoom(room.primaryEndpointDeviceId!)}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-pink-500 px-3 py-2 text-xs font-semibold text-white hover:bg-pink-600 cursor-pointer"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              <span>Uji Panggilan dari {room.extension ? `Ext. ${room.extension}` : 'Zona Ini'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenMonitor}
              className="rounded-lg border border-pink-200 bg-white px-3 py-2 text-xs font-medium text-[#5c1b41] hover:bg-pink-50 cursor-pointer"
            >
              Monitor
            </button>
          </div>
        )}

        {/* Selected Device Technical Sheet */}
        {selectedDevice && (
          <div className="rounded-lg border border-pink-300 bg-white p-3.5 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#8c436b]">
                  <span>Detail Perangkat 3D</span>
                  {selectedDevice.extension && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold text-pink-600">
                        Ext. {selectedDevice.extension}
                      </span>
                    </>
                  )}
                </div>
                <h3 className="font-display mt-0.5 text-sm font-bold text-[#4a1235]">
                  {selectedDevice.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClearSelectedDevice}
                aria-label="Tutup detail perangkat"
                className="rounded p-1 text-[#8c436b] hover:bg-pink-50 hover:text-pink-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-2.5 space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-pink-100 pb-1.5">
                <span className="text-[#8c436b]">Status Perangkat</span>
                <span
                  className={`font-mono font-semibold ${getStatusColorClass(
                    getDynamicDeviceStatus(selectedDevice)
                  )}`}
                >
                  {getDynamicDeviceStatus(selectedDevice)}
                </span>
              </div>
              <div>
                <span className="font-semibold text-[#4a1235]">Fungsi: </span>
                <span className="text-[#6a264d]">{selectedDevice.functionDesc}</span>
              </div>
              <div>
                <span className="font-semibold text-[#4a1235]">Cara Kerja: </span>
                <span className="text-[#6a264d]">{selectedDevice.howItWorks}</span>
              </div>
              <div>
                <span className="font-semibold text-[#4a1235]">Koneksi Terhubung: </span>
                <span className="text-[#6a264d]">
                  {selectedDevice.connections.join(' · ')}
                </span>
              </div>
              <div>
                <span className="font-semibold text-[#4a1235]">Jalur Sinyal: </span>
                <span className="font-mono text-[11px] text-pink-700">
                  {selectedDevice.signalPath}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Device List inside Room */}
        <div className="border-t border-pink-100 pt-3">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#4a1235]">
              Daftar Perangkat ({room.devices.length})
            </span>
            <span className="text-[#8c436b]">Klik perangkat untuk inspeksi</span>
          </div>

          <div className="space-y-1.5">
            {room.devices.map((dev) => {
              const status = getDynamicDeviceStatus(dev);
              const isSelected = selectedDevice?.id === dev.id;
              return (
                <button
                  key={dev.id}
                  type="button"
                  onClick={() => onSelectDevice(dev)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-pink-400 bg-pink-100 text-[#4a1235]'
                      : 'border-pink-200 bg-white text-[#4a1235] hover:border-pink-300 hover:bg-pink-50'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {room.category === 'core' ? (
                      <Server className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : room.category === 'wireless' ? (
                      <Radio className="h-4 w-4 shrink-0 text-amber-600" />
                    ) : dev.id === 'dev-tel-199' ? (
                      <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600" />
                    ) : (
                      <Cpu className="h-4 w-4 shrink-0 text-pink-500" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold">{dev.name}</div>
                      <div className="truncate text-[11px] text-[#8c436b]">
                        {dev.extension ? `Ext. ${dev.extension} · ` : ''}
                        {dev.role}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`font-mono text-[11px] font-semibold shrink-0 ${getStatusColorClass(
                      status
                    )}`}
                  >
                    {status}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
};
