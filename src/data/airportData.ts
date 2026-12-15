import {
  EndpointOption,
  RoomZoneInfo,
  SimulationScenarioPreset,
} from '../types/pabx';

export const ROOM_ZONES: RoomZoneInfo[] = [
  {
    id: 'zona-eksternal',
    code: 'ZONA EKSTERNAL',
    name: 'Zona Eksternal (Sumber Eksternal & Jaringan Publik)',
    shortName: 'Zona Eksternal',
    category: 'external',
    mediaLabel: 'PSTN / ISDN / SIP Trunk / FXO-FXS',
    extension: '000',
    primaryEndpointDeviceId: 'dev-pstn',
    description:
      'Infrastruktur telekomunikasi publik di luar gedung bandara yang menjembatani panggilan masuk dan keluar antara jaringan luar dengan Unit Pusat PABX Hibrida.',
    signalFlowSummary:
      'PSTN / ISDN / Provider VoIP -> Gateway Lokal (FXO/FXS) & SIP Trunk -> MDF / Switch Utama -> Server PABX Hibrida.',
    boundsCenter: { x: -25, y: 1.5, z: -2 },
    cameraPosition: { x: -34, y: 12, z: 12 },
    cameraTarget: { x: -24, y: 2, z: -2 },
    labelPosition: { x: -25, y: 6.2, z: -2 },
    accentHex: '#38BDF8',
    devices: [
      {
        id: 'dev-pstn',
        roomId: 'zona-eksternal',
        name: 'Jaringan Telekomunikasi Publik (PSTN / ISDN)',
        shortLabel: 'PSTN / ISDN Publik',
        extension: '000',
        media: 'Eksternal',
        role: 'Sumber Trafik Publik Eksternal',
        functionDesc:
          'Menghubungkan sistem telepon bandara dengan jaringan telepon tetap (PSTN) dan layanan digital ISDN dari operator telekomunikasi publik.',
        howItWorks:
          'Sinyal analog atau kanal E1/T1 dari menara dan kotak terminasi luar masuk menuju Gateway FXO/FXS sebelum diteruskan ke Server PABX.',
        connections: ['Gateway Lokal (FXO/FXS)', 'MDF Ruang Server Utama'],
        signalPath: 'Jaringan Publik -> Gateway FXO/FXS -> MDF -> Server PABX Hibrida',
        isEndpoint: true,
        defaultStatus: 'Normal',
      },
      {
        id: 'dev-sip-trunk',
        roomId: 'zona-eksternal',
        name: 'SIP Trunk / E1 / T1 & Provider VoIP',
        shortLabel: 'SIP Trunk / VoIP',
        role: 'Koneksi Trunk IP & Kanal Digital',
        functionDesc:
          'Menyediakan kanal panggilan suara berbasis IP (SIP/IP) dan trunk digital E1/T1 berkapasitas tinggi untuk lalu lintas maskapai dan otoritas luar.',
        howItWorks:
          'Paket RTP dan pensinyalan SIP melewati fiber optik provider VoIP langsung menuju antarmuka WAN/Switch Utama di Ruang Server.',
        connections: ['Switch Utama LAN', 'Server PABX Hibrida'],
        signalPath: 'ISP / Provider VoIP -> SIP Trunk -> Switch Utama -> Server PABX',
        defaultStatus: 'Normal',
      },
      {
        id: 'dev-gateway-fxo',
        roomId: 'zona-eksternal',
        name: 'Gateway Lokal (FXO / FXS)',
        shortLabel: 'Gateway FXO/FXS',
        role: 'Konverter Sinyal Analog & Trunk',
        functionDesc:
          'Menerjemahkan sinyal analog PSTN (port FXO) dan antarmuka analog lokal (FXS) menjadi paket VoIP/SIP untuk diproses Server PABX Hibrida.',
        howItWorks:
          'Melakukan konversi ADC/DAC serta deteksi ring voltage dan dial tone antara jalur tembaga eksternal dengan jaringan IP internal.',
        connections: ['Jaringan PSTN/ISDN', 'MDF', 'Switch Utama LAN'],
        signalPath: 'PSTN -> Gateway FXO/FXS -> Jaringan IP / MDF -> Server PABX',
        defaultStatus: 'Normal',
      },
    ],
  },
  {
    id: 'ruang-server',
    code: 'SERVER UTAMA',
    name: 'Ruang Server Utama (Data Center Bandara)',
    shortName: 'Ruang Server Utama',
    category: 'core',
    mediaLabel: 'Inti Call Control · Redundansi · MDF · UPS',
    description:
      'Pusat kendali seluruh sistem telekomunikasi bandara. Setiap panggilan antar-ruangan maupun lintas-media wajib masuk ke Unit Pusat / Server PABX Hibrida di ruangan ini.',
    signalFlowSummary:
      'Seluruh sinyal masuk (Kabel MDF/IDF, IP LAN, Nirkabel RF, & Trunk Eksternal) diproses Call Control Server ACTIVE sebelum dirutekan ke tujuan.',
    boundsCenter: { x: -9, y: 1.8, z: -9 },
    cameraPosition: { x: -3, y: 12.5, z: 5 },
    cameraTarget: { x: -9, y: 1.8, z: -9 },
    labelPosition: { x: -9, y: 5.6, z: -9 },
    accentHex: '#10B981',
    devices: [
      {
        id: 'dev-pabx-active',
        roomId: 'ruang-server',
        name: 'Server Utama PABX Hibrida (Unit Pusat)',
        shortLabel: 'Server Utama (ACTIVE)',
        role: 'Pengendali Call Control & Routing Utama',
        functionDesc:
          'Memproses registrasi ekstensi, otorisasi hak akses, prioritas darurat, translasi protokol lintas-media, serta routing panggilan seluruh bandara.',
        howItWorks:
          'Menerima permintaan setup panggilan (SIP/TDM), mengecek status ekstensi dan kelas prioritas, lalu menyambungkan kanal media asal ke tujuan.',
        connections: ['Server Cadangan', 'Switch Utama LAN', 'MDF', 'Modul Manajemen & CDR'],
        signalPath: 'Switch LAN / MDF -> Call Control Server Utama -> Rute Tujuan',
        defaultStatus: 'ACTIVE',
      },
      {
        id: 'dev-pabx-standby',
        roomId: 'ruang-server',
        name: 'Server Cadangan PABX Hibrida',
        shortLabel: 'Server Cadangan (STANDBY)',
        role: 'Redundansi & Failover Otomatis',
        functionDesc:
          'Berada dalam kondisi Hot-Standby yang terus menyinkronkan konfigurasi ekstensi, tabel routing, dan sesi aktif dari Server Utama.',
        howItWorks:
          'Melalui detak heartbeat real-time, apabila Server Utama mengalami gangguan atau putus daya, Server Cadangan mengambil alih peran ACTIVE secara otomatis.',
        connections: ['Server Utama PABX', 'Switch Utama LAN', 'UPS'],
        signalPath: 'Sinkronisasi Heartbeat <-> Server Utama -> Ambil Alih Jalur Saat Failover',
        defaultStatus: 'STANDBY',
      },
      {
        id: 'dev-manajemen',
        roomId: 'ruang-server',
        name: 'Modul Manajemen Sistem PABX',
        shortLabel: 'Manajemen Sistem',
        role: 'Pengaturan Ekstensi, Routing, & Kebijakan Akses',
        functionDesc:
          'Terminal administrasi untuk mengelola dial plan (Ext. 101–204), kelas layanan (CoS), prioritas hotline 199, dan aturan routing trunk.',
        howItWorks:
          'Mengirimkan kebijakan tabel routing dan profil ekstensi ke Server Utama dan Server Cadangan secara sinkron.',
        connections: ['Server Utama PABX', 'Server Cadangan PABX'],
        signalPath: 'Konsol Manajemen -> Database Konfigurasi PABX Hibrida',
        defaultStatus: 'Normal',
      },
      {
        id: 'dev-cdr',
        roomId: 'ruang-server',
        name: 'Modul Pencatatan Panggilan (CDR)',
        shortLabel: 'Modul CDR',
        role: 'Call Detail Record Logger',
        functionDesc:
          'Mencatat seluruh riwayat komunikasi secara otomatis meliputi waktu, ekstensi asal, tujuan, durasi, jenis transisi media, dan status server.',
        howItWorks:
          'Setiap kali panggilan berakhir atau mengalami perpindahan failover, Call Control mengirim tiket log terstruktur ke basis data CDR.',
        connections: ['Server Utama PABX', 'Server Cadangan PABX'],
        signalPath: 'Call Control Event -> Parser CDR -> Tabel Log Riwayat Panggilan',
        defaultStatus: 'Normal',
      },
      {
        id: 'dev-ups',
        roomId: 'ruang-server',
        name: 'Unit Catu Daya & UPS Redundan',
        shortLabel: 'Catu Daya & UPS',
        role: 'Penjaga Kontinuitas Daya Listrik',
        functionDesc:
          'Menyuplai daya AC/DC terstabilisasi ke rak server PABX, switch inti, dan gateway agar sistem telekomunikasi tetap aktif saat listrik utama padam.',
        howItWorks:
          'Menggunakan konfigurasi online double-conversion dengan bank baterai cadangan yang langsung menopang beban tanpa jeda milidetik.',
        connections: ['Server Utama', 'Server Cadangan', 'Switch Utama LAN'],
        signalPath: 'PLN / Genset Bandara -> Rectifier & Baterai UPS -> Rak Server PABX',
        defaultStatus: 'Normal',
      },
      {
        id: 'dev-switch-utama',
        roomId: 'ruang-server',
        name: 'Switch Utama & Jaringan LAN Inti',
        shortLabel: 'Switch Utama LAN',
        role: 'Backbone Switching IP & VLAN Suara',
        functionDesc:
          'Menghubungkan Server PABX dengan Telepon IP, Base Station IP-DECT, Access Point Wi-Fi, Gateway RoIP, SIP Trunk, dan panel IDF.',
        howItWorks:
          'Memisahkan trafik suara (Voice VLAN dengan QoS tinggi) dari data biasa guna menjamin latensi rendah tanpa jitter.',
        connections: ['Server PABX', 'MDF', 'Panel IDF', 'Base Station DECT', 'AP Wi-Fi', 'Gateway RoIP'],
        signalPath: 'Perangkat IP / Nirkabel / IDF -> Switch Utama -> Server PABX',
        defaultStatus: 'Normal',
      },
      {
        id: 'dev-mdf',
        roomId: 'ruang-server',
        name: 'MDF (Main Distribution Frame)',
        shortLabel: 'Panel MDF',
        role: 'Titik Terminasi Kabel Inti & Trunk',
        functionDesc:
          'Rangka distribusi utama yang mempertemukan kabel ekstensi PABX, jalur trunk analog/E1 eksternal, dan kabel backbone menuju IDF.',
        howItWorks:
          'Menggunakan blok terminasi Krone dan jumper kabel untuk menghubungkan port fisik kartu analog/digital PABX ke jaringan kabel gedung.',
        connections: ['Server PABX Hibrida', 'Gateway FXO/FXS', 'Ruang Panel IDF'],
        signalPath: 'Port PABX -> Blok MDF -> Kabel Backbone -> Panel IDF',
        defaultStatus: 'Normal',
      },
    ],
  },
  {
    id: 'ruang-idf',
    code: 'PANEL IDF',
    name: 'Ruang Panel Distribusi Area (IDF)',
    shortName: 'Ruang Panel IDF',
    category: 'distribution',
    mediaLabel: 'Intermediate Distribution Frame · Backbone & Horizontal',
    description:
      'Titik distribusi per lantai/area yang menerima kabel backbone dari MDF/Switch Utama dan mendistribusikannya melalui kabel horizontal menuju roset di 4 ruangan kabel.',
    signalFlowSummary:
      'MDF / Switch Utama (Backbone) -> Patch Panel IDF -> Kabel Horizontal -> Roset / Wall Outlet -> Telepon Kabel.',
    boundsCenter: { x: 4, y: 1.5, z: -9 },
    cameraPosition: { x: 8, y: 9.5, z: 1.5 },
    cameraTarget: { x: 4, y: 1.6, z: -9 },
    labelPosition: { x: 4, y: 4.8, z: -9 },
    accentHex: '#3B82F6',
    devices: [
      {
        id: 'dev-idf-rack',
        roomId: 'ruang-idf',
        name: 'Rak Panel IDF & Patch Panel',
        shortLabel: 'Patch Panel IDF',
        role: 'Distribusi Kabel Horizontal Area Terminal',
        functionDesc:
          'Mengorganisasi terminasi kabel UTP Cat6 dan pasangan tembaga dari 4 ruangan kabel menuju jalur backbone yang terhubung ke Ruang Server Utama.',
        howItWorks:
          'Kabel horizontal dari roset ruang AOCC, Admin, Gate Terminal, dan Hotline 199 diterminasi pada patch panel untuk diteruskan ke switch/MDF.',
        connections: ['MDF & Switch Utama', 'Ruang AOCC (101)', 'Ruang Admin (102)', 'Gate Terminal (103)', 'Pos Hotline (199)'],
        signalPath: 'Telepon Kabel -> Roset -> Kabel Horizontal -> Patch Panel IDF -> Backbone -> Server',
        defaultStatus: 'Normal',
      },
      {
        id: 'dev-idf-backbone',
        roomId: 'ruang-idf',
        name: 'Terminasi Backbone Serat Optik & Multi-Pair',
        shortLabel: 'Kabel Backbone IDF',
        role: 'Penghubung Berkapasitas Tinggi ke Ruang Server',
        functionDesc:
          'Menyatukan seluruh kanal suara analog dan IP dari area distribusi ke Ruang Server Utama melalui lintasan kabel terlindungi.',
        howItWorks:
          'Serat optik membawa trafik VLAN suara dari switch distribusi sementara kabel multi-pair menyalurkan sinyal analog langsung ke MDF.',
        connections: ['MDF Ruang Server', 'Switch Utama LAN', 'Patch Panel IDF'],
        signalPath: 'Patch Panel IDF <-> Kabel Backbone <-> MDF / Switch Utama',
        defaultStatus: 'Normal',
      },
    ],
  },
  {
    id: 'ruang-1-aocc',
    code: 'RUANG 1 · EXT 101',
    name: 'Ruang Kontrol AOCC (Operator Room)',
    shortName: 'Ruang AOCC (101)',
    category: 'wired',
    mediaLabel: 'Jalur Kabel · Telepon Meja Operator',
    extension: '101',
    primaryEndpointDeviceId: 'dev-tel-101',
    description:
      'Airport Operations Control Center (AOCC) sebagai pusat koordinasi operasional harian bandara untuk menerima dan menginisiasi panggilan lintas unit.',
    signalFlowSummary:
      'Telepon Operator (101) -> Roset Meja -> Kabel Horizontal -> IDF -> MDF / Switch Utama -> Server PABX.',
    boundsCenter: { x: -10, y: 1.5, z: 3 },
    cameraPosition: { x: -10, y: 8.5, z: 12 },
    cameraTarget: { x: -10, y: 1.3, z: 3 },
    labelPosition: { x: -10, y: 4.5, z: 3 },
    accentHex: '#2563EB',
    devices: [
      {
        id: 'dev-tel-101',
        roomId: 'ruang-1-aocc',
        name: 'Telepon Meja Operator AOCC',
        shortLabel: 'Telepon Operator (101)',
        extension: '101',
        media: 'Kabel',
        role: 'Konsol Operator Pusat Koordinasi Bandara',
        functionDesc:
          'Melakukan pemantauan antrean panggilan operasional, koordinasi lintas unit darat-udara, serta komunikasi lintas-media dengan petugas lapangan.',
        howItWorks:
          'Terhubung via kabel patch ke roset dinding, lalu melewati kabel horizontal ke IDF, Switch/MDF, dan Server PABX Hibrida.',
        connections: ['Roset AOCC', 'Panel IDF', 'Server PABX Hibrida'],
        signalPath: 'Ext. 101 -> Roset -> Kabel Horizontal -> IDF -> MDF/Switch -> Server PABX',
        isEndpoint: true,
        defaultStatus: 'Idle',
      },
    ],
  },
  {
    id: 'ruang-2-admin',
    code: 'RUANG 2 · EXT 102',
    name: 'Ruang Kantor Administrasi & Operasional',
    shortName: 'Kantor Admin (102)',
    category: 'wired',
    mediaLabel: 'Jalur Kabel · Telepon IP Standar',
    extension: '102',
    primaryEndpointDeviceId: 'dev-tel-102',
    description:
      'Area kerja staf manajemen, jadwal penerbangan, dan administrasi operasional bandara menggunakan pesawat Telepon IP terintegrasi jaringan LAN.',
    signalFlowSummary:
      'Telepon IP (102) -> Jack LAN UTP -> Kabel Horizontal -> IDF -> Switch Utama LAN -> Server PABX.',
    boundsCenter: { x: 0, y: 1.5, z: 3 },
    cameraPosition: { x: 0, y: 8.5, z: 12 },
    cameraTarget: { x: 0, y: 1.3, z: 3 },
    labelPosition: { x: 0, y: 4.5, z: 3 },
    accentHex: '#2563EB',
    devices: [
      {
        id: 'dev-tel-102',
        roomId: 'ruang-2-admin',
        name: 'Telepon IP Standar Administrasi',
        shortLabel: 'Telepon IP (102)',
        extension: '102',
        media: 'Kabel',
        role: 'Komunikasi Administrasi & Koordinasi Internal',
        functionDesc:
          'Mendukung panggilan suara VoIP jernih antar-kantor maupun panggilan lintas-media menuju unit lapangan dan maskapai.',
        howItWorks:
          'Menggunakan protokol SIP over IP melalui kabel UTP Cat6 ke Patch Panel IDF dan Switch Utama LAN menuju Server PABX Hibrida.',
        connections: ['Wall Jack LAN', 'Panel IDF', 'Switch Utama LAN', 'Server PABX'],
        signalPath: 'Ext. 102 -> Kabel Horizontal LAN -> IDF -> Switch Utama -> Server PABX',
        isEndpoint: true,
        defaultStatus: 'Idle',
      },
    ],
  },
  {
    id: 'ruang-3-gate',
    code: 'RUANG 3 · EXT 103',
    name: 'Area Publik & Gate Terminal',
    shortName: 'Gate Terminal (103)',
    category: 'wired',
    mediaLabel: 'Jalur Kabel · Telepon Analog / Wall-Mount',
    extension: '103',
    primaryEndpointDeviceId: 'dev-tel-103',
    description:
      'Titik layanan petugas boarding gate dan area publik terminal yang memakai pesawat telepon analog dinding yang tangguh dan terhubung ke IDF/MDF.',
    signalFlowSummary:
      'Telepon Analog (103) -> Roset Dinding -> Kabel Horizontal Tembaga -> IDF -> MDF -> Server PABX.',
    boundsCenter: { x: 10, y: 1.5, z: 3 },
    cameraPosition: { x: 10, y: 8.5, z: 12 },
    cameraTarget: { x: 10, y: 1.3, z: 3 },
    labelPosition: { x: 10, y: 4.5, z: 3 },
    accentHex: '#2563EB',
    devices: [
      {
        id: 'dev-tel-103',
        roomId: 'ruang-3-gate',
        name: 'Telepon Analog / Wall-Mount Gate',
        shortLabel: 'Telepon Analog (103)',
        extension: '103',
        media: 'Kabel',
        role: 'Titik Layanan & Komunikasi Gate Terminal',
        functionDesc:
          'Menyediakan saluran suara analog andal bagi petugas gate untuk menghubungi AOCC, admin, atau unit darat melalui sistem PABX Hibrida.',
        howItWorks:
          'Sinyal suara analog dikirim lewat pasangan tembaga ke roset, diteruskan melalui IDF dan blok terminasi MDF ke kartu FXS Server PABX.',
        connections: ['Roset Dinding', 'Panel IDF', 'MDF', 'Server PABX Hibrida'],
        signalPath: 'Ext. 103 -> Roset -> Kabel Horizontal -> IDF -> MDF -> Server PABX',
        isEndpoint: true,
        defaultStatus: 'Idle',
      },
    ],
  },
  {
    id: 'ruang-4-hotline',
    code: 'RUANG 4 · EXT 199',
    name: 'Pos Hotline Darurat',
    shortName: 'Pos Hotline (199)',
    category: 'wired',
    mediaLabel: 'Jalur Kabel Prioritas · Telepon Merah',
    extension: '199',
    primaryEndpointDeviceId: 'dev-tel-199',
    description:
      'Pos komando darurat dengan pesawat Telepon Merah berprioritas tertinggi (Critical Priority) untuk penanganan insiden keselamatan dan keadaan darurat bandara.',
    signalFlowSummary:
      'Telepon Merah (199) -> Roset Khusus -> IDF -> MDF / Switch -> Call Control Prioritas Tinggi Server PABX.',
    boundsCenter: { x: 14, y: 1.5, z: -9 },
    cameraPosition: { x: 19, y: 8.5, z: -1 },
    cameraTarget: { x: 14, y: 1.3, z: -9 },
    labelPosition: { x: 14, y: 4.8, z: -9 },
    accentHex: '#EF4444',
    devices: [
      {
        id: 'dev-tel-199',
        roomId: 'ruang-4-hotline',
        name: 'Telepon Merah / Critical Hotline',
        shortLabel: 'Hotline Darurat (199)',
        extension: '199',
        media: 'Kabel',
        role: 'Jalur Komunikasi Darurat Prioritas Tinggi',
        functionDesc:
          'Menjamin panggilan darurat langsung memperoleh prioritas antrean tertinggi di Call Control PABX menuju AOCC, unit apron, maupun jaringan eksternal.',
        howItWorks:
          'Saat gagang diangkat, sinyal prioritas dikirim melewati jalur kabel terdedikasi menuju IDF, MDF, dan langsung diproses modul prioritas Server PABX.',
        connections: ['Roset Terdedikasi', 'Panel IDF', 'MDF', 'Server PABX (Prioritas)'],
        signalPath: 'Ext. 199 -> Kabel Horizontal -> IDF -> MDF -> Call Control Prioritas Tinggi',
        isEndpoint: true,
        defaultStatus: 'Idle',
      },
    ],
  },
  {
    id: 'zona-5-dect',
    code: 'ZONA 5 · EXT 201',
    name: 'Area Terminal & Apron (IP-DECT)',
    shortName: 'Zona IP-DECT (201)',
    category: 'wireless',
    mediaLabel: 'Jalur Nirkabel · Base Station & Handset DECT',
    extension: '201',
    primaryEndpointDeviceId: 'dev-tel-201',
    description:
      'Area perbatasan terminal dan sisi apron dengan cakupan seluler lokal IP-DECT untuk mobilitas petugas operasional.',
    signalFlowSummary:
      'Handset DECT (201) -> Gelombang RF DECT -> Base Station IP-DECT -> Jaringan IP Switch Utama -> Server PABX.',
    boundsCenter: { x: -12, y: 1.5, z: 14 },
    cameraPosition: { x: -15, y: 9.5, z: 24 },
    cameraTarget: { x: -12, y: 1.5, z: 14 },
    labelPosition: { x: -12, y: 5.0, z: 14 },
    accentHex: '#F59E0B',
    devices: [
      {
        id: 'dev-bs-dect',
        roomId: 'zona-5-dect',
        name: 'Base Station IP-DECT',
        shortLabel: 'Base Station IP-DECT',
        role: 'Pemancar & Penerima RF Seluler DECT',
        functionDesc:
          'Menyediakan cakupan sinyal nirkabel DECT yang bebas interferensi Wi-Fi bagi handset petugas terminal dan apron.',
        howItWorks:
          'Menangkap sinyal radio 1.9 GHz dari Handset DECT dan mengonversinya menjadi paket SIP/RTP menuju Switch Utama LAN.',
        connections: ['Handset DECT (201)', 'Switch Utama LAN', 'Server PABX Hibrida'],
        signalPath: 'Handset DECT <-RF-> Base Station IP-DECT -> Kabel UTP -> Switch Utama -> Server',
        defaultStatus: 'Normal',
      },
      {
        id: 'dev-tel-201',
        roomId: 'zona-5-dect',
        name: 'Handset DECT Nirkabel',
        shortLabel: 'Handset DECT (201)',
        extension: '201',
        media: 'Nirkabel',
        role: 'Perangkat Suara Bergerak Petugas Terminal/Apron',
        functionDesc:
          'Memungkinkan petugas bergerak bebas sambil tetap terhubung ke ekstensi PABX termasuk panggilan lintas-media dengan AOCC.',
        howItWorks:
          'Berkomunikasi melalui frekuensi RF DECT menuju Base Station IP-DECT terdekat dengan fitur roaming mulus.',
        connections: ['Base Station IP-DECT', 'Switch Utama LAN', 'Server PABX Hibrida'],
        signalPath: 'Ext. 201 -> Gelombang RF -> Base Station IP-DECT -> Switch LAN -> Server PABX',
        isEndpoint: true,
        defaultStatus: 'Idle',
      },
    ],
  },
  {
    id: 'zona-6-wifi',
    code: 'ZONA 6 · EXT 202',
    name: 'Area Gudang & Kantor Luar (Wi-Fi)',
    shortName: 'Zona Wi-Fi (202)',
    category: 'wireless',
    mediaLabel: 'Jalur Nirkabel · Access Point & VoWiFi',
    extension: '202',
    primaryEndpointDeviceId: 'dev-tel-202',
    description:
      'Area gudang logistik dan kantor luar yang memanfaatkan jaringan WLAN berstandar QoS untuk komunikasi Voice over Wi-Fi (VoWiFi).',
    signalFlowSummary:
      'Smartphone VoWiFi (202) -> Sinyal Wi-Fi 5GHz -> Access Point -> Jaringan IP Switch Utama -> Server PABX.',
    boundsCenter: { x: -2, y: 1.5, z: 14 },
    cameraPosition: { x: -2, y: 9.5, z: 24 },
    cameraTarget: { x: -2, y: 1.5, z: 14 },
    labelPosition: { x: -2, y: 5.0, z: 14 },
    accentHex: '#F59E0B',
    devices: [
      {
        id: 'dev-ap-wifi',
        roomId: 'zona-6-wifi',
        name: 'Access Point Wi-Fi Industrial',
        shortLabel: 'Access Point Wi-Fi',
        role: 'Infrastruktur Nirkabel VoWiFi Gudang',
        functionDesc:
          'Menghubungkan perangkat smartphone operasional staf gudang dan kantor luar ke jaringan Voice VLAN PABX.',
        howItWorks:
          'Menerima paket SIP/RTP melalui gelombang Wi-Fi (802.11ax) dan meneruskannya lewat uplink LAN ke Switch Utama.',
        connections: ['Smartphone VoWiFi (202)', 'Switch Utama LAN', 'Server PABX'],
        signalPath: 'Smartphone VoWiFi <-Wi-Fi-> Access Point -> Switch Utama -> Server PABX',
        defaultStatus: 'Normal',
      },
      {
        id: 'dev-tel-202',
        roomId: 'zona-6-wifi',
        name: 'Smartphone Operasional (VoWiFi)',
        shortLabel: 'Smartphone VoWiFi (202)',
        extension: '202',
        media: 'Nirkabel',
        role: 'Ekstensi Mobile Gudang & Logistik',
        functionDesc:
          'Menjalankan aplikasi softphone SIP internal untuk koordinasi barang dan logistik dengan kantor administrasi maupun gate.',
        howItWorks:
          'Mengirim pensinyalan SIP dan paket audio RTP melalui koneksi Wi-Fi menuju Access Point ke Server PABX Hibrida.',
        connections: ['Access Point Wi-Fi', 'Switch Utama LAN', 'Server PABX'],
        signalPath: 'Ext. 202 -> Sinyal Wi-Fi -> Access Point -> Jaringan IP -> Server PABX',
        isEndpoint: true,
        defaultStatus: 'Idle',
      },
    ],
  },
  {
    id: 'zona-7-radio',
    code: 'ZONA 7 · EXT 203',
    name: 'Lapangan / Airside (Radio RoIP)',
    shortName: 'Zona Radio RoIP (203)',
    category: 'wireless',
    mediaLabel: 'Jalur Nirkabel · Gateway RoIP & Radio Portabel',
    extension: '203',
    primaryEndpointDeviceId: 'dev-tel-203',
    description:
      'Area sisi udara (airside) tempat petugas lapangan menggunakan radio komunikasi VHF/UHF yang dijembatani Gateway Radio over IP (RoIP) ke Server PABX.',
    signalFlowSummary:
      'Radio Portabel (203) -> Sinyal RF Radio -> Gateway Radio (RoIP) -> Jaringan IP -> Server PABX.',
    boundsCenter: { x: 8, y: 1.5, z: 14 },
    cameraPosition: { x: 8, y: 9.5, z: 24 },
    cameraTarget: { x: 8, y: 1.5, z: 14 },
    labelPosition: { x: 8, y: 5.0, z: 14 },
    accentHex: '#F59E0B',
    devices: [
      {
        id: 'dev-gw-roip',
        roomId: 'zona-7-radio',
        name: 'Gateway Radio (RoIP)',
        shortLabel: 'Gateway Radio (RoIP)',
        role: 'Jembatan Radio Airside ke Jaringan IP PABX',
        functionDesc:
          'Mengonversi transmisi suara dan sinyal Push-to-Talk (PTT) radio lapangan menjadi sesi SIP yang dapat berkomunikasi dengan ekstensi telepon kabel maupun nirkabel.',
        howItWorks:
          'Menangkap audio analog dari transceiver base radio, mendeteksi sinyal squelch/COR, lalu mengenkapsulasi ke paket IP untuk Server PABX.',
        connections: ['Radio Portabel (203)', 'Switch Utama LAN', 'Server PABX Hibrida'],
        signalPath: 'Radio Portabel <-RF-> Gateway RoIP -> Jaringan IP -> Server PABX',
        defaultStatus: 'Normal',
      },
      {
        id: 'dev-tel-203',
        roomId: 'zona-7-radio',
        name: 'Radio Komunikasi Portabel (Handy Talky)',
        shortLabel: 'Radio Portabel (203)',
        extension: '203',
        media: 'Nirkabel',
        role: 'Komunikasi Petugas Lapangan Airside',
        functionDesc:
          'Digunakan oleh personel pergerakan pesawat dan inspeksi landasan untuk terhubung langsung ke sistem telepon internal bandara melalui RoIP.',
        howItWorks:
          'Memancarkan sinyal radio UHF menuju antena Gateway RoIP agar dapat melakukan panggilan lintas-media ke telepon IP/AOCC.',
        connections: ['Gateway Radio (RoIP)', 'Switch Utama LAN', 'Server PABX'],
        signalPath: 'Ext. 203 -> Gelombang Radio -> Gateway RoIP -> Switch IP -> Server PABX',
        isEndpoint: true,
        defaultStatus: 'Idle',
      },
    ],
  },
  {
    id: 'zona-8-ground',
    code: 'ZONA 8 · EXT 204',
    name: 'Unit Maskapai & Ground Handling',
    shortName: 'Ground Handling (204)',
    category: 'wireless',
    mediaLabel: 'Jalur Nirkabel · Perangkat Mobile Operasional',
    extension: '204',
    primaryEndpointDeviceId: 'dev-tel-204',
    description:
      'Area layanan pesawat (aircraft stand) untuk koordinasi cepat kru maskapai, pengisian bahan bakar, dan ground handling dengan pusat kendali bandara.',
    signalFlowSummary:
      'Perangkat Mobile Ground Handling (204) -> Jalur Nirkabel RF/IP -> Switch Utama -> Server PABX.',
    boundsCenter: { x: 18, y: 1.5, z: 14 },
    cameraPosition: { x: 22, y: 9.5, z: 24 },
    cameraTarget: { x: 18, y: 1.5, z: 14 },
    labelPosition: { x: 18, y: 5.0, z: 14 },
    accentHex: '#F59E0B',
    devices: [
      {
        id: 'dev-tel-204',
        roomId: 'zona-8-ground',
        name: 'Perangkat Mobile / Nirkabel Operasional',
        shortLabel: 'Mobile Ground Handling (204)',
        extension: '204',
        media: 'Nirkabel',
        role: 'Koordinasi Maskapai & Ground Handling',
        functionDesc:
          'Mendukung koordinasi real-time petugas turnaround pesawat, bagasi, dan perwakilan maskapai dengan AOCC maupun Gate Terminal.',
        howItWorks:
          'Terdaftar sebagai ekstensi nirkabel bergerak pada Server PABX Hibrida lewat node akses RF area apron dan jaringan IP bandara.',
        connections: ['Node Akses RF Apron', 'Switch Utama LAN', 'Server PABX Hibrida'],
        signalPath: 'Ext. 204 -> Jalur Nirkabel RF -> Jaringan IP -> Server PABX Hibrida',
        isEndpoint: true,
        defaultStatus: 'Idle',
      },
    ],
  },
];

