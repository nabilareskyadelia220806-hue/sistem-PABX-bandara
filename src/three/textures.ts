import * as THREE from 'three';

export function createRaisedFloorTexture(maxAniso = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#321a2d';
  ctx.fillRect(0, 0, 512, 512);

  const step = 64;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      const shade = (x / step + y / step) % 2 === 0 ? '#3c2036' : '#321a2d';
      ctx.fillStyle = shade;
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
      ctx.fillStyle = '#241020';
      ctx.fillRect(x + 6, y + 6, 4, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = maxAniso;
  return tex;
}

export function createTerrazzoTexture(baseHex = '#2a3444', maxAniso = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  for (let i = 0; i < 420; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 512;
    const r = (i % 3) + 1;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.18)';
    ctx.fillRect(x, y, r, r);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAniso;
  return tex;
}

export function createApronTarmacTexture(maxAniso = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2d1729';
  ctx.fillRect(0, 0, 1024, 1024);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 1024; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }

  for (let i = 0; i < 2400; i++) {
    const x = (i * 197) % 1024;
    const y = (i * 313) % 1024;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.14)';
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 740);
  ctx.lineTo(1024, 740);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(234, 179, 8, 0.75)';
  ctx.setLineDash([28, 18]);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 820);
  ctx.lineTo(1024, 820);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(234, 179, 8, 0.85)';
  ctx.font = 'bold 34px monospace';
  ctx.fillText('APRON STAND A1', 140, 895);
  ctx.fillText('AIRSIDE LANE', 640, 895);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createScreenTexture(
  title: string,
  lines: string[],
  accent = '#38bdf8',
  maxAniso = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#09111f';
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = '#111d32';
  ctx.fillRect(0, 0, 512, 46);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 44, 512, 3);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(title, 18, 30);

  ctx.font = '16px monospace';
  lines.forEach((line, idx) => {
    ctx.fillStyle = idx === 0 ? accent : '#cbd5e1';
    ctx.fillText(line, 18, 86 + idx * 34);
  });

  for (let i = 0; i < 16; i++) {
    const h = 16 + ((i * 19) % 44);
    ctx.fillStyle = i % 3 === 0 ? accent : '#1e3a5f';
    ctx.fillRect(20 + i * 28, 290 - h, 18, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createPatchPanelTexture(maxAniso = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 512, 128);

  // Rack ear mounting holes
  ctx.fillStyle = '#64748b';
  ctx.fillRect(2, 10, 14, 108);
  ctx.fillRect(496, 10, 14, 108);

  // 24 RJ45 ports + 4 SFP+ cages on right
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 10; col++) {
      const x = 24 + col * 37;
      const y = 26 + row * 48;
      ctx.fillStyle = '#030712';
      ctx.fillRect(x, y, 27, 24);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, 27, 24);
      // Gold contact pins inside socket
      ctx.fillStyle = '#eab308';
      ctx.fillRect(x + 6, y + 18, 15, 3);
      // Link/Act LED
      ctx.fillStyle = (col + row) % 3 === 0 ? '#22c55e' : '#38bdf8';
      ctx.fillRect(x + 2, y - 7, 9, 4);
    }
  }

  // SFP+ Fiber Uplinks
  for (let i = 0; i < 4; i++) {
    const x = 404 + (i % 2) * 40;
    const y = 24 + Math.floor(i / 2) * 46;
    ctx.fillStyle = '#334155';
    ctx.fillRect(x, y, 32, 26);
    ctx.fillStyle = '#020617';
    ctx.fillRect(x + 4, y + 5, 24, 16);
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(x + 8, y + 2, 6, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createServerBladeTexture(isPrimary: boolean, maxAniso = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#18202c';
  ctx.fillRect(0, 0, 512, 160);

  // Brushed metallic rack ears
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 0, 18, 160);
  ctx.fillRect(494, 0, 18, 160);

  // 8 Hot-Swap Drive Bays (2.5" SAS/NVMe)
  for (let i = 0; i < 8; i++) {
    const x = 28 + i * 44;
    ctx.fillStyle = '#0b0f17';
    ctx.fillRect(x, 22, 38, 114);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, 22, 38, 114);

    // Drive latch release tab
    ctx.fillStyle = isPrimary ? '#0ea5e9' : '#f59e0b';
    ctx.fillRect(x + 6, 116, 26, 10);

    // Perforated vent holes on caddy
    ctx.fillStyle = '#334155';
    for (let vy = 32; vy < 104; vy += 10) {
      ctx.fillRect(x + 7, vy, 24, 4);
    }

    // Drive activity LED
    ctx.fillStyle = i % 2 === 0 ? '#10b981' : '#38bdf8';
    ctx.fillRect(x + 6, 26, 8, 4);
  }

  // Right status & OLED mini display panel
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(388, 22, 98, 114);
  ctx.strokeStyle = '#334155';
  ctx.strokeRect(388, 22, 98, 114);

  ctx.fillStyle = isPrimary ? '#10b981' : '#f59e0b';
  ctx.fillRect(398, 34, 78, 22);
  ctx.fillStyle = '#020617';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(isPrimary ? 'PABX-PRI' : 'PABX-SEC', 403, 50);

  // Power & NIC LEDs
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(398, 72, 12, 8);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(418, 72, 12, 8);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '11px monospace';
  ctx.fillText('2U HYBRID', 398, 108);
  ctx.fillText('HA SYNC', 398, 126);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createMdfKroneTexture(maxAniso = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 512, 192);

  // Horizontal Krone LSA-PLUS white/grey punchdown blocks
  for (let row = 0; row < 4; row++) {
    const y = 14 + row * 44;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(14, y, 484, 34);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, y, 484, 34);

    // 20 IDC contact slots with colored jumper pairs
    for (let p = 0; p < 20; p++) {
      const px = 22 + p * 23.5;
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(px, y + 6, 14, 22);
      ctx.fillStyle = p % 3 === 0 ? '#2563eb' : p % 2 === 0 ? '#f97316' : '#16a34a';
      ctx.fillRect(px + 3, y + 2, 4, 30);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px + 8, y + 2, 3, 30);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createUpsFrontTexture(maxAniso = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 256, 512);

  // Brushed aluminum upper bezel
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(16, 18, 224, 170);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 18, 224, 170);

  // Backlit blue/green UPS Telemetry LCD
  ctx.fillStyle = '#062033';
  ctx.fillRect(36, 44, 184, 92);
  ctx.strokeStyle = '#38bdf8';
  ctx.strokeRect(36, 44, 184, 92);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('ONLINE UPS 10kVA', 46, 68);
  ctx.fillStyle = '#4ade80';
  ctx.font = '14px monospace';
  ctx.fillText('IN: 220V  OUT: 220V', 46, 94);
  ctx.fillText('LOAD: 38% BATT:100%', 46, 118);

  // Ventilation louvers on lower battery module
  for (let y = 214; y < 480; y += 16) {
    ctx.fillStyle = '#05080f';
    ctx.fillRect(22, y, 212, 8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createPhoneFaceplateTexture(
  variant: 'operator' | 'ip' | 'analog' | 'hotline',
  maxAniso = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const bg =
    variant === 'hotline'
      ? '#991b1b'
      : variant === 'analog'
      ? '#e2e8f0'
      : '#111827';
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // Speaker grille holes
  ctx.fillStyle = variant === 'analog' ? '#64748b' : '#030712';
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 10; c++) {
      ctx.fillRect(24 + c * 18, 22 + r * 12, 10, 6);
    }
  }

  if (variant === 'hotline') {
    // Emergency ringdown plate without standard dial pad
    ctx.fillStyle = '#fef2f2';
    ctx.fillRect(28, 86, 200, 128);
    ctx.fillStyle = '#b91c1c';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('HOTLINE DARURAT', 36, 130);
    ctx.font = 'bold 28px monospace';
    ctx.fillText('EXT. 199', 62, 174);
  } else {
    // 3x4 DTMF Keypad
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
    for (let i = 0; i < 12; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const kx = 36 + col * 64;
      const ky = 82 + row * 40;
      ctx.fillStyle = variant === 'analog' ? '#cbd5e1' : '#334155';
      ctx.fillRect(kx, ky, 52, 30);
      ctx.strokeStyle = variant === 'analog' ? '#94a3b8' : '#475569';
      ctx.strokeRect(kx, ky, 52, 30);
      ctx.fillStyle = variant === 'analog' ? '#0f172a' : '#f8fafc';
      ctx.font = 'bold 17px monospace';
      ctx.fillText(keys[i], kx + 20, ky + 21);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createRoipFaceplateTexture(maxAniso = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 256);

  // Speaker grille left
  ctx.fillStyle = '#020617';
  for (let y = 30; y < 220; y += 14) {
    ctx.fillRect(20, y, 160, 7);
  }

  // Frequency OLED display center
  ctx.fillStyle = '#0c2340';
  ctx.fillRect(200, 36, 200, 90);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.strokeRect(200, 36, 200, 90);
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('121.500 MHz', 214, 80);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '14px monospace';
  ctx.fillText('RoIP SIP BRIDGE: OK', 214, 110);

  // Status buttons bottom right
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i === 0 ? '#ef4444' : '#334155';
    ctx.fillRect(200 + i * 52, 152, 42, 30);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createRunwayTexture(maxAniso = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Deep plum-charcoal asphalt matching sakura campus palette
  ctx.fillStyle = '#1c131d';
  ctx.fillRect(0, 0, 2048, 512);

  // Fine asphalt grain
  for (let i = 0; i < 4500; i++) {
    const x = (i * 193) % 2048;
    const y = (i * 97) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle tire rubber touchdown marks near both ends
  const drawSkidZone = (startX: number, dir: number) => {
    for (let i = 0; i < 18; i++) {
      const yOff = 180 + ((i * 19) % 152);
      const len = 120 + (i % 5) * 35;
      ctx.fillStyle = 'rgba(8, 5, 10, 0.35)';
      ctx.fillRect(dir > 0 ? startX + (i % 4) * 28 : startX - len - (i % 4) * 28, yOff, len, 6);
    }
  };
  drawSkidZone(230, 1);
  drawSkidZone(1818, -1);

  // Runway solid side edge stripes
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(24, 22, 2000, 12);
  ctx.fillRect(24, 478, 2000, 12);

  // Threshold piano-key bars (West & East ends)
  for (let i = 0; i < 8; i++) {
    const y = 56 + i * 52;
    ctx.fillRect(48, y, 92, 28);
    ctx.fillRect(1908, y, 92, 28);
  }

  // Runway designators "09" (West) and "27" (East)
  ctx.save();
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 88px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.save();
  ctx.translate(225, 256);
  ctx.rotate(Math.PI / 2);
  ctx.fillText('09', 0, 0);
  ctx.restore();

  ctx.save();
  ctx.translate(1823, 256);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('27', 0, 0);
  ctx.restore();
  ctx.restore();

  // Aiming point markers & touchdown zone bars
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(420, 132, 110, 32);
  ctx.fillRect(420, 348, 110, 32);
  ctx.fillRect(1518, 132, 110, 32);
  ctx.fillRect(1518, 348, 110, 32);

  for (const tx of [330, 590, 690, 1320, 1420, 1680]) {
    ctx.fillRect(tx, 165, 58, 14);
    ctx.fillRect(tx, 186, 58, 14);
    ctx.fillRect(tx, 312, 58, 14);
    ctx.fillRect(tx, 333, 58, 14);
  }

  // Centerline dashed stripes
  for (let x = 310; x < 1710; x += 116) {
    ctx.fillRect(x, 248, 72, 16);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createTaxiwayTexture(maxAniso = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#241724';
  ctx.fillRect(0, 0, 256, 512);

  // Subtle asphalt speckling
  for (let i = 0; i < 600; i++) {
    const x = (i * 53) % 256;
    const y = (i * 101) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.2)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Yellow taxiway edge lines
  ctx.fillStyle = '#facc15';
  ctx.fillRect(14, 0, 6, 512);
  ctx.fillRect(236, 0, 6, 512);

  // Black casing + bright yellow centerline
  ctx.fillStyle = '#0f0a10';
  ctx.fillRect(118, 0, 20, 512);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(123, 0, 10, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

