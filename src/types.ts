export type NavTab = 'beranda' | 'kamar' | 'penyewa' | 'keuangan' | 'pengaturan';

export type RoomStatus = 'Kosong' | 'Terisi' | 'Perbaikan';

export type PaymentStatus = 'Lunas' | 'Belum Bayar' | 'Jatuh Tempo';

export type TransactionType = 'Pemasukan' | 'Pengeluaran';

export type IncomeCategory =
  | 'Sewa Kamar'
  | 'Denda / Biaya Tambahan'
  | 'Deposit'
  | 'Pemasukan Lain';

export type ExpenseCategory =
  | 'Listrik / Token'
  | 'Air / PDAM'
  | 'Internet / Wi-Fi'
  | 'Kebersihan'
  | 'Perbaikan / Maintenance'
  | 'Perlengkapan'
  | 'Pengeluaran Lain';

export type TransactionCategory = IncomeCategory | ExpenseCategory;

export interface Room {
  id: string;
  number: string;
  floor: string;
  monthlyRate: number;
  status: RoomStatus;
  facilities: string;
  updatedAt: string;
}

export interface Tenant {
  id: string;
  fullName: string;
  nik: string;
  phone: string; // normalized 628xxx
  emergencyContactName: string;
  emergencyContactPhone: string;
  roomId: string;
  moveInDate: string; // YYYY-MM-DD
  nextDueDate: string; // YYYY-MM-DD
  paymentStatus: PaymentStatus;
  notes?: string;
  createdAt: string;
}

export interface CheckoutArchive {
  id: string;
  tenantName: string;
  nik: string;
  phone: string;
  roomId: string;
  roomNumber: string;
  monthlyRate: number;
  moveInDate: string;
  checkoutDate: string;
  reason?: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  category: TransactionCategory;
  amount: number;
  date: string; // YYYY-MM-DD
  roomId?: string;
  roomNumber?: string;
  tenantId?: string;
  tenantName?: string;
  notes: string;
  createdAt: string;
}

export interface AppSettings {
  kosName: string;
  kosAddress: string;
  paymentInfo: string;
  waTemplate: string;
  initialBalance: number;
  initialBalanceNote: string;
}

export interface KosData {
  version: number;
  rooms: Room[];
  tenants: Tenant[];
  checkoutHistory: CheckoutArchive[];
  transactions: Transaction[];
  settings: AppSettings;
}

export type DueUrgency =
  | 'terlambat'
  | 'hari_ini'
  | 'menjelang'
  | 'belum_lunas'
  | 'lunas';

export interface DueInfo {
  urgency: DueUrgency;
  daysRemaining: number; // <0 overdue, 0 today, >0 future
  shortLabel: string;
  detailLabel: string;
  isUrgent: boolean; // H-3, today, or overdue
  needsPaymentAction: boolean;
}
