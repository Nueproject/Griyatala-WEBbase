import { KosData } from '../types';
import {
  addDaysISO,
  addMonthsISO,
  DEFAULT_WA_TEMPLATE,
  getTodayISO,
} from '../utils/format';

export function createSeedData(): KosData {
  const today = getTodayISO();
  const prev1 = addMonthsISO(today, -1);
  const prev2 = addMonthsISO(today, -2);
  const prev3 = addMonthsISO(today, -3);

  const month0 = today.slice(0, 7);
  const month1 = prev1.slice(0, 7);
  const month2 = prev2.slice(0, 7);
  const month3 = prev3.slice(0, 7);

  const rooms = [
    {
      id: 'room_101',
      number: 'A-01',
      floor: 'Lantai 1',
      monthlyRate: 1500000,
      status: 'Terisi' as const,
      facilities: 'AC, Kamar Mandi Dalam, Kasur Queen, Lemari, Wi-Fi 100 Mbps',
      updatedAt: today,
    },
    {
      id: 'room_102',
      number: 'A-02',
      floor: 'Lantai 1',
      monthlyRate: 1500000,
      status: 'Terisi' as const,
      facilities: 'AC, Kamar Mandi Dalam, Meja Kerja, Lemari, Wi-Fi',
      updatedAt: today,
    },
    {
      id: 'room_103',
      number: 'A-03',
      floor: 'Lantai 1',
      monthlyRate: 1350000,
      status: 'Terisi' as const,
      facilities: 'AC, Kamar Mandi Dalam, Kasur Single, Lemari',
      updatedAt: today,
    },
    {
      id: 'room_104',
      number: 'A-04',
      floor: 'Lantai 1',
      monthlyRate: 1350000,
      status: 'Kosong' as const,
      facilities: 'AC, Kamar Mandi Dalam, Kasur Single, Lemari, Jendela Taman',
      updatedAt: today,
    },
    {
      id: 'room_201',
      number: 'B-01',
      floor: 'Lantai 2',
      monthlyRate: 1650000,
      status: 'Terisi' as const,
      facilities: 'AC, Kamar Mandi Dalam + Water Heater, Balkon, Smart TV',
      updatedAt: today,
    },
    {
      id: 'room_202',
      number: 'B-02',
      floor: 'Lantai 2',
      monthlyRate: 1450000,
      status: 'Terisi' as const,
      facilities: 'AC, Kamar Mandi Dalam, Meja Belajar, Lemari Pakaian',
      updatedAt: today,
    },
    {
      id: 'room_203',
      number: 'B-03',
      floor: 'Lantai 2',
      monthlyRate: 1450000,
      status: 'Kosong' as const,
      facilities: 'AC, Kamar Mandi Dalam, Kasur Springbed, Lemari',
      updatedAt: today,
    },
    {
      id: 'room_204',
      number: 'B-04',
      floor: 'Lantai 2',
      monthlyRate: 1250000,
      status: 'Perbaikan' as const,
      facilities: 'Kipas Angin, Kamar Mandi Dalam (perbaikan keran & cat ulang)',
      updatedAt: today,
    },
  ];

  const tenants = [
    {
      id: 'tenant_1',
      fullName: 'Dimas Pratama Wijaya',
      nik: '3404071506980002',
      phone: '6281234567801',
      emergencyContactName: 'Ibu Sri Wahyuni (Ibu)',
      emergencyContactPhone: '6281328004411',
      roomId: 'room_101',
      moveInDate: addMonthsISO(addDaysISO(today, -3), -5),
      nextDueDate: addDaysISO(today, -3), // Terlambat 3 hari
      paymentStatus: 'Jatuh Tempo' as const,
      notes: 'Karyawan swasta, membawa motor matic.',
      createdAt: addMonthsISO(today, -5),
    },
    {
      id: 'tenant_2',
      fullName: 'Nadia Kusuma Putri',
      nik: '3374015208010004',
      phone: '6285712349902',
      emergencyContactName: 'Bapak Hendra Kusuma (Ayah)',
      emergencyContactPhone: '628112908877',
      roomId: 'room_102',
      moveInDate: addMonthsISO(today, -4),
      nextDueDate: today, // Jatuh tempo hari ini
      paymentStatus: 'Jatuh Tempo' as const,
      notes: 'Mahasiswi S2, biasanya transfer via BCA.',
      createdAt: addMonthsISO(today, -4),
    },
    {
      id: 'tenant_3',
      fullName: 'Rizky Maulana Hakim',
      nik: '3273052203990007',
      phone: '6282198765403',
      emergencyContactName: 'Farhan Hakim (Kakak)',
      emergencyContactPhone: '6281223344556',
      roomId: 'room_103',
      moveInDate: addMonthsISO(addDaysISO(today, 2), -3),
      nextDueDate: addDaysISO(today, 2), // H-2 menjelang jatuh tempo
      paymentStatus: 'Belum Bayar' as const,
      notes: 'Work from home, butuh koneksi Wi-Fi stabil.',
      createdAt: addMonthsISO(today, -3),
    },
    {
      id: 'tenant_4',
      fullName: 'Siti Aisyah Rahmawati',
      nik: '3578094411000001',
      phone: '6281908761204',
      emergencyContactName: 'Ibu Nurul Huda (Ibu)',
      emergencyContactPhone: '6285643210099',
      roomId: 'room_201',
      moveInDate: addMonthsISO(addDaysISO(today, 14), -6),
      nextDueDate: addDaysISO(today, 14), // Masih 14 hari lagi (Lunas)
      paymentStatus: 'Lunas' as const,
      notes: 'Sudah lunas periode bulan ini.',
      createdAt: addMonthsISO(today, -6),
    },
    {
      id: 'tenant_5',
      fullName: 'Bagas Adi Nugroho',
      nik: '3471031907970003',
      phone: '6281399887705',
      emergencyContactName: 'Tante Ratna (Keluarga)',
      emergencyContactPhone: '6281700112233',
      roomId: 'room_202',
      moveInDate: addMonthsISO(addDaysISO(today, 21), -2),
      nextDueDate: addDaysISO(today, 21), // Masih 21 hari lagi (Lunas)
      paymentStatus: 'Lunas' as const,
      notes: 'Tenaga kesehatan RS terdekat.',
      createdAt: addMonthsISO(today, -2),
    },
  ];

  const checkoutHistory = [
    {
      id: 'hist_1',
      tenantName: 'Yoga Permana',
      nik: '3302011104960005',
      phone: '6285211223344',
      roomId: 'room_104',
      roomNumber: 'A-04',
      monthlyRate: 1350000,
      moveInDate: addMonthsISO(today, -8),
      checkoutDate: addDaysISO(today, -10),
      reason: 'Pindah tugas kerja ke luar kota',
    },
  ];

  const transactions = [
    // 3 bulan lalu
    {
      id: 'tx_m3_1',
      type: 'Pemasukan' as const,
      category: 'Sewa Kamar' as const,
      amount: 5950000,
      date: `${month3}-05`,
      notes: 'Rekap sewa 4 kamar bulan lalu',
      createdAt: `${month3}-05`,
    },
    {
      id: 'tx_m3_2',
      type: 'Pengeluaran' as const,
      category: 'Listrik / Token' as const,
      amount: 780000,
      date: `${month3}-10`,
      notes: 'Token listrik utama & pompa air',
      createdAt: `${month3}-10`,
    },
    {
      id: 'tx_m3_3',
      type: 'Pengeluaran' as const,
      category: 'Internet / Wi-Fi' as const,
      amount: 420000,
      date: `${month3}-15`,
      notes: 'Tagihan Biznet 100 Mbps',
      createdAt: `${month3}-15`,
    },
    // 2 bulan lalu
    {
      id: 'tx_m2_1',
      type: 'Pemasukan' as const,
      category: 'Sewa Kamar' as const,
      amount: 7400000,
      date: `${month2}-06`,
      notes: 'Sewa 5 kamar aktif',
      createdAt: `${month2}-06`,
    },
    {
      id: 'tx_m2_2',
      type: 'Pengeluaran' as const,
      category: 'Listrik / Token' as const,
      amount: 850000,
      date: `${month2}-12`,
      notes: 'Token listrik area kos',
      createdAt: `${month2}-12`,
    },
    {
      id: 'tx_m2_3',
      type: 'Pengeluaran' as const,
      category: 'Perbaikan / Maintenance' as const,
      amount: 650000,
      date: `${month2}-18`,
      roomId: 'room_201',
      roomNumber: 'B-01',
      notes: 'Cuci AC rutin seluruh kamar lantai 1 & 2',
      createdAt: `${month2}-18`,
    },
    {
      id: 'tx_m2_4',
      type: 'Pengeluaran' as const,
      category: 'Internet / Wi-Fi' as const,
      amount: 420000,
      date: `${month2}-20`,
      notes: 'Tagihan Wi-Fi bulanan',
      createdAt: `${month2}-20`,
    },
    // 1 bulan lalu
    {
      id: 'tx_m1_1',
      type: 'Pemasukan' as const,
      category: 'Sewa Kamar' as const,
      amount: 7450000,
      date: `${month1}-05`,
      notes: 'Sewa kamar bulan sebelumnya',
      createdAt: `${month1}-05`,
    },
    {
      id: 'tx_m1_2',
      type: 'Pengeluaran' as const,
      category: 'Listrik / Token' as const,
      amount: 820000,
      date: `${month1}-09`,
      notes: 'Pengisian token listrik kos',
      createdAt: `${month1}-09`,
    },
    {
      id: 'tx_m1_3',
      type: 'Pengeluaran' as const,
      category: 'Air / PDAM' as const,
      amount: 245000,
      date: `${month1}-14`,
      notes: 'Tagihan PDAM bulanan',
      createdAt: `${month1}-14`,
    },
    {
      id: 'tx_m1_4',
      type: 'Pengeluaran' as const,
      category: 'Internet / Wi-Fi' as const,
      amount: 420000,
      date: `${month1}-18`,
      notes: 'Langganan Wi-Fi bulanan',
      createdAt: `${month1}-18`,
    },
    // Bulan berjalan
    {
      id: 'tx_now_1',
      type: 'Pemasukan' as const,
      category: 'Sewa Kamar' as const,
      amount: 1650000,
      date: `${month0}-01`,
      roomId: 'room_201',
      roomNumber: 'B-01',
      tenantId: 'tenant_4',
      tenantName: 'Siti Aisyah Rahmawati',
      notes: 'Sewa kamar B-01 a.n. Siti Aisyah Rahmawati',
      createdAt: `${month0}-01`,
    },
    {
      id: 'tx_now_2',
      type: 'Pemasukan' as const,
      category: 'Sewa Kamar' as const,
      amount: 1450000,
      date: `${month0}-02`,
      roomId: 'room_202',
      roomNumber: 'B-02',
      tenantId: 'tenant_5',
      tenantName: 'Bagas Adi Nugroho',
      notes: 'Sewa kamar B-02 a.n. Bagas Adi Nugroho',
      createdAt: `${month0}-02`,
    },
    {
      id: 'tx_now_3',
      type: 'Pengeluaran' as const,
      category: 'Listrik / Token' as const,
      amount: 500000,
      date: `${month0}-02`,
      notes: 'Token listrik meteran utama',
      createdAt: `${month0}-02`,
    },
    {
      id: 'tx_now_4',
      type: 'Pengeluaran' as const,
      category: 'Kebersihan' as const,
      amount: 175000,
      date: `${month0}-03`,
      notes: 'Iuran sampah & perlengkapan kebersihan koridor',
      createdAt: `${month0}-03`,
    },
    {
      id: 'tx_now_5',
      type: 'Pengeluaran' as const,
      category: 'Perbaikan / Maintenance' as const,
      amount: 280000,
      date: today,
      roomId: 'room_204',
      roomNumber: 'B-04',
      notes: 'Pembelian cat dinding & keran air kamar B-04',
      createdAt: today,
    },
  ];

  return {
    version: 1,
    rooms,
    tenants,
    checkoutHistory,
    transactions,
    settings: {
      kosName: 'Kos Griyatala',
      kosAddress: 'Jl. Griyatala Asri No. 18, Sleman, Yogyakarta',
      paymentInfo: 'BCA 8420-1192-44 a.n. Griyatala Property atau QRIS di meja pengelola',
      waTemplate: DEFAULT_WA_TEMPLATE,
      initialBalance: 12500000,
      initialBalanceNote: 'Saldo kas awal rekening operasional kos',
    },
  };
}

export function createEmptyData(): KosData {
  return {
    version: 1,
    rooms: [],
    tenants: [],
    checkoutHistory: [],
    transactions: [],
    settings: {
      kosName: 'Kos Griyatala',
      kosAddress: '',
      paymentInfo: 'BCA / Mandiri / QRIS (atur info rekening di Pengaturan)',
      waTemplate: DEFAULT_WA_TEMPLATE,
      initialBalance: 0,
      initialBalanceNote: 'Saldo awal kas',
    },
  };
}