export const ENDPOINT_OPTIONS: EndpointOption[] = [
  {
    deviceId: 'dev-tel-101',
    roomId: 'ruang-1-aocc',
    extension: 'Ext. 101',
    roomName: 'Ruang Kontrol AOCC',
    deviceName: 'Telepon Meja Operator AOCC',
    media: 'Kabel',
    infraLabel: 'Roset -> IDF -> MDF/Switch',
    routeSteps: [
      'Telepon Operator AOCC (101)',
      'Roset & Kabel Horizontal',
      'Panel Distribusi IDF',
      'MDF / Switch Utama LAN',
      'Server PABX Hibrida',
    ],
  },
  {
    deviceId: 'dev-tel-102',
    roomId: 'ruang-2-admin',
    extension: 'Ext. 102',
    roomName: 'Kantor Administrasi & Ops',
    deviceName: 'Telepon IP Standar',
    media: 'Kabel',
    infraLabel: 'Jack LAN -> IDF -> Switch Utama',
    routeSteps: [
      'Telepon IP Standar (102)',
      'Jack LAN & Kabel Horizontal',
      'Panel Distribusi IDF',
      'Switch Utama LAN',
      'Server PABX Hibrida',
    ],
  },
  {
    deviceId: 'dev-tel-103',
    roomId: 'ruang-3-gate',
    extension: 'Ext. 103',
    roomName: 'Area Publik & Gate Terminal',
    deviceName: 'Telepon Analog / Wall-Mount',
    media: 'Kabel',
    infraLabel: 'Roset Analog -> IDF -> MDF',
    routeSteps: [
      'Telepon Analog Gate (103)',
      'Roset Dinding & Kabel Horizontal',
      'Panel Distribusi IDF',
      'MDF (Main Distribution Frame)',
      'Server PABX Hibrida',
    ],
  },
  {
    deviceId: 'dev-tel-199',
    roomId: 'ruang-4-hotline',
    extension: 'Ext. 199',
    roomName: 'Pos Hotline Darurat',
    deviceName: 'Telepon Merah / Critical Hotline',
    media: 'Kabel',
    infraLabel: 'Jalur Kabel Prioritas -> IDF -> MDF',
    isPriority: true,
    routeSteps: [
      'Telepon Merah Hotline (199)',
      'Roset Prioritas & Kabel Horizontal',
      'Panel Distribusi IDF',
      'MDF / Switch Utama LAN',
      'Call Control Prioritas Server PABX',
    ],
  },
  {
    deviceId: 'dev-tel-201',
    roomId: 'zona-5-dect',
    extension: 'Ext. 201',
    roomName: 'Area Terminal & Apron (IP-DECT)',
    deviceName: 'Handset DECT Nirkabel',
    media: 'Nirkabel',
    infraLabel: 'RF DECT -> Base Station IP-DECT',
    routeSteps: [
      'Handset DECT Nirkabel (201)',
      'Gelombang RF DECT',
      'Base Station IP-DECT',
      'Switch Utama LAN',
      'Server PABX Hibrida',
    ],
  },
  {
    deviceId: 'dev-tel-202',
    roomId: 'zona-6-wifi',
    extension: 'Ext. 202',
    roomName: 'Gudang & Kantor Luar (Wi-Fi)',
    deviceName: 'Smartphone VoWiFi',
    media: 'Nirkabel',
    infraLabel: 'Wi-Fi -> Access Point -> LAN IP',
    routeSteps: [
      'Smartphone VoWiFi (202)',
      'Sinyal Wi-Fi 5GHz',
      'Access Point Wi-Fi',
      'Switch Utama LAN',
      'Server PABX Hibrida',
    ],
  },
  {
    deviceId: 'dev-tel-203',
    roomId: 'zona-7-radio',
    extension: 'Ext. 203',
    roomName: 'Lapangan / Airside (Radio)',
    deviceName: 'Radio Komunikasi Portabel',
    media: 'Nirkabel',
    infraLabel: 'RF Radio -> Gateway RoIP -> IP',
    routeSteps: [
      'Radio Portabel Airside (203)',
      'Gelombang Radio UHF',
      'Gateway Radio (RoIP)',
      'Switch Utama LAN',
      'Server PABX Hibrida',
    ],
  },
  {
    deviceId: 'dev-tel-204',
    roomId: 'zona-8-ground',
    extension: 'Ext. 204',
    roomName: 'Unit Maskapai & Ground Handling',
    deviceName: 'Perangkat Mobile Operasional',
    media: 'Nirkabel',
    infraLabel: 'RF Apron -> Jaringan IP',
    routeSteps: [
      'Perangkat Mobile Ground Handling (204)',
      'Jalur Nirkabel RF Apron',
      'Node Akses & Switch Utama',
      'Server PABX Hibrida',
    ],
  },
  {
    deviceId: 'dev-pstn',
    roomId: 'zona-eksternal',
    extension: 'Ext. 000',
    roomName: 'Zona Eksternal (PSTN / SIP)',
    deviceName: 'Jaringan Publik & Gateway FXO/FXS',
    media: 'Eksternal',
    infraLabel: 'PSTN / SIP Trunk -> Gateway FXO/FXS',
    routeSteps: [
      'Jaringan Publik PSTN / SIP Trunk (000)',
      'Gateway Lokal (FXO/FXS)',
      'MDF / Switch Utama LAN',
      'Server PABX Hibrida',
    ],
  },
];

