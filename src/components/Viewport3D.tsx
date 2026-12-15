import React, { useEffect, useRef, useState } from 'react';
import {
  AirportPabxScene,
  SceneSimulationState,
} from '../three/AirportPabxScene';
import { CameraPreset, ViewMode } from '../types/pabx';

interface ProjectedLabel {
  id: string;
  code: string;
  shortName: string;
  category: string;
  x: number;
  y: number;
  visible: boolean;
}

interface Viewport3DProps {
  simState: SceneSimulationState;
  cameraPresetRequest: { preset: CameraPreset; seq: number } | null;
  focusRoomRequest: { roomId: string; seq: number } | null;
  onSelectRoom: (roomId: string) => void;
  onSelectDevice: (deviceId: string, roomId: string) => void;
  showLabels: boolean;
  viewMode: ViewMode;
}

export const Viewport3D: React.FC<Viewport3DProps> = ({
  simState,
  cameraPresetRequest,
  focusRoomRequest,
  onSelectRoom,
  onSelectDevice,
  showLabels,
  viewMode,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<AirportPabxScene | null>(null);
  const labelLayerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const callbacksRef = useRef({ onSelectRoom, onSelectDevice });
  callbacksRef.current = { onSelectRoom, onSelectDevice };

  const showLabelsRef = useRef(showLabels);
  showLabelsRef.current = showLabels;

  const viewModeRef = useRef(viewMode);
  viewModeRef.current = viewMode;

  const labelElsRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [initialLabels] = useState<ProjectedLabel[]>([
    { id: 'zona-eksternal', code: 'EKSTERNAL', shortName: 'Zona Eksternal', category: 'external', x: 0, y: 0, visible: false },
    { id: 'ruang-server', code: 'SERVER', shortName: 'Ruang Server Utama', category: 'core', x: 0, y: 0, visible: false },
    { id: 'ruang-idf', code: 'IDF', shortName: 'Ruang Panel IDF', category: 'distribution', x: 0, y: 0, visible: false },
    { id: 'ruang-1-aocc', code: 'EXT 101', shortName: 'Ruang AOCC', category: 'wired', x: 0, y: 0, visible: false },
    { id: 'ruang-2-admin', code: 'EXT 102', shortName: 'Kantor Admin', category: 'wired', x: 0, y: 0, visible: false },
    { id: 'ruang-3-gate', code: 'EXT 103', shortName: 'Gate Terminal', category: 'wired', x: 0, y: 0, visible: false },
    { id: 'ruang-4-hotline', code: 'EXT 199', shortName: 'Pos Hotline', category: 'wired', x: 0, y: 0, visible: false },
    { id: 'zona-5-dect', code: 'EXT 201', shortName: 'Terminal & Apron (DECT)', category: 'wireless', x: 0, y: 0, visible: false },
    { id: 'zona-6-wifi', code: 'EXT 202', shortName: 'Gudang & Luar (Wi-Fi)', category: 'wireless', x: 0, y: 0, visible: false },
    { id: 'zona-7-radio', code: 'EXT 203', shortName: 'Airside (Radio RoIP)', category: 'wireless', x: 0, y: 0, visible: false },
    { id: 'zona-8-ground', code: 'EXT 204', shortName: 'Ground Handling', category: 'wireless', x: 0, y: 0, visible: false },
  ]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    try {
      const controller = new AirportPabxScene(container, {
        onSelectRoom: (roomId) => callbacksRef.current.onSelectRoom(roomId),
        onSelectDevice: (deviceId, roomId) =>
          callbacksRef.current.onSelectDevice(deviceId, roomId),
        onLabelsUpdate: (projected) => {
          const allowLabels =
            showLabelsRef.current && viewModeRef.current !== 'monitor';
          for (const item of projected) {
            const btn = labelElsRef.current.get(item.id);
            if (!btn) continue;
            if (!allowLabels || !item.visible) {
              btn.style.opacity = '0';
              btn.style.pointerEvents = 'none';
            } else {
              btn.style.opacity = '1';
              btn.style.pointerEvents = 'auto';
              btn.style.transform = `translate3d(${item.x.toFixed(1)}px, ${item.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
            }
          }
        },
      });
      sceneRef.current = controller;

      const canvas = container.querySelector('canvas');
      const handleLost = (e: Event) => {
        e.preventDefault();
        setWebglError('Konteks WebGL terhenti sementara.');
      };
      const handleRestored = () => setWebglError(null);
      canvas?.addEventListener('webglcontextlost', handleLost);
      canvas?.addEventListener('webglcontextrestored', handleRestored);

      return () => {
        canvas?.removeEventListener('webglcontextlost', handleLost);
        canvas?.removeEventListener('webglcontextrestored', handleRestored);
        controller.dispose();
        sceneRef.current = null;
      };
    } catch (err) {
      setWebglError(
        err instanceof Error ? err.message : 'Gagal menginisialisasi visualisasi 3D WebGL.'
      );
    }
  }, []);

  useEffect(() => {
    sceneRef.current?.updateSimulationState(simState);
  }, [simState]);

  useEffect(() => {
    if (cameraPresetRequest) {
      sceneRef.current?.setCameraPreset(cameraPresetRequest.preset);
    }
  }, [cameraPresetRequest]);

  useEffect(() => {
    if (focusRoomRequest) {
      sceneRef.current?.focusRoom(focusRoomRequest.roomId);
    }
  }, [focusRoomRequest]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#2b1528]">
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Projected 3D Room Markers */}
      <div
        ref={labelLayerRef}
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
      >
        {initialLabels.map((lbl) => {
          const isFocused = simState.focusedRoomId === lbl.id;
          const borderAccent =
            lbl.id === 'ruang-4-hotline'
              ? 'border-rose-400'
              : lbl.category === 'core'
              ? 'border-emerald-400'
              : lbl.category === 'wireless'
              ? 'border-amber-400'
              : lbl.category === 'external'
              ? 'border-pink-400'
              : 'border-pink-300';

          return (
            <button
              key={lbl.id}
              ref={(el) => {
                if (el) labelElsRef.current.set(lbl.id, el);
                else labelElsRef.current.delete(lbl.id);
              }}
              type="button"
              onClick={() => onSelectRoom(lbl.id)}
              style={{ opacity: 0 }}
              className={`absolute top-0 left-0 flex flex-col items-start rounded-md border px-2.5 py-1 text-left shadow-md transition-colors cursor-pointer ${borderAccent} ${
                isFocused
                  ? 'bg-[#fff0f6] text-[#4a1235] ring-2 ring-pink-500'
                  : 'bg-[#fff5f9]/95 text-[#4a1235] hover:bg-pink-50'
              }`}
            >
              <span className="font-mono text-[10px] font-semibold tracking-wider text-pink-600 whitespace-nowrap">
                {lbl.code}
              </span>
              <span className="text-xs font-semibold whitespace-nowrap">
                {lbl.shortName}
              </span>
            </button>
          );
        })}
      </div>

      {webglError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#fff0f6]/95 p-6">
          <div className="max-w-md rounded-xl border border-pink-200 bg-white p-6 text-center shadow-lg">
            <h2 className="font-display text-lg font-semibold text-[#4a1235]">
              Visualisasi 3D Tidak Tersedia
            </h2>
            <p className="mt-2 text-sm text-[#8c436b]">{webglError}</p>
          </div>
        </div>
      )}
    </div>
  );
};
