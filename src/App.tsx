import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomDock } from './components/BottomDock';
import { DualEndpointMonitor } from './components/DualEndpointMonitor';
import { RoomFocusDrawer } from './components/RoomFocusDrawer';
import { TopBar } from './components/TopBar';
import { Viewport3D } from './components/Viewport3D';
import {
  ROOM_ZONES,
  STAGE_LABELS,
  findDeviceById,
  findEndpointByDeviceId,
} from './data/airportData';
import {
  ActiveCallState,
  CallType,
  CameraPreset,
  CdrRecord,
  DeviceInfo,
  SimulationScenarioPreset,
  SystemEventLog,
  ViewMode,
} from './types/pabx';
import { audioSynth } from './utils/audioSynth';

function nowTimeStr(): string {
  return new Date().toLocaleTimeString('id-ID', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function determineCallType(srcId: string, tgtId: string): {
  callType: CallType;
  isCrossMedia: boolean;
} {
  const src = findEndpointByDeviceId(srcId);
  const tgt = findEndpointByDeviceId(tgtId);
  if (!src || !tgt) return { callType: 'Kabel ke Kabel', isCrossMedia: false };

  const isCrossMedia = src.media !== tgt.media;
  if (src.media === 'Eksternal' || tgt.media === 'Eksternal') {
    return { callType: 'Eksternal', isCrossMedia };
  }
  if (isCrossMedia) {
    return { callType: 'Lintas-Media', isCrossMedia: true };
  }
  return {
    callType: src.media === 'Kabel' ? 'Kabel ke Kabel' : 'Nirkabel ke Nirkabel',
    isCrossMedia: false,
  };
}

export default function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('overview');
  const [focusedRoomId, setFocusedRoomId] = useState<string>('ruang-server');
  const [selectedDevice, setSelectedDevice] = useState<DeviceInfo | null>(null);

  const [sourceDeviceId, setSourceDeviceId] = useState<string>('dev-tel-101');
  const [targetDeviceId, setTargetDeviceId] = useState<string>('dev-tel-201');
  const [activeCall, setActiveCall] = useState<ActiveCallState | null>(null);

  const [primaryServerFailed, setPrimaryServerFailed] = useState<boolean>(false);
  const [upsOnBattery, setUpsOnBattery] = useState<boolean>(false);
  const [showCables, setShowCables] = useState<boolean>(true);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);
  const [show3dInMonitor, setShow3dInMonitor] = useState<boolean>(true);

  const [cameraPresetRequest, setCameraPresetRequest] = useState<{
    preset: CameraPreset;
    seq: number;
  } | null>(null);
  const [focusRoomRequest, setFocusRoomRequest] = useState<{
    roomId: string;
    seq: number;
  } | null>(null);

  const [cdrRecords, setCdrRecords] = useState<CdrRecord[]>([
    {
      id: 'cdr-init-1',
      timestamp: '08:14:22',
      sourceExt: 'Ext. 101',
      sourceRoom: 'Ruang Kontrol AOCC',
      targetExt: 'Ext. 201',
      targetRoom: 'Area Terminal & Apron (IP-DECT)',
      durationSec: 47,
      mediaTransition: 'Kabel -> Server PABX -> Nirkabel',
      callType: 'Lintas-Media',
      serverUsed: 'Server Utama',
      status: 'Selesai',
    },
    {
      id: 'cdr-init-2',
      timestamp: '08:21:05',
      sourceExt: 'Ext. 203',
      sourceRoom: 'Lapangan / Airside (Radio)',
      targetExt: 'Ext. 102',
      targetRoom: 'Kantor Administrasi & Ops',
      durationSec: 32,
      mediaTransition: 'Nirkabel -> Server PABX -> Kabel',
      callType: 'Lintas-Media',
      serverUsed: 'Server Utama',
      status: 'Selesai',
    },
  ]);

  const [eventLogs, setEventLogs] = useState<SystemEventLog[]>([
    {
      id: 'ev-init-1',
      timestamp: '08:00:00',
      category: 'ROUTING',
      message:
        'Unit Pusat PABX Hibrida aktif. Sinkronisasi Heartbeat Server Utama (ACTIVE) <-> Server Cadangan (STANDBY) normal.',
      serverTag: 'Server Utama',
    },
  ]);

  const stageTimersRef = useRef<number[]>([]);
  const durationTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    stageTimersRef.current.forEach((id) => window.clearTimeout(id));
    stageTimersRef.current = [];
    if (durationTimerRef.current !== null) {
      window.clearInterval(durationTimerRef.current);
      durationTimerRef.current = null;
    }
  }, []);

  const appendEventLog = useCallback(
    (
      category: SystemEventLog['category'],
      message: string,
      serverTag?: string
    ) => {
      setEventLogs((prev) => [
        {
          id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowTimeStr(),
          category,
          message,
          serverTag:
            serverTag ?? (primaryServerFailed ? 'Server Cadangan' : 'Server Utama'),
        },
        ...prev.slice(0, 49),
      ]);
    },
    [primaryServerFailed]
  );

  // Keyboard shortcut 'H' to hide/show bottom HUD dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'h' &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLSelectElement)
      ) {
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Cleanup timers on unmount
  useEffect(() => clearTimers, [clearTimers]);

  const startCallSimulation = useCallback(
    (srcId: string, tgtId: string) => {
      if (srcId === tgtId) return;
      clearTimers();

      const epA = findEndpointByDeviceId(srcId);
      const epB = findEndpointByDeviceId(tgtId);
      if (!epA || !epB) return;

      const { callType, isCrossMedia } = determineCallType(srcId, tgtId);
      const isPriority = Boolean(epA.isPriority || epB.isPriority);
      const serverName = primaryServerFailed ? 'Server Cadangan' : 'Server Utama';
      const callId = `call-${Date.now()}`;

      audioSynth.playDialBeep();
      appendEventLog(
        'CALL',
        `Inisiasi panggilan dari ${epA.extension} (${epA.roomName}) menuju ${epB.extension} (${epB.roomName}).`,
        serverName
      );

      setActiveCall({
        callId,
        sourceDeviceId: srcId,
        targetDeviceId: tgtId,
        stage: 'stage1_initiation',
        callType,
        isCrossMedia,
        isPriority,
        startedAt: Date.now(),
        connectedAt: null,
        durationSec: 0,
        activeServerName: serverName,
      });

      const t1 = window.setTimeout(() => {
        setActiveCall((prev) =>
          prev && prev.callId === callId
            ? { ...prev, stage: 'stage2_signaling_server' }
            : prev
        );
        appendEventLog(
          'ROUTING',
          `Pensinyalan dikirim melalui ${epA.infraLabel} menuju Ruang Server Utama.`,
          serverName
        );
      }, 1100);

      const t2 = window.setTimeout(() => {
        setActiveCall((prev) =>
          prev && prev.callId === callId
            ? { ...prev, stage: 'stage3_pabx_routing' }
            : prev
        );
        appendEventLog(
          'ROUTING',
          `Call Control memverifikasi ${epB.extension} · Jenis: ${callType}${
            isPriority ? ' (PRIORITAS DARURAT)' : ''
          }.`,
          serverName
        );
      }, 2400);

      const t3 = window.setTimeout(() => {
        audioSynth.playRingPulse();
        setActiveCall((prev) =>
          prev && prev.callId === callId
            ? { ...prev, stage: 'stage4_ringing' }
            : prev
        );
        appendEventLog(
          'CALL',
          `Sinyal dering diteruskan dari Server PABX menuju ${epB.extension} (${epB.roomName}).`,
          serverName
        );
      }, 3800);

      const t4 = window.setTimeout(() => {
        audioSynth.playConnectedChime();
        setActiveCall((prev) =>
          prev && prev.callId === callId
            ? { ...prev, stage: 'stage5_connected', connectedAt: Date.now() }
            : prev
        );
        appendEventLog(
          'CALL',
          `Panggilan terhubung (Connected) antara ${epA.extension} dan ${epB.extension} melalui ${serverName}.`,
          serverName
        );

        durationTimerRef.current = window.setInterval(() => {
          setActiveCall((prev) =>
            prev && prev.callId === callId && prev.stage === 'stage5_connected'
              ? { ...prev, durationSec: prev.durationSec + 1 }
              : prev
          );
        }, 1000);
      }, 6400);

      stageTimersRef.current.push(t1, t2, t3, t4);
    },
    [appendEventLog, clearTimers, primaryServerFailed]
  );

  const answerCallNow = useCallback(() => {
    if (!activeCall || activeCall.stage !== 'stage4_ringing') return;
    clearTimers();
    audioSynth.playConnectedChime();
    const callId = activeCall.callId;
    setActiveCall((prev) =>
      prev ? { ...prev, stage: 'stage5_connected', connectedAt: Date.now() } : prev
    );
    durationTimerRef.current = window.setInterval(() => {
      setActiveCall((prev) =>
        prev && prev.callId === callId && prev.stage === 'stage5_connected'
          ? { ...prev, durationSec: prev.durationSec + 1 }
          : prev
      );
    }, 1000);
  }, [activeCall, clearTimers]);

  const stopActiveCall = useCallback(() => {
    if (!activeCall) return;
    clearTimers();

    const epA = findEndpointByDeviceId(activeCall.sourceDeviceId);
    const epB = findEndpointByDeviceId(activeCall.targetDeviceId);
    const serverName = primaryServerFailed ? 'Server Cadangan' : 'Server Utama';

    if (epA && epB) {
      const record: CdrRecord = {
        id: `cdr-${Date.now()}`,
        timestamp: nowTimeStr(),
        sourceExt: epA.extension,
        sourceRoom: epA.roomName,
        targetExt: epB.extension,
        targetRoom: epB.roomName,
        durationSec: activeCall.durationSec,
        mediaTransition: `${epA.media} -> Server PABX -> ${epB.media}`,
        callType: activeCall.callType,
        serverUsed: serverName,
        status: activeCall.isPriority
          ? 'Prioritas Darurat'
          : activeCall.stage === 'stage5_connected'
          ? 'Selesai'
          : 'Dibatalkan',
      };
      setCdrRecords((prev) => [record, ...prev.slice(0, 29)]);
      appendEventLog(
        'CDR',
        `Panggilan diakhiri (On-Hook). CDR dicatat: ${epA.extension} -> ${epB.extension} (${activeCall.durationSec} detik).`,
        serverName
      );
    }

    setActiveCall((prev) => (prev ? { ...prev, stage: 'stage6_teardown' } : null));
    const resetTimer = window.setTimeout(() => {
      setActiveCall(null);
    }, 900);
    stageTimersRef.current.push(resetTimer);
  }, [activeCall, appendEventLog, clearTimers, primaryServerFailed]);

  const handleToggleFailover = useCallback(() => {
    setPrimaryServerFailed((prevFailed) => {
      const nextFailed = !prevFailed;
      if (nextFailed) {
        audioSynth.playFailoverAlert();
        appendEventLog(
          'FAILOVER',
          'Gangguan terdeteksi pada Server Utama! Failover Otomatis mengalihkan kendali ACTIVE ke Server Cadangan.',
          'Server Cadangan'
        );
        setActiveCall((curr) =>
          curr ? { ...curr, activeServerName: 'Server Cadangan' } : curr
        );
      } else {
        audioSynth.playConnectedChime();
        appendEventLog(
          'FAILOVER',
          'Server Utama pulih dan kembali mengambil peran ACTIVE. Server Cadangan kembali ke mode STANDBY.',
          'Server Utama'
        );
        setActiveCall((curr) =>
          curr ? { ...curr, activeServerName: 'Server Utama' } : curr
        );
      }
      return nextFailed;
    });
  }, [appendEventLog]);

  const handleToggleUps = useCallback(() => {
    setUpsOnBattery((prev) => {
      const next = !prev;
      appendEventLog(
        'POWER',
        next
          ? 'Pasokan listrik utama terputus! Unit UPS Redundan menopang Ruang Server dengan Baterai Backup (94%).'
          : 'Pasokan listrik PLN/Genset bandara pulih. UPS kembali ke mode Normal Online.',
        primaryServerFailed ? 'Server Cadangan' : 'Server Utama'
      );
      return next;
    });
  }, [appendEventLog, primaryServerFailed]);

  const handleSelectRoom = useCallback((roomId: string) => {
    setFocusedRoomId(roomId);
    setSelectedDevice(null);
    setViewMode('room');
    setFocusRoomRequest((prev) => ({ roomId, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  const handleSelectDevice = useCallback((deviceId: string, roomId: string) => {
    const found = findDeviceById(deviceId);
    setFocusedRoomId(roomId);
    setSelectedDevice(found?.device ?? null);
    setViewMode('room');
    setFocusRoomRequest((prev) => ({ roomId, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  const handleBackToOverview = useCallback(() => {
    setViewMode('overview');
    setSelectedDevice(null);
    setCameraPresetRequest((prev) => ({
      preset: 'isometric',
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  const handleChangeViewMode = useCallback(
    (mode: ViewMode) => {
      setViewMode(mode);
      if (mode === 'overview') {
        setCameraPresetRequest((prev) => ({
          preset: 'isometric',
          seq: (prev?.seq ?? 0) + 1,
        }));
      } else if (mode === 'room') {
        setFocusRoomRequest((prev) => ({
          roomId: focusedRoomId,
          seq: (prev?.seq ?? 0) + 1,
        }));
      }
    },
    [focusedRoomId]
  );

  const handleRunPreset = useCallback(
    (preset: SimulationScenarioPreset) => {
      setSourceDeviceId(preset.sourceDeviceId);
      setTargetDeviceId(preset.targetDeviceId);
      startCallSimulation(preset.sourceDeviceId, preset.targetDeviceId);
    },
    [startCallSimulation]
  );

  const handleTestCallFromRoom = useCallback(
    (deviceId: string) => {
      const target =
        deviceId === 'dev-tel-101'
          ? 'dev-tel-201'
          : deviceId === 'dev-tel-201'
          ? 'dev-tel-101'
          : 'dev-tel-101';
      setSourceDeviceId(deviceId);
      setTargetDeviceId(target);
      startCallSimulation(deviceId, target);
      setViewMode('monitor');
    },
    [startCallSimulation]
  );

  const handleToggleAudio = useCallback(() => {
    setAudioEnabled((prev) => {
      const next = !prev;
      audioSynth.enabled = next;
      if (next) audioSynth.playConnectedChime();
      return next;
    });
  }, []);

  const currentRoom = useMemo(
    () => ROOM_ZONES.find((r) => r.id === focusedRoomId) ?? ROOM_ZONES[1],
    [focusedRoomId]
  );

  const sceneSimState = useMemo(
    () => ({
      viewMode,
      focusedRoomId: viewMode === 'room' ? focusedRoomId : null,
      selectedDeviceId: selectedDevice?.id ?? null,
      activeCall,
      primaryServerFailed,
      upsOnBattery,
      showCables,
    }),
    [
      viewMode,
      focusedRoomId,
      selectedDevice,
      activeCall,
      primaryServerFailed,
      upsOnBattery,
      showCables,
    ]
  );

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#fff0f6] text-[#4a1235]">
      <TopBar
        viewMode={viewMode}
        onChangeViewMode={handleChangeViewMode}
        onOpenQuickCall={() => setViewMode('monitor')}
        hasActiveCall={Boolean(activeCall && activeCall.stage !== 'idle')}
      />

      <main className="relative flex-1 overflow-hidden">
        {/* Live 3D Viewport */}
        <div
          className={`w-full transition-all duration-200 ${
            viewMode === 'monitor'
              ? show3dInMonitor
                ? 'h-[calc(38vh-56px)]'
                : 'h-0 overflow-hidden'
              : 'h-full'
          }`}
        >
          <Viewport3D
            simState={sceneSimState}
            cameraPresetRequest={cameraPresetRequest}
            focusRoomRequest={focusRoomRequest}
            onSelectRoom={handleSelectRoom}
            onSelectDevice={handleSelectDevice}
            showLabels={showLabels}
            viewMode={viewMode}
          />
        </div>

        {/* Compact Active Call & Server Status Strip during 3D Overview / Room Focus */}
        {viewMode !== 'monitor' && (
          <div className="pointer-events-none fixed top-16 right-4 z-20 flex flex-col items-end gap-2">
            <div className="pointer-events-auto rounded-lg border border-pink-200 bg-[#fff5f9]/95 px-3.5 py-2 text-xs shadow-xl">
              <div className="flex items-center gap-3">
                <span className="text-[#8c436b]">Server Pengendali:</span>
                <span
                  className={`font-mono font-semibold ${
                    primaryServerFailed ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {primaryServerFailed
                    ? 'Server Cadangan ACTIVE (Failover)'
                    : 'Server Utama ACTIVE'}
                </span>
                <span aria-hidden="true" className="text-pink-300">
                  ·
                </span>
                <span className={upsOnBattery ? 'font-mono text-amber-700' : 'font-mono text-[#5c1b41]'}>
                  {upsOnBattery ? 'UPS: Baterai Backup' : 'UPS: Normal'}
                </span>
              </div>

              {activeCall && activeCall.stage !== 'idle' && (
                <div className="mt-1.5 flex items-center justify-between gap-3 border-t border-pink-100 pt-1.5">
                  <span
                    className={`font-medium ${
                      activeCall.isCrossMedia ? 'text-rose-600' : 'text-pink-600'
                    }`}
                  >
                    {STAGE_LABELS[activeCall.stage].title}
                  </span>
                  <button
                    type="button"
                    onClick={() => setViewMode('monitor')}
                    className="font-semibold text-pink-600 hover:text-pink-700 underline cursor-pointer"
                  >
                    Buka Monitor
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Mode 2: Room Focus & Device Inspector Drawer */}
        {viewMode === 'room' && (
          <RoomFocusDrawer
            room={currentRoom}
            selectedDevice={selectedDevice}
            activeCall={activeCall}
            primaryServerFailed={primaryServerFailed}
            upsOnBattery={upsOnBattery}
            onSelectDevice={(dev) => setSelectedDevice(dev)}
            onClearSelectedDevice={() => setSelectedDevice(null)}
            onBackToOverview={handleBackToOverview}
            onSwitchRoom={handleSelectRoom}
            onTestCallFromRoom={handleTestCallFromRoom}
            onOpenMonitor={() => setViewMode('monitor')}
          />
        )}

        {/* Mode 1 & 2: Collapsible Bottom Control Dock */}
        {viewMode !== 'monitor' && (
          <BottomDock
            collapsed={dockCollapsed}
            onToggleCollapse={() => setDockCollapsed((c) => !c)}
            onSelectCameraPreset={(preset) =>
              setCameraPresetRequest((prev) => ({
                preset,
                seq: (prev?.seq ?? 0) + 1,
              }))
            }
            showCables={showCables}
            onToggleShowCables={() => setShowCables((v) => !v)}
            showLabels={showLabels}
            onToggleShowLabels={() => setShowLabels((v) => !v)}
            audioEnabled={audioEnabled}
            onToggleAudio={handleToggleAudio}
            primaryServerFailed={primaryServerFailed}
            onToggleFailover={handleToggleFailover}
            upsOnBattery={upsOnBattery}
            onToggleUps={handleToggleUps}
            onRunPreset={handleRunPreset}
            hasActiveCall={Boolean(activeCall && activeCall.stage !== 'idle')}
            onStopCall={stopActiveCall}
          />
        )}

        {/* Mode 3: Dual-Endpoint & Server Live Monitor */}
        {viewMode === 'monitor' && (
          <DualEndpointMonitor
            sourceDeviceId={sourceDeviceId}
            targetDeviceId={targetDeviceId}
            onChangeSource={setSourceDeviceId}
            onChangeTarget={setTargetDeviceId}
            activeCall={activeCall}
            primaryServerFailed={primaryServerFailed}
            upsOnBattery={upsOnBattery}
            cdrRecords={cdrRecords}
            eventLogs={eventLogs}
            onStartCall={() => startCallSimulation(sourceDeviceId, targetDeviceId)}
            onAnswerCall={answerCallNow}
            onStopCall={stopActiveCall}
            onToggleFailover={handleToggleFailover}
            onToggleUps={handleToggleUps}
            onRunPreset={handleRunPreset}
            onBackToOverview={handleBackToOverview}
            show3dPreview={show3dInMonitor}
            onToggle3dPreview={() => setShow3dInMonitor((v) => !v)}
          />
        )}
      </main>
    </div>
  );
}
