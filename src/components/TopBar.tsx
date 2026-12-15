import React from 'react';
import { PhoneCall } from 'lucide-react';
import { ViewMode } from '../types/pabx';

interface TopBarProps {
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  onOpenQuickCall: () => void;
  hasActiveCall: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  viewMode,
  onChangeViewMode,
  onOpenQuickCall,
  hasActiveCall,
}) => {
  return (
    <header className="relative z-30 flex h-14 w-full items-center justify-between gap-8 border-b border-pink-200 bg-[#fff5f9] px-6">
      <div className="flex items-center shrink-0">
        <span className="font-display text-sm font-bold tracking-tight text-[#4a1235] whitespace-nowrap shrink-0">
          <span className="text-pink-600">Nabila Resky Adelia</span>
          <span aria-hidden="true" className="mx-2 text-pink-300">·</span>
          <span>Simulasi 3D PABX Hibrida Bandara</span>
        </span>
      </div>

      <nav
        aria-label="Mode Navigasi Utama"
        className="flex items-center gap-6 text-sm font-medium"
      >
        <button
          type="button"
          onClick={() => onChangeViewMode('overview')}
          className={`relative py-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            viewMode === 'overview'
              ? 'text-pink-600 font-semibold'
              : 'text-[#8c436b] hover:text-[#4a1235]'
          }`}
        >
          Tampilan Menyeluruh
          {viewMode === 'overview' && (
            <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-pink-500" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onChangeViewMode('room')}
          className={`relative py-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            viewMode === 'room'
              ? 'text-pink-600 font-semibold'
              : 'text-[#8c436b] hover:text-[#4a1235]'
          }`}
        >
          Fokus Ruangan
          {viewMode === 'room' && (
            <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-pink-500" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onChangeViewMode('monitor')}
          className={`relative py-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            viewMode === 'monitor'
              ? 'text-pink-600 font-semibold'
              : 'text-[#8c436b] hover:text-[#4a1235]'
          }`}
        >
          Monitor 2 Titik PABX
          {viewMode === 'monitor' && (
            <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-pink-500" />
          )}
        </button>
      </nav>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onOpenQuickCall}
          className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            hasActiveCall
              ? 'bg-rose-600 text-white hover:bg-rose-500'
              : 'bg-pink-500 text-white hover:bg-pink-600'
          }`}
        >
          <PhoneCall className="h-3.5 w-3.5" />
          <span>{hasActiveCall ? 'Pantau Panggilan Aktif' : 'Simulasi Panggilan'}</span>
        </button>
      </div>
    </header>
  );
};
