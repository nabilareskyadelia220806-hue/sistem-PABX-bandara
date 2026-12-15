import React from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  RefreshCw,
  ShieldAlert,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { SIMULATION_PRESETS } from '../data/airportData';
import { CameraPreset, SimulationScenarioPreset } from '../types/pabx';

interface BottomDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSelectCameraPreset: (preset: CameraPreset) => void;
  showCables: boolean;
  onToggleShowCables: () => void;
  showLabels: boolean;
  onToggleShowLabels: () => void;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  primaryServerFailed: boolean;
  onToggleFailover: () => void;
  upsOnBattery: boolean;
  onToggleUps: () => void;
  onRunPreset: (preset: SimulationScenarioPreset) => void;
  hasActiveCall: boolean;
  onStopCall: () => void;
}

export const BottomDock: React.FC<BottomDockProps> = ({
  collapsed,
  onToggleCollapse,
  onSelectCameraPreset,
  showCables,
  onToggleShowCables,
  showLabels,
  onToggleShowLabels,
  audioEnabled,
  onToggleAudio,
  primaryServerFailed,
  onToggleFailover,
  upsOnBattery,
  onToggleUps,
  onRunPreset,
  hasActiveCall,
  onStopCall,
}) => {
  return (
    <div
      className="pointer-events-none fixed bottom-4 left-1/2 z-20 flex w-[min(980px,95vw)] -translate-x-1/2 flex-col items-center transition-transform duration-200"
      style={{
        transform: collapsed ? 'translate(-50%, calc(100% - 34px))' : 'translate(-50%, 0)',
      }}
    >
      {/* Collapse / Expand Handle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="pointer-events-auto mb-1 flex items-center gap-1.5 rounded-t-lg border border-b-0 border-pink-200 bg-[#fff5f9] px-3 py-1 text-xs font-medium text-[#7c2957] hover:text-pink-600 cursor-pointer"
      >
        {collapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        <span>{collapsed ? 'Tampilkan Kontrol' : 'Sembunyikan Kontrol'}</span>
      </button>

      {/* Main Unified Control Dock */}
      <div className="pointer-events-auto w-full rounded-xl border border-pink-200 bg-[#fff5f9]/95 p-3 shadow-2xl">
        {/* Top Row: Legend + Camera + Redundancy Triggers */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-pink-100 pb-2.5">
          {/* Connection Legend */}
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#6a264d]">
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="inline-block h-1 w-4 bg-blue-500" />
              Kabel / LAN
            </span>
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="inline-block h-0.5 w-4 border-b-2 border-dashed border-amber-500" />
              Nirkabel / RF
            </span>
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="inline-block h-1 w-4 bg-red-500" />
              Lintas-Media
            </span>
          </div>

          {/* Camera & Scene Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelectCameraPreset('isometric')}
              className="rounded-md border border-pink-200 bg-white px-2.5 py-1 text-xs font-medium text-[#5c1b41] hover:bg-pink-50 whitespace-nowrap cursor-pointer"
            >
              Isometrik
            </button>
            <button
              type="button"
              onClick={() => onSelectCameraPreset('top')}
              className="rounded-md border border-pink-200 bg-white px-2.5 py-1 text-xs font-medium text-[#5c1b41] hover:bg-pink-50 whitespace-nowrap cursor-pointer"
            >
              Tampak Atas
            </button>
            <button
              type="button"
              onClick={() => onSelectCameraPreset('side')}
              className="rounded-md border border-pink-200 bg-white px-2.5 py-1 text-xs font-medium text-[#5c1b41] hover:bg-pink-50 whitespace-nowrap cursor-pointer"
            >
              Tampak Samping
            </button>

            <span className="mx-1 h-4 w-px bg-pink-200" />

            <button
              type="button"
              onClick={onToggleShowCables}
              className={`flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
                showCables
                  ? 'border-pink-400 bg-pink-100 text-pink-700'
                  : 'border-pink-200 bg-white text-[#8c436b]'
              }`}
            >
              {showCables ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              <span>Jalur</span>
            </button>

            <button
              type="button"
              onClick={onToggleShowLabels}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
                showLabels
                  ? 'border-pink-400 bg-pink-100 text-pink-700'
                  : 'border-pink-200 bg-white text-[#8c436b]'
              }`}
            >
              Label
            </button>

            <button
              type="button"
              onClick={onToggleAudio}
              title="Aktifkan/Matikan Efek Suara Telecom"
              className={`flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
                audioEnabled
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-700'
                  : 'border-pink-200 bg-white text-[#8c436b]'
              }`}
            >
              {audioEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>Audio</span>
            </button>
          </div>
        </div>

        {/* Bottom Row: Quick Simulation Scenarios & Redundancy Actions */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-[#8c436b] whitespace-nowrap">
              Skenario Cepat:
            </span>
            {SIMULATION_PRESETS.slice(0, 4).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onRunPreset(preset)}
                className="rounded-md border border-pink-200 bg-white px-2.5 py-1 text-xs font-medium text-[#5c1b41] hover:border-pink-400 hover:bg-pink-50 hover:text-pink-600 whitespace-nowrap cursor-pointer"
              >
                {preset.title}
              </button>
            ))}
            {hasActiveCall && (
              <button
                type="button"
                onClick={onStopCall}
                className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-500 whitespace-nowrap cursor-pointer"
              >
                Akhiri Panggilan
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleFailover}
              className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer ${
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
                {primaryServerFailed ? 'Pulihkan Server Utama' : 'Uji Failover Server'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleUps}
              className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                upsOnBattery
                  ? 'border-amber-400 bg-amber-50 text-amber-800'
                  : 'border-pink-200 bg-white text-[#5c1b41] hover:bg-pink-50'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              <span>{upsOnBattery ? 'UPS: Mode Baterai' : 'Uji Daya UPS'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
