import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Eye,
  EyeOff,
  PhoneCall,
  PhoneOff,
  Radio,
  RefreshCw,
  Server,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import {
  ENDPOINT_OPTIONS,
  SIMULATION_PRESETS,
  STAGE_LABELS,
  findEndpointByDeviceId,
} from '../data/airportData';
import {
  ActiveCallState,
  CallStage,
  CdrRecord,
  SimulationScenarioPreset,
  SystemEventLog,
} from '../types/pabx';

interface DualEndpointMonitorProps {
  sourceDeviceId: string;
  targetDeviceId: string;
  onChangeSource: (deviceId: string) => void;
  onChangeTarget: (deviceId: string) => void;
  activeCall: ActiveCallState | null;
  primaryServerFailed: boolean;
  upsOnBattery: boolean;
  cdrRecords: CdrRecord[];
  eventLogs: SystemEventLog[];
  onStartCall: () => void;
  onAnswerCall: () => void;
  onStopCall: () => void;
  onToggleFailover: () => void;
  onToggleUps: () => void;
  onRunPreset: (preset: SimulationScenarioPreset) => void;
  onBackToOverview: () => void;
  show3dPreview: boolean;
  onToggle3dPreview: () => void;
}

const ORDERED_STAGES: CallStage[] = [
  'stage1_initiation',
  'stage2_signaling_server',
  'stage3_pabx_routing',
  'stage4_ringing',
  'stage5_connected',
  'stage6_teardown',
];

