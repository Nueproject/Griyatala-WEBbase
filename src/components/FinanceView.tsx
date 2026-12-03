import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Plus,
  Receipt,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { AppSettings, Room, Transaction } from '../types';
import {
  formatCompactRupiah,
  formatDateID,
  formatMonthLabelID,
  formatRupiah,
  getCurrentMonthKey,
  getMonthKey,
  shiftMonthKey,
} from '../utils/format';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { ModalSheet } from './ui/ModalSheet';

type FinanceTabMode = 'transaksi' | 'mutasi';
type TypeFilter = 'Semua' | 'Pemasukan' | 'Pengeluaran';

interface FinanceViewProps {
  transactions: Transaction[];
  rooms: Room[];
  settings: AppSettings;
  onOpenAddTransaction: () => void;
  onOpenEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (txId: string) => void;
  onUpdateInitialBalance: (amount: number, note: string) => void;
  onShowToast: (type: 'success' | 'error', message: string) => void;
}

export const FinanceView: React.FC<FinanceViewProps> = ({
  transactions,
  settings,
  onOpenAddTransaction,
  onOpenEditTransaction,
  onDeleteTransaction,
  onUpdateInitialBalance,
  onShowToast,
}) => {
  const currentMonth = getCurrentMonthKey();
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [tabMode, setTabMode] = useState<FinanceTabMode>('transaksi');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('Semua');
  const [hoveredMonthKey, setHoveredMonthKey] = useState<string | null>(null);

  // Initial Balance Modal State
  const [balanceModalOpen, setBalanceModalOpen] = useState(false);
  const [initAmountInput, setInitAmountInput] = useState('');
  const [initNoteInput, setInitNoteInput] = useState('');

  // Delete Transaction Confirm
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);

  // All-time Cash Balance
  const totalAllIncome = useMemo(
    () =>
      transactions
        .filter((t) => t.type === 'Pemasukan')
        .reduce((s, t) => s + t.amount, 0),
    [transactions]
  );
  const totalAllExpense = useMemo(
    () =>
      transactions
        .filter((t) => t.type === 'Pengeluaran')
        .reduce((s, t) => s + t.amount, 0),
    [transactions]
  );
  const currentBalance =
    settings.initialBalance + totalAllIncome - totalAllExpense;

  // Selected Month Stats
  const monthTransactions = useMemo(
    () =>
      transactions
        .filter((t) => getMonthKey(t.date) === selectedMonth)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [transactions, selectedMonth]
  );

  const monthIncome = useMemo(
    () =>
      monthTransactions
        .filter((t) => t.type === 'Pemasukan')
        .reduce((s, t) => s + t.amount, 0),
    [monthTransactions]
  );

  const monthExpense = useMemo(
    () =>
      monthTransactions
        .filter((t) => t.type === 'Pengeluaran')
        .reduce((s, t) => s + t.amount, 0),
    [monthTransactions]
  );

  const monthNetProfit = monthIncome - monthExpense;

  const filteredMonthTransactions = useMemo(() => {
    if (typeFilter === 'Semua') return monthTransactions;
    return monthTransactions.filter((t) => t.type === typeFilter);
  }, [monthTransactions, typeFilter]);

  // 6-Month Chart Data ending at currentMonth (or selectedMonth if further)
  const chartMonths = useMemo(() => {
    const anchor = selectedMonth > currentMonth ? selectedMonth : currentMonth;
    const keys: string[] = [];
    for (let i = -5; i <= 0; i++) {
      keys.push(shiftMonthKey(anchor, i));
    }
    return keys.map((key) => {
      const txs = transactions.filter((t) => getMonthKey(t.date) === key);
      const income = txs
        .filter((t) => t.type === 'Pemasukan')
        .reduce((s, t) => s + t.amount, 0);
      const expense = txs
        .filter((t) => t.type === 'Pengeluaran')
        .reduce((s, t) => s + t.amount, 0);
      return {
        key,
        shortLabel: formatMonthLabelID(key, true),
        fullLabel: formatMonthLabelID(key, false),
        income,
        expense,
        net: income - expense,
      };
    });
  }, [transactions, selectedMonth, currentMonth]);

  const maxChartValue = useMemo(() => {
    const maxVal = chartMonths.reduce(
      (max, m) => Math.max(max, m.income, m.expense),
      0
    );
    return maxVal > 0 ? maxVal : 1000000;
  }, [chartMonths]);

  // Chronological Running Balance Ledger (Mutasi Saldo)
  const runningLedger = useMemo(() => {
    const sortedAsc = [...transactions].sort((a, b) => {
      const dateCmp = a.date.localeCompare(b.date);
      if (dateCmp !== 0) return dateCmp;
      return a.id.localeCompare(b.id);
    });

    let running = settings.initialBalance;
    const entries = sortedAsc.map((tx) => {
      running = tx.type === 'Pemasukan' ? running + tx.amount : running - tx.amount;
      return {
        tx,
        balanceAfter: running,
      };
    });

    return entries.reverse();
  }, [transactions, settings.initialBalance]);

  const openBalanceModal = () => {
    setInitAmountInput(String(settings.initialBalance));
    setInitNoteInput(settings.initialBalanceNote || 'Saldo awal kas kos');
    setBalanceModalOpen(true);
  };

  const handleSaveBalance = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(initAmountInput) || 0;
    onUpdateInitialBalance(val, initNoteInput);
    setBalanceModalOpen(false);
    onShowToast('success', 'Saldo awal kas berhasil diperbarui.');
  };

  const activeTooltipMonth =
    chartMonths.find((m) => m.key === (hoveredMonthKey ?? selectedMonth)) ||
    chartMonths[chartMonths.length - 1];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Keuangan & Saldo Kas
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Rekap pendapatan, pengeluaran, laba bersih, dan mutasi kas bulanan
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAddTransaction}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-xs sm:text-sm font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Catat Transaksi
        </button>
      </div>

      {/* Saldo Kas Berjalan Card */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">
              Saldo Kas Berjalan Saat Ini
            </p>
            <p className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums mt-0.5 truncate">
              {formatRupiah(currentBalance)}
            </p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              Saldo Awal {formatRupiah(settings.initialBalance)} · Akumulasi Masuk{' '}
              <span className="text-emerald-700 font-medium">
                +{formatCompactRupiah(totalAllIncome)}
              </span>{' '}
              · Keluar{' '}
              <span className="text-red-700 font-medium">
                -{formatCompactRupiah(totalAllExpense)}
              </span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openBalanceModal}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Edit3 className="w-4 h-4 text-slate-500" />
          Atur Saldo Awal
        </button>
      </section>

      {/* Month Switcher + Monthly Summary */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-2 bg-white rounded-2xl border border-slate-200 px-3 py-2">
          <button
            type="button"
            onClick={() => setSelectedMonth(shiftMonthKey(selectedMonth, -1))}
            aria-label="Bulan sebelumnya"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5">
            <span className="text-sm sm:text-base font-bold text-slate-900">
              {formatMonthLabelID(selectedMonth)}
            </span>
            {selectedMonth !== currentMonth && (
              <button
                type="button"
                onClick={() => setSelectedMonth(currentMonth)}
                className="text-xs font-semibold text-teal-700 hover:underline px-2 py-1"
              >
                Bulan Ini
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSelectedMonth(shiftMonthKey(selectedMonth, 1))}
            aria-label="Bulan berikutnya"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">Total Pendapatan</p>
              <ArrowUpRight className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-lg sm:text-xl font-bold text-emerald-700 font-mono tabular-nums mt-1">
              {formatRupiah(monthIncome)}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">Total Pengeluaran</p>
              <ArrowDownRight className="w-4 h-4 text-red-600" />
            </div>
            <p className="text-lg sm:text-xl font-bold text-red-700 font-mono tabular-nums mt-1">
              {formatRupiah(monthExpense)}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">Laba Bersih Bulanan</p>
              <TrendingUp className="w-4 h-4 text-teal-700" />
            </div>
            <p
              className={`text-lg sm:text-xl font-bold font-mono tabular-nums mt-1 ${
                monthNetProfit >= 0 ? 'text-slate-900' : 'text-red-700'
              }`}
            >
              {formatRupiah(monthNetProfit)}
            </p>
          </div>
        </div>
      </section>

      {/* 6-Month Interactive SVG Chart */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Grafik Rekap 6 Bulan Terakhir
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ketuk bulan pada grafik untuk melihat detail bulan tersebut
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-teal-700 inline-block" />
              Pemasukan
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-rose-500 inline-block" />
              Pengeluaran
            </span>
          </div>
        </div>

        {/* Selected / Hovered Month Breakdown Strip */}
        {activeTooltipMonth && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
            <span className="font-bold text-slate-900">
              {activeTooltipMonth.fullLabel}
            </span>
            <span className="text-emerald-700 font-mono tabular-nums">
              Masuk: {formatRupiah(activeTooltipMonth.income)}
            </span>
            <span className="text-red-700 font-mono tabular-nums">
              Keluar: {formatRupiah(activeTooltipMonth.expense)}
            </span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                activeTooltipMonth.net >= 0 ? 'text-teal-800' : 'text-red-700'
              }`}
            >
              Laba Bersih: {formatRupiah(activeTooltipMonth.net)}
            </span>
          </div>
        )}

        {/* Bar Chart Grid */}
        <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end pt-3">
          {chartMonths.map((m) => {
            const incomePct = Math.round((m.income / maxChartValue) * 100);
            const expensePct = Math.round((m.expense / maxChartValue) * 100);
            const isSelected = m.key === selectedMonth;

            return (
              <button
                key={m.key}
                type="button"
                onClick={() => setSelectedMonth(m.key)}
                onMouseEnter={() => setHoveredMonthKey(m.key)}
                onMouseLeave={() => setHoveredMonthKey(null)}
                className={`group flex flex-col items-center gap-2 p-1.5 rounded-xl transition-colors ${
                  isSelected ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <div className="w-full h-36 sm:h-44 flex items-end justify-center gap-1 sm:gap-1.5 px-1 border-b border-slate-100 pb-1">
                  <div
                    className="w-3 sm:w-5 rounded-t-md bg-teal-700 transition-all duration-200"
                    style={{
                      height: `${m.income > 0 ? Math.max(incomePct, 6) : 2}%`,
                      opacity: m.income > 0 ? 1 : 0.2,
                    }}
                    title={`Pemasukan ${m.shortLabel}: ${formatRupiah(m.income)}`}
                  />
                  <div
                    className="w-3 sm:w-5 rounded-t-md bg-rose-500 transition-all duration-200"
                    style={{
                      height: `${m.expense > 0 ? Math.max(expensePct, 6) : 2}%`,
                      opacity: m.expense > 0 ? 1 : 0.2,
                    }}
                    title={`Pengeluaran ${m.shortLabel}: ${formatRupiah(m.expense)}`}
                  />
                </div>
                <div className="text-center">
                  <span
                    className={`block text-[11px] sm:text-xs font-semibold ${
                      isSelected ? 'text-teal-800' : 'text-slate-600'
                    }`}
                  >
                    {m.shortLabel.split(' ')[0]}
                  </span>
                  <span className="block text-[10px] font-mono text-slate-400 tabular-nums">
                    {m.net >= 0 ? '+' : ''}
                    {formatCompactRupiah(m.net).replace('Rp ', '')}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Transactions & Balance Ledger Switch */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 self-start">
            <button
              type="button"
              onClick={() => setTabMode('transaksi')}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                tabMode === 'transaksi'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Transaksi {formatMonthLabelID(selectedMonth, true)} (
              {monthTransactions.length})
            </button>
            <button
              type="button"
              onClick={() => setTabMode('mutasi')}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                tabMode === 'mutasi'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Riwayat Mutasi Saldo ({runningLedger.length})
            </button>
          </div>

          {tabMode === 'transaksi' && (
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 self-start">
              {(['Semua', 'Pemasukan', 'Pengeluaran'] as TypeFilter[]).map(
                (item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTypeFilter(item)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      typeFilter === item
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item}
                  </button>
                )
              )}
            </div>
          )}
        </div>

        {tabMode === 'transaksi' ? (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            {filteredMonthTransactions.length === 0 ? (
              <div className="p-8 text-center">
                <Receipt className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-900">
                  Belum ada transaksi pada {formatMonthLabelID(selectedMonth)}
                </p>
                <p className="text-xs text-slate-500 mt-1 mb-4">
                  Catat pemasukan sewa atau pengeluaran operasional kos di bulan ini.
                </p>
                <button
                  type="button"
                  onClick={onOpenAddTransaction}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  Catat Transaksi
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredMonthTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-4 sm:px-5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          tx.type === 'Pemasukan'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {tx.type === 'Pemasukan' ? (
                          <ArrowUpRight className="w-5 h-5" />
                        ) : (
                          <ArrowDownRight className="w-5 h-5" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-slate-900">
                            {tx.category}
                          </span>
                          {tx.roomNumber && (
                            <>
                              <span className="text-slate-300" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-xs font-semibold text-teal-800">
                                Kamar {tx.roomNumber}
                              </span>
                            </>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          {formatDateID(tx.date, true)}
                          {tx.notes ? ` · ${tx.notes}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-sm font-mono font-bold tabular-nums ${
                          tx.type === 'Pemasukan' ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {tx.type === 'Pemasukan' ? '+' : '-'}
                        {formatRupiah(tx.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenEditTransaction(tx)}
                        aria-label="Edit transaksi"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingTx(tx)}
                        aria-label="Hapus transaksi"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Riwayat Mutasi Saldo */
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="divide-y divide-slate-100">
              {runningLedger.map(({ tx, balanceAfter }) => (
                <div
                  key={tx.id}
                  className="p-4 sm:px-5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                      {tx.category}
                      {tx.roomNumber ? ` · Kamar ${tx.roomNumber}` : ''}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {formatDateID(tx.date, true)}
                      {tx.notes ? ` · ${tx.notes}` : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-xs sm:text-sm font-mono font-bold tabular-nums ${
                        tx.type === 'Pemasukan' ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {tx.type === 'Pemasukan' ? '+' : '-'}
                      {formatRupiah(tx.amount)}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 tabular-nums mt-0.5">
                      Saldo: {formatRupiah(balanceAfter)}
                    </p>
                  </div>
                </div>
              ))}

              {/* Saldo Awal Base Row */}
              <div className="p-4 sm:px-5 bg-slate-50/70 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-slate-800">
                    Saldo Awal Kas
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {settings.initialBalanceNote || 'Saldo pembuka rekening kos'}
                  </p>
                </div>
                <p className="text-xs sm:text-sm font-mono font-bold text-slate-900 tabular-nums shrink-0">
                  {formatRupiah(settings.initialBalance)}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Initial Balance Modal */}
      <ModalSheet
        open={balanceModalOpen}
        onClose={() => setBalanceModalOpen(false)}
        title="Atur Saldo Awal Kas"
        subtitle="Saldo awal menjadi dasar perhitungan saldo berjalan"
        maxWidthClass="sm:max-w-md"
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setBalanceModalOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              form="balance-form"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-sm font-semibold text-white"
            >
              Simpan Saldo Awal
            </button>
          </div>
        }
      >
        <form id="balance-form" onSubmit={handleSaveBalance} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nominal Saldo Awal (Rp)
            </label>
            <input
              type="number"
              step="1000"
              required
              value={initAmountInput}
              onChange={(e) => setInitAmountInput(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Keterangan Saldo Awal
            </label>
            <input
              type="text"
              value={initNoteInput}
              onChange={(e) => setInitNoteInput(e.target.value)}
              placeholder="Contoh: Saldo awal kas rekening BCA"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
            />
          </div>
        </form>
      </ModalSheet>

      {/* Delete Transaction Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingTx)}
        onClose={() => setDeletingTx(null)}
        onConfirm={() => {
          if (!deletingTx) return;
          onDeleteTransaction(deletingTx.id);
          onShowToast('success', 'Transaksi berhasil dihapus.');
          setDeletingTx(null);
        }}
        title="Hapus Transaksi Ini?"
        description={`Transaksi "${deletingTx?.category ?? ''}" sebesar ${formatRupiah(
          deletingTx?.amount ?? 0
        )} akan dihapus dan saldo kas berjalan akan dihitung ulang otomatis.`}
        confirmLabel="Hapus Transaksi"
        danger
      />
    </div>
  );
};