export const SIMULATION_PRESETS: SimulationScenarioPreset[] = [
  {
    id: 'preset-aocc-dect',
    title: 'AOCC (101) -> DECT (201)',
    subtitle: 'Lintas-Media · Kabel ke IP-DECT',
    sourceDeviceId: 'dev-tel-101',
    targetDeviceId: 'dev-tel-201',
    isCrossMedia: true,
  },
  {
    id: 'preset-vowifi-analog',
    title: 'VoWiFi (202) -> Gate Analog (103)',
    subtitle: 'Lintas-Media · Wi-Fi ke Kabel Analog',
    sourceDeviceId: 'dev-tel-202',
    targetDeviceId: 'dev-tel-103',
    isCrossMedia: true,
  },
  {
    id: 'preset-roip-ip',
    title: 'Radio RoIP (203) -> Telepon IP (102)',
    subtitle: 'Lintas-Media · Airside Radio ke LAN',
    sourceDeviceId: 'dev-tel-203',
    targetDeviceId: 'dev-tel-102',
    isCrossMedia: true,
  },
  {
    id: 'preset-hotline-ground',
    title: 'Hotline Darurat (199) -> Ground (204)',
    subtitle: 'Prioritas Tinggi · Lintas-Media',
    sourceDeviceId: 'dev-tel-199',
    targetDeviceId: 'dev-tel-204',
    isCrossMedia: true,
  },
  {
    id: 'preset-pstn-aocc',
    title: 'PSTN Eksternal (000) -> AOCC (101)',
    subtitle: 'Trunk Publik via Gateway FXO/FXS',
    sourceDeviceId: 'dev-pstn',
    targetDeviceId: 'dev-tel-101',
    isCrossMedia: true,
  },
];