export const DualEndpointMonitor: React.FC<DualEndpointMonitorProps> = ({
  sourceDeviceId,
  targetDeviceId,
  onChangeSource,
  onChangeTarget,
  activeCall,
  primaryServerFailed,
  upsOnBattery,
  cdrRecords,
  eventLogs,
  onStartCall,
  onAnswerCall,
  onStopCall,
  onToggleFailover,
  onToggleUps,
  onRunPreset,
  onBackToOverview,
  show3dPreview,
  onToggle3dPreview,
}) => {
  const [activeLogTab, setActiveLogTab] = useState<'cdr' | 'events'>('cdr');

  const epA = findEndpointByDeviceId(sourceDeviceId) ?? ENDPOINT_OPTIONS[0];
  const epB = findEndpointByDeviceId(targetDeviceId) ?? ENDPOINT_OPTIONS[4];

  const isSameEndpoint = epA.deviceId === epB.deviceId;
  const isCrossMedia = epA.media !== epB.media;
  const callTypeLabel =
    epA.media === 'Eksternal' || epB.media === 'Eksternal'
      ? isCrossMedia
        ? 'Eksternal · Lintas-Media'
        : 'Eksternal'
      : isCrossMedia
      ? 'Lintas-Media'
      : epA.media === 'Kabel'
      ? 'Kabel ke Kabel'
      : 'Nirkabel ke Nirkabel';

  const stage: CallStage = activeCall?.stage ?? 'idle';
  const stageIdx = ORDERED_STAGES.indexOf(stage);

  const getStatusA = () => {
    if (stage === 'idle') return 'Idle (Siaga)';
    if (stage === 'stage1_initiation') return 'Off-Hook / Dialing';
    if (stage === 'stage2_signaling_server' || stage === 'stage3_pabx_routing')
      return 'Mengirim Sinyal';
    if (stage === 'stage4_ringing') return 'Menunggu Jawaban';
    if (stage === 'stage5_connected') return 'Speaking (Terhubung)';
    return 'On-Hook (Selesai)';
  };

  const getStatusB = () => {
    if (stage === 'idle') return 'Idle (Siaga)';
    if (stage === 'stage1_initiation' || stage === 'stage2_signaling_server')
      return 'Idle (Menunggu Routing)';
    if (stage === 'stage3_pabx_routing') return 'Verifikasi Ekstensi';
    if (stage === 'stage4_ringing') return 'Ringing (Berdering)';
    if (stage === 'stage5_connected') return 'Connected (Berbicara)';
    return 'On-Hook (Terputus)';
  };

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <section
      aria-label="Menu Pemantauan 2 Titik PABX Aktif"
      className={`fixed right-0 bottom-0 left-0 z-20 flex flex-col border-t border-pink-200 bg-[#fff0f6] transition-all duration-200 ${
        show3dPreview ? 'top-[38vh]' : 'top-14'
      }`}
    >
      {/* Action & Scenario Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-pink-200 bg-[#fff5f9] px-6 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {stage === 'idle' ? (
            <button
              type="button"
              disabled={isSameEndpoint}
              onClick={onStartCall}
              className="flex items-center gap-2 rounded-lg bg-pink-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-pink-600 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              <span>Mulai Panggilan</span>
            </button>
          ) : (
            <>
              {stage === 'stage4_ringing' && (
                <button
                  type="button"
                  onClick={onAnswerCall}
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  <span>Jawab Panggilan</span>
                </button>
              )}
              <button
                type="button"
                onClick={onStopCall}
                className="flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer"
              >
                <PhoneOff className="h-3.5 w-3.5" />
                <span>Hentikan Panggilan</span>
              </button>
            </>
          )}

          <span className="mx-1 h-4 w-px bg-pink-200" />

          <div className="flex flex-wrap items-center gap-1.5">
            {SIMULATION_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onRunPreset(preset)}
                className="rounded-md border border-pink-200 bg-white px-2.5 py-1 text-xs text-[#5c1b41] hover:border-pink-400 hover:bg-pink-50 hover:text-pink-600 whitespace-nowrap cursor-pointer"
              >
                {preset.title}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggle3dPreview}
            className="flex items-center gap-1.5 rounded-md border border-pink-200 bg-white px-3 py-1.5 text-xs font-medium text-[#5c1b41] hover:bg-pink-50 cursor-pointer"
          >
            {show3dPreview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{show3dPreview ? 'Perluas Console' : 'Tampilkan 3D di Atas'}</span>
          </button>

          <button
            type="button"
            onClick={onBackToOverview}
            className="rounded-md border border-pink-300 bg-pink-50 px-3 py-1.5 text-xs font-semibold text-pink-700 hover:bg-pink-100 cursor-pointer"
          >
            Layar Penuh 3D
          </button>
        </div>
      </div>

      {/* Main Scrollable Content: 3 Columns + Live CDR Table */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
        {isSameEndpoint && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-xs text-amber-800">
            Titik Asal dan Titik Tujuan tidak boleh sama. Pilih ekstensi tujuan yang berbeda.
          </div>
        )}

        {/* 3-Panel Monitor Grid */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* PANEL KIRI: TITIK ASAL (A) */}
          <div className="flex flex-col justify-between rounded-xl border border-pink-200 bg-white p-4 shadow-sm lg:col-span-3">
            <div>
              <div className="flex items-center justify-between text-xs text-[#8c436b]">
                <span className="font-semibold text-pink-600">Panel Kiri · Titik Asal (A)</span>
                <span className="font-mono">{epA.extension}</span>
              </div>

              <label className="mt-2.5 block text-xs text-[#8c436b]">
                Pemilih Titik A
                <select
                  value={sourceDeviceId}
                  onChange={(e) => onChangeSource(e.target.value)}
                  disabled={stage !== 'idle'}
                  className="mt-1 w-full rounded-md border border-pink-200 bg-[#fff5f9] px-2.5 py-2 text-xs font-medium text-[#4a1235] disabled:opacity-60"
                >
                  {ENDPOINT_OPTIONS.map((opt) => (
                    <option key={opt.deviceId} value={opt.deviceId}>
                      {opt.extension} — {opt.roomName} ({opt.media})
                    </option>
                  ))}
                </select>
              </label>

              <div className="mt-3 space-y-2 border-t border-pink-100 pt-3 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-[#8c436b]">Ruangan / Zona</span>
                  <span className="text-right font-medium text-[#4a1235]">{epA.roomName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#8c436b]">Perangkat</span>
                  <span className="text-right font-medium text-[#4a1235]">{epA.deviceName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#8c436b]">Media Komunikasi</span>
                  <span
                    className={`font-mono font-semibold ${
                      epA.media === 'Kabel'
                        ? 'text-blue-600'
                        : epA.media === 'Nirkabel'
                        ? 'text-amber-600'
                        : 'text-pink-600'
                    }`}
                  >
                    {epA.media}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#8c436b]">Status</span>
                  <span className="font-mono font-semibold text-pink-600">{getStatusA()}</span>
                </div>
              </div>
            </div>

            <div className="mt-3 border-t border-pink-100 pt-2.5">
              <div className="text-[11px] font-semibold text-[#8c436b]">Rute Masuk ke Server</div>
              <div className="mt-1 space-y-1">
                {epA.routeSteps.map((step, idx) => (
                  <div key={step} className="flex items-center gap-1.5 text-[11px] text-[#5c1b41]">
                    <span className="font-mono text-pink-400">{idx + 1}.</span>
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* PANEL TENGAH: RUANG SERVER PABX HIBRIDA */}
          <div className="flex flex-col justify-between rounded-xl border border-pink-200 bg-white p-4 shadow-sm lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-pink-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4 text-emerald-600" />
                  <h3 className="font-display text-sm font-bold text-[#4a1235]">
                    Panel Tengah · Ruang Server PABX Hibrida
                  </h3>
                </div>
                <div className="flex items-center gap-3 font-mono text-xs">
                  <span className="text-[#6a264d]">
                    Durasi:{' '}
                    <strong className="text-[#4a1235]">
                      {formatDuration(activeCall?.durationSec ?? 0)}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Cross-Media & Transition Alert */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-pink-100 bg-[#fff5f9] px-3.5 py-2.5">
                <div>
                  <div className="text-[11px] text-[#8c436b]">
                    Call Control & Routing · Jenis Transisi Komunikasi
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-xs font-semibold text-[#4a1235]">
                    <span>{epA.media}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-pink-400" />
                    <span>Server PABX Hibrida</span>
                    <ArrowRight className="h-3.5 w-3.5 text-pink-400" />
                    <span>{epB.media}</span>
                  </div>
                </div>

                <div
                  className={`font-mono text-xs font-semibold ${
                    isCrossMedia || epA.isPriority || epB.isPriority
                      ? 'text-rose-600'
                      : epA.media === 'Kabel'
                      ? 'text-blue-600'
                      : 'text-amber-600'
                  }`}
                >
                  {isCrossMedia ? 'INDIKASI LINTAS-MEDIA · ' : ''}
                  {callTypeLabel}
                </div>
              </div>

              {/* Server Redundancy & UPS Cards */}
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-lg border border-pink-100 bg-[#fff5f9] p-2.5">
                  <div className="text-[11px] text-[#8c436b]">Server Utama</div>
                  <div
                    className={`mt-1 font-mono text-xs font-bold ${
                      primaryServerFailed ? 'text-rose-600' : 'text-emerald-700'
                    }`}
                  >
                    {primaryServerFailed ? 'FAULT (GANGGUAN)' : 'ACTIVE (PENGENDALI)'}
                  </div>
                </div>

                <div className="rounded-lg border border-pink-100 bg-[#fff5f9] p-2.5">
                  <div className="text-[11px] text-[#8c436b]">Server Cadangan</div>
                  <div
                    className={`mt-1 font-mono text-xs font-bold ${
                      primaryServerFailed ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {primaryServerFailed ? 'ACTIVE (TAKEOVER)' : 'STANDBY (SIAGA)'}
                  </div>
                </div>

                <div className="rounded-lg border border-pink-100 bg-[#fff5f9] p-2.5">
                  <div className="text-[11px] text-[#8c436b]">Catu Daya & UPS</div>
                  <div
                    className={`mt-1 font-mono text-xs font-bold ${
                      upsOnBattery ? 'text-amber-700' : 'text-emerald-700'
                    }`}
                  >
                    {upsOnBattery ? 'BATERAI BACKUP 94%' : 'PLN/GENSET NORMAL'}
                  </div>
                </div>
              </div>

              {/* 6-Stage Signal Flow Stepper */}
              <div className="mt-3 border-t border-pink-100 pt-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#4a1235]">
                    {STAGE_LABELS[stage].title}
                  </span>
                  <span className="flex items-center gap-1 font-mono text-[11px] text-[#8c436b]">
                    <Activity className="h-3.5 w-3.5 text-pink-500" />
                    {stage === 'idle' ? 'Jaringan Siaga' : 'Paket Media Aktif'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#8c436b]">{STAGE_LABELS[stage].detail}</p>

                <div className="mt-2.5 grid grid-cols-6 gap-1.5">
                  {ORDERED_STAGES.map((st, idx) => {
                    const isDone = stage !== 'idle' && idx < stageIdx;
                    const isCurrent = stage === st;
                    return (
                      <div
                        key={st}
                        className={`rounded border px-2 py-1.5 text-center font-mono text-[10px] font-semibold ${
                          isCurrent
                            ? isCrossMedia
                              ? 'border-rose-400 bg-rose-50 text-rose-700'
                              : 'border-pink-400 bg-pink-100 text-pink-700'
                            : isDone
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                            : 'border-pink-100 bg-[#fff5f9] text-[#a36386]'
                        }`}
                      >
                        Tahap {idx + 1}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Failover & UPS Interactive Controls */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-pink-100 pt-3">
              <button
                type="button"
                onClick={onToggleFailover}
                className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  primaryServerFailed
                    ? 'border-amber-400 bg-amber-50 text-amber-800'
                    : 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
                }`}
              >
                {primaryServerFailed ? (
                  <RefreshCw className="h-3.5 w-3.5" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5" />
                )}
                <span>
                  {primaryServerFailed
                    ? 'Pulihkan Server Utama ke ACTIVE'
                    : 'Picu Gangguan Server Utama (Uji Failover)'}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleUps}
                className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  upsOnBattery
                    ? 'border-amber-400 bg-amber-50 text-amber-800'
                    : 'border-pink-200 bg-[#fff5f9] text-[#5c1b41] hover:bg-pink-50'
                }`}
              >
                <Zap className="h-3.5 w-3.5" />
                <span>
                  {upsOnBattery ? 'Kembalikan Daya Utama PLN' : 'Simulasi Listrik Padam (UPS)'}
                </span>
              </button>
            </div>
          </div>

          {/* PANEL KANAN: TITIK TUJUAN (B) */}
          <div className="flex flex-col justify-between rounded-xl border border-pink-200 bg-white p-4 shadow-sm lg:col-span-3">
            <div>
              <div className="flex items-center justify-between text-xs text-[#8c436b]">
                <span className="font-semibold text-fuchsia-600">Panel Kanan · Titik Tujuan (B)</span>
                <span className="font-mono">{epB.extension}</span>
              </div>

              <label className="mt-2.5 block text-xs text-[#8c436b]">
                Pemilih Titik B
                <select
                  value={targetDeviceId}
                  onChange={(e) => onChangeTarget(e.target.value)}
                  disabled={stage !== 'idle'}
                  className="mt-1 w-full rounded-md border border-pink-200 bg-[#fff5f9] px-2.5 py-2 text-xs font-medium text-[#4a1235] disabled:opacity-60"
                >
                  {ENDPOINT_OPTIONS.map((opt) => (
                    <option key={opt.deviceId} value={opt.deviceId}>
                      {opt.extension} — {opt.roomName} ({opt.media})
                    </option>
                  ))}
                </select>
              </label>

              <div className="mt-3 space-y-2 border-t border-pink-100 pt-3 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-[#8c436b]">Ruangan / Zona</span>
                  <span className="text-right font-medium text-[#4a1235]">{epB.roomName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#8c436b]">Perangkat</span>
                  <span className="text-right font-medium text-[#4a1235]">{epB.deviceName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#8c436b]">Media Komunikasi</span>
                  <span
                    className={`font-mono font-semibold ${
                      epB.media === 'Kabel'
                        ? 'text-blue-600'
                        : epB.media === 'Nirkabel'
                        ? 'text-amber-600'
                        : 'text-pink-600'
                    }`}
                  >
                    {epB.media}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#8c436b]">Status</span>
                  <span
                    className={`font-mono font-semibold ${
                      stage === 'stage4_ringing'
                        ? 'text-amber-600'
                        : stage === 'stage5_connected'
                        ? 'text-emerald-700'
                        : 'text-[#6a264d]'
                    }`}
                  >
                    {getStatusB()}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-3 border-t border-pink-100 pt-2.5">
              <div className="text-[11px] font-semibold text-[#8c436b]">
                Rute Keluar dari Server
              </div>
              <div className="mt-1 space-y-1">
                {epB.routeSteps
                  .slice()
                  .reverse()
                  .map((step, idx) => (
                    <div
                      key={step}
                      className="flex items-center gap-1.5 text-[11px] text-[#5c1b41]"
                    >
                      <span className="font-mono text-pink-400">{idx + 1}.</span>
                      <span>{step}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>

        {/* Real-Time CDR & System Event Log Section */}
        <div className="rounded-xl border border-pink-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-pink-100 px-4 py-2.5">
            <div className="flex items-center gap-4 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveLogTab('cdr')}
                className={`border-b-2 pb-1 transition-colors cursor-pointer ${
                  activeLogTab === 'cdr'
                    ? 'border-pink-500 text-pink-600'
                    : 'border-transparent text-[#8c436b] hover:text-[#4a1235]'
                }`}
              >
                Catatan CDR (Call Detail Record) ({cdrRecords.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveLogTab('events')}
                className={`border-b-2 pb-1 transition-colors cursor-pointer ${
                  activeLogTab === 'events'
                    ? 'border-pink-500 text-pink-600'
                    : 'border-transparent text-[#8c436b] hover:text-[#4a1235]'
                }`}
              >
                Log Kejadian Sistem & Failover ({eventLogs.length})
              </button>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[#8c436b]">
              <Radio className="h-3.5 w-3.5 text-emerald-600" />
              <span>Pencatatan Otomatis Server PABX</span>
            </div>
          </div>

          {activeLogTab === 'cdr' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-pink-100 bg-[#fff5f9] text-[11px] text-[#8c436b]">
                  <tr>
                    <th className="px-4 py-2 font-medium">Waktu</th>
                    <th className="px-4 py-2 font-medium">Asal</th>
                    <th className="px-4 py-2 font-medium">Tujuan</th>
                    <th className="px-4 py-2 font-medium">Durasi</th>
                    <th className="px-4 py-2 font-medium">Transisi Media</th>
                    <th className="px-4 py-2 font-medium">Server Pengendali</th>
                    <th className="px-4 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-pink-100">
                  {cdrRecords.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-6 text-center text-[#8c436b]">
                        Belum ada catatan CDR baru. Jalankan simulasi panggilan untuk mencatat CDR otomatis.
                      </td>
                    </tr>
                  ) : (
                    cdrRecords.map((rec) => (
                      <tr key={rec.id} className="hover:bg-pink-50/50">
                        <td className="px-4 py-2 font-mono text-[#5c1b41]">{rec.timestamp}</td>
                        <td className="px-4 py-2">
                          <span className="font-mono font-semibold text-pink-600">
                            {rec.sourceExt}
                          </span>{' '}
                          <span className="text-[#8c436b]">· {rec.sourceRoom}</span>
                        </td>
                        <td className="px-4 py-2">
                          <span className="font-mono font-semibold text-fuchsia-700">
                            {rec.targetExt}
                          </span>{' '}
                          <span className="text-[#8c436b]">· {rec.targetRoom}</span>
                        </td>
                        <td className="px-4 py-2 font-mono text-[#4a1235]">
                          {formatDuration(rec.durationSec)}
                        </td>
                        <td
                          className={`px-4 py-2 font-medium ${
                            rec.callType === 'Lintas-Media' ? 'text-rose-600' : 'text-[#5c1b41]'
                          }`}
                        >
                          {rec.mediaTransition}
                        </td>
                        <td className="px-4 py-2 font-mono text-emerald-700">
                          {rec.serverUsed}
                        </td>
                        <td className="px-4 py-2 font-medium text-[#4a1235]">{rec.status}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="max-h-48 divide-y divide-pink-100 overflow-y-auto">
              {eventLogs.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-4 px-4 py-2 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[11px] text-[#8c436b]">{ev.timestamp}</span>
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        ev.category === 'FAILOVER'
                          ? 'text-rose-600'
                          : ev.category === 'POWER'
                          ? 'text-amber-700'
                          : ev.category === 'CDR'
                          ? 'text-emerald-700'
                          : 'text-pink-600'
                      }`}
                    >
                      {ev.category}
                    </span>
                    <span className="text-[#4a1235]">{ev.message}</span>
                  </div>
                  <span className="font-mono text-[11px] text-[#8c436b] shrink-0">
                    {ev.serverTag}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
