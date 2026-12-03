import React from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  MessageCircle,
  Plus,
  Wallet,
} from 'lucide-react';
import { AppSettings, NavTab, Room, Tenant, Transaction } from '../types';
import {
  buildWhatsAppUrl,
  computeTenantDueInfo,
  formatCompactRupiah,
  formatDateID,
  formatMonthLabelID,
  formatRupiah,
  getCurrentMonthKey,
  getMonthKey,
  getTodayISO,
  renderReminderMessage,
} from '../utils/format';

interface DashboardViewProps {
  rooms: Room[];
  tenants: Tenant[];
  transactions: Transaction[];
  settings: AppSettings;
  onNavigate: (tab: NavTab) => void;
  onOpenMarkPaid: (tenant: Tenant, room: Room | null) => void;
  onOpenQuickTransaction: () => void;
  onOpenQuickAddTenant: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  rooms,
  tenants,
  transactions,
  settings,
  onNavigate,
  onOpenMarkPaid,
  onOpenQuickTransaction,
  onOpenQuickAddTenant,
}) => {
  const todayISO = getTodayISO();
  const currentMonth = getCurrentMonthKey();

  const totalRooms = rooms.length;
  const occupiedRooms = rooms.filter((r) => r.status === 'Terisi').length;
  const emptyRooms = rooms.filter((r) => r.status === 'Kosong').length;
  const maintenanceRooms = rooms.filter((r) => r.status === 'Perbaikan').length;
  const occupancyPct = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

  // Monthly finances
  const monthTx = transactions.filter((tx) => getMonthKey(tx.date) === currentMonth);
  const monthlyIncome = monthTx
    .filter((tx) => tx.type === 'Pemasukan')
    .reduce((sum, tx) => sum + tx.amount, 0);
  const monthlyExpense = monthTx
    .filter((tx) => tx.type === 'Pengeluaran')
    .reduce((sum, tx) => sum + tx.amount, 0);
  const monthlyNetProfit = monthlyIncome - monthlyExpense;

  // Cash balance across all time
  const totalAllIncome = transactions
    .filter((tx) => tx.type === 'Pemasukan')
    .reduce((sum, tx) => sum + tx.amount, 0);
  const totalAllExpense = transactions
    .filter((tx) => tx.type === 'Pengeluaran')
    .reduce((sum, tx) => sum + tx.amount, 0);
  const currentBalance = settings.initialBalance + totalAllIncome - totalAllExpense;

  // Urgent & due list
  const dueItems = tenants
    .map((tenant) => {
      const room = rooms.find((r) => r.id === tenant.roomId) || null;
      const due = computeTenantDueInfo(tenant, todayISO);
      return { tenant, room, due };
    })
    .filter((item) => item.due.isUrgent || item.due.needsPaymentAction)
    .sort((a, b) => a.due.daysRemaining - b.due.daysRemaining);

  const urgentCount = dueItems.filter((i) => i.due.isUrgent).length;
  const totalDueNominal = dueItems.reduce(
    (sum, item) => sum + (item.room?.monthlyRate ?? 0),
    0
  );

  // SVG Ring math
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (occupancyPct / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Greeting & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Ringkasan {settings.kosName}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Periode {formatMonthLabelID(currentMonth)} · {formatDateID(todayISO)}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenQuickAddTenant}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 text-teal-700" />
            Tambah Penyewa
          </button>
          <button
            type="button"
            onClick={onOpenQuickTransaction}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-xs sm:text-sm font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Catat Transaksi
          </button>
        </div>
      </div>

      {/* Top KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Card 1: Okupansi Kamar */}
        <button
          type="button"
          onClick={() => onNavigate('kamar')}
          className="text-left bg-white rounded-2xl border border-slate-200 p-4 hover:border-teal-300 transition-colors flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">Okupansi Kamar</p>
            <p className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {occupiedRooms}
              <span className="text-sm font-normal text-slate-400"> / {totalRooms}</span>
            </p>
            <p className="text-xs text-slate-600 mt-1.5 truncate">
              {emptyRooms} kosong{maintenanceRooms > 0 ? ` · ${maintenanceRooms} perbaikan` : ''}
            </p>
          </div>
          <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
            <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="6"
              />
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke="#0F766E"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
              />
            </svg>
            <span className="absolute text-xs font-bold text-slate-900 tabular-nums">
              {occupancyPct}%
            </span>
          </div>
        </button>

        {/* Card 2: Tagihan Jatuh Tempo */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">Tagihan Perlu Ditagih</p>
            {urgentCount > 0 ? (
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
          </div>
          <p className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {dueItems.length}{' '}
            <span className="text-sm font-normal text-slate-500">kamar</span>
          </p>
          <p className="text-xs text-slate-600 mt-1.5 tabular-nums">
            Total {formatRupiah(totalDueNominal)}
            {urgentCount > 0 && (
              <span className="text-red-700 font-semibold"> · {urgentCount} mendesak</span>
            )}
          </p>
        </div>

        {/* Card 3: Saldo Kas Saat Ini */}
        <button
          type="button"
          onClick={() => onNavigate('keuangan')}
          className="text-left bg-white rounded-2xl border border-slate-200 p-4 hover:border-teal-300 transition-colors flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">Saldo Kas Saat Ini</p>
            <Wallet className="w-4 h-4 text-teal-700 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1 truncate">
            {formatRupiah(currentBalance)}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 truncate">
            Saldo awal {formatCompactRupiah(settings.initialBalance)} · Lihat mutasi
          </p>
        </button>

        {/* Card 4: Laba Bersih Bulan Ini */}
        <button
          type="button"
          onClick={() => onNavigate('keuangan')}
          className="text-left bg-white rounded-2xl border border-slate-200 p-4 hover:border-teal-300 transition-colors flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">Laba Bersih Bulan Ini</p>
            <span
              className={`text-xs font-semibold ${
                monthlyNetProfit >= 0 ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {monthlyNetProfit >= 0 ? 'Surplus' : 'Defisit'}
            </span>
          </div>
          <p
            className={`text-xl sm:text-2xl font-bold font-mono tabular-nums mt-1 truncate ${
              monthlyNetProfit >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {formatRupiah(monthlyNetProfit)}
          </p>
          <div className="flex items-center gap-2 text-xs text-slate-600 mt-1.5 tabular-nums truncate">
            <span className="text-emerald-700">+{formatCompactRupiah(monthlyIncome)}</span>
            <span aria-hidden="true">·</span>
            <span className="text-red-700">-{formatCompactRupiah(monthlyExpense)}</span>
          </div>
        </button>
      </div>

      {/* Pendapatan vs Pengeluaran Bulan Ini Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <ArrowUpRight className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">Pendapatan Bulan Ini</p>
              <p className="text-lg font-bold text-slate-900 font-mono tabular-nums truncate">
                {formatRupiah(monthlyIncome)}
              </p>
            </div>
          </div>
          <span className="text-xs text-slate-500 tabular-nums shrink-0">
            {monthTx.filter((t) => t.type === 'Pemasukan').length} transaksi
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-red-700 flex items-center justify-center shrink-0">
              <ArrowDownRight className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">Pengeluaran Bulan Ini</p>
              <p className="text-lg font-bold text-slate-900 font-mono tabular-nums truncate">
                {formatRupiah(monthlyExpense)}
              </p>
            </div>
          </div>
          <span className="text-xs text-slate-500 tabular-nums shrink-0">
            {monthTx.filter((t) => t.type === 'Pengeluaran').length} transaksi
          </span>
        </div>
      </div>

      {/* Main Content Split: Due Reminders (Primary) + Quick Room Availability */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Left/Main 2 Columns: Tagihan Jatuh Tempo & Akan Jatuh Tempo */}
        <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Tagihan Jatuh Tempo & Pengingat
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tindak lanjuti penyewa yang mendekati H-3, jatuh tempo hari ini, atau terlambat
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('penyewa')}
              className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold text-teal-700 hover:bg-teal-50 flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
            >
              Semua Penyewa
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {dueItems.length === 0 ? (
            <div className="p-8 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-900">
                Semua tagihan bulan ini sudah lunas
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Tidak ada kamar yang melewati atau mendekati jatuh tempo dalam 3 hari ke depan.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {dueItems.map(({ tenant, room, due }) => {
                const nominal = room?.monthlyRate ?? 0;
                const waMessage = renderReminderMessage({
                  template: settings.waTemplate,
                  tenantName: tenant.fullName,
                  roomNumber: room?.number ?? '-',
                  amount: nominal,
                  dueDateISO: tenant.nextDueDate,
                  kosName: settings.kosName,
                  paymentInfo: settings.paymentInfo,
                  dueStatusText: due.shortLabel,
                });
                const waUrl = buildWhatsAppUrl(tenant.phone, waMessage);

                const isOverdueOrToday =
                  due.urgency === 'terlambat' || due.urgency === 'hari_ini';

                return (
                  <div
                    key={tenant.id}
                    className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-900 truncate">
                          {tenant.fullName}
                        </span>
                        <span className="text-xs text-slate-400" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs font-semibold text-slate-700">
                          Kamar {room?.number ?? '-'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            isOverdueOrToday
                              ? 'text-red-700'
                              : due.urgency === 'menjelang'
                                ? 'text-amber-700'
                                : 'text-slate-700'
                          }`}
                        >
                          {isOverdueOrToday ? (
                            <AlertCircle className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          {due.shortLabel}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-500 tabular-nums">
                          Tempo {formatDateID(tenant.nextDueDate, true)}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {formatRupiah(nominal)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <MessageCircle className="w-4 h-4" />
                        Ingatkan via WA
                      </a>
                      <button
                        type="button"
                        onClick={() => onOpenMarkPaid(tenant, room)}
                        className="min-h-[44px] px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Tandai Lunas
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Ringkasan Kamar Kosong & Transaksi Terbaru */}
        <div className="space-y-5">
          <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">Kamar Siap Huni</h2>
              <button
                type="button"
                onClick={() => onNavigate('kamar')}
                className="text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap"
              >
                Kelola Kamar
              </button>
            </div>
            {rooms.filter((r) => r.status === 'Kosong').length === 0 ? (
              <div className="p-5 text-xs text-slate-500">
                Saat ini seluruh kamar dalam kondisi terisi atau perbaikan.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {rooms
                  .filter((r) => r.status === 'Kosong')
                  .map((r) => (
                    <div
                      key={r.id}
                      className="px-5 py-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900">
                          Kamar {r.number}{' '}
                          <span className="text-xs font-normal text-slate-500">
                            · {r.floor}
                          </span>
                        </p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                          {formatRupiah(r.monthlyRate)} / bulan
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('kamar')}
                        className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-teal-700 hover:bg-teal-50 transition-colors whitespace-nowrap shrink-0"
                      >
                        Isi Kamar
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">Mutasi Terakhir</h2>
              <button
                type="button"
                onClick={() => onNavigate('keuangan')}
                className="text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap"
              >
                Buku Kas
              </button>
            </div>
            {transactions.length === 0 ? (
              <div className="p-5 text-xs text-slate-500">Belum ada transaksi tercatat.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {[...transactions]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .slice(0, 4)
                  .map((tx) => (
                    <div
                      key={tx.id}
                      className="px-5 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {tx.category}
                          {tx.roomNumber ? ` · ${tx.roomNumber}` : ''}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {formatDateID(tx.date, true)} · {tx.notes || '-'}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-mono font-semibold tabular-nums shrink-0 ${
                          tx.type === 'Pemasukan' ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {tx.type === 'Pemasukan' ? '+' : '-'}
                        {formatRupiah(tx.amount)}
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