export const STAGE_LABELS: Record<
  'idle' | 'stage1_initiation' | 'stage2_signaling_server' | 'stage3_pabx_routing' | 'stage4_ringing' | 'stage5_connected' | 'stage6_teardown',
  { title: string; detail: string }
> = {
  idle: {
    title: 'Siaga (Idle)',
    detail: 'Pilih dua titik ekstensi atau skenario cepat untuk memulai simulasi panggilan.',
  },
  stage1_initiation: {
    title: 'Tahap 1 · Inisiasi (Off-Hook / Dialing)',
    detail: 'Perangkat asal mengangkat gagang / menekan ekstensi tujuan untuk membuka sesi.',
  },
  stage2_signaling_server: {
    title: 'Tahap 2 · Pensinyalan Menuju Server Pusat',
    detail: 'Permintaan setup panggilan dikirim melalui jalur fisik/RF menuju Ruang Server Utama.',
  },
  stage3_pabx_routing: {
    title: 'Tahap 3 · Pemrosesan Call Control & Routing',
    detail: 'Unit Pusat PABX Hibrida memverifikasi ekstensi, hak akses, prioritas, dan translasi media.',
  },
  stage4_ringing: {
    title: 'Tahap 4 · Penyambungan Media & Ringing',
    detail: 'Server PABX meneruskan sinyal dering ke perangkat tujuan hingga panggilan dijawab.',
  },
  stage5_connected: {
    title: 'Tahap 5 · Terhubung (Connected)',
    detail: 'Kanal suara dua arah aktif melewati Unit Pusat PABX Hibrida.',
  },
  stage6_teardown: {
    title: 'Tahap 6 · Pemutusan & Pencatatan CDR',
    detail: 'Sesi diakhiri (On-Hook), jalur dilepas, dan rincian panggilan tercatat otomatis di CDR.',
  },
};

export function findDeviceById(deviceId: string) {
  for (const room of ROOM_ZONES) {
    const found = room.devices.find((d) => d.id === deviceId);
    if (found) return { device: found, room };
  }
  return null;
}

export function findEndpointByDeviceId(deviceId: string): EndpointOption | undefined {
  return ENDPOINT_OPTIONS.find((e) => e.deviceId === deviceId);
}
