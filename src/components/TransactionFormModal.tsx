import React, { useEffect, useState } from 'react';
import {
  Room,
  Transaction,
  TransactionCategory,
  TransactionType,
} from '../types';
import {
  EXPENSE_CATEGORIES,
  getTodayISO,
  INCOME_CATEGORIES,
} from '../utils/format';
import { ModalSheet } from './ui/ModalSheet';

interface TransactionFormModalProps {
  open: boolean;
  onClose: () => void;
  editingTransaction: Transaction | null;
  rooms: Room[];
  onSave: (
    input: Omit<Transaction, 'id' | 'createdAt'>,
    existingId?: string
  ) => void;
}

export const TransactionFormModal: React.FC<TransactionFormModalProps> = ({
  open,
  onClose,
  editingTransaction,
  rooms,
  onSave,
}) => {
  const [type, setType] = useState<TransactionType>('Pemasukan');
  const [category, setCategory] = useState<TransactionCategory>('Sewa Kamar');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [roomId, setRoomId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingTransaction) {
      setType(editingTransaction.type);
      setCategory(editingTransaction.category);
      setAmount(String(editingTransaction.amount));
      setDate(editingTransaction.date);
      setRoomId(editingTransaction.roomId || '');
      setNotes(editingTransaction.notes || '');
    } else {
      setType('Pengeluaran');
      setCategory('Listrik / Token');
      setAmount('');
      setDate(getTodayISO());
      setRoomId('');
      setNotes('');
    }
  }, [open, editingTransaction]);

  const categories =
    type === 'Pemasukan' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const nextList =
      nextType === 'Pemasukan' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    setCategory(nextList[0]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const numAmount = Number(amount) || 0;
    if (numAmount <= 0) {
      setError('Nominal transaksi harus lebih dari Rp 0.');
      return;
    }

    onSave(
      {
        type,
        category,
        amount: numAmount,
        date,
        roomId: roomId || undefined,
        notes,
      },
      editingTransaction?.id
    );
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={editingTransaction ? 'Edit Transaksi' : 'Catat Transaksi Keuangan'}
      subtitle="Pemasukan atau pengeluaran kas kos"
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Batal
          </button>
          <button
            type="submit"
            form="transaction-form"
            className="min-h-[44px] px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-sm font-semibold text-white transition-colors"
          >
            {editingTransaction ? 'Simpan Perubahan' : 'Simpan Transaksi'}
          </button>
        </div>
      }
    >
      <form id="transaction-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 font-medium">
            {error}
          </div>
        )}

        {/* Segmented Type Selector */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Jenis Transaksi
          </label>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => handleTypeChange('Pemasukan')}
              className={`min-h-[42px] rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                type === 'Pemasukan'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pemasukan
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('Pengeluaran')}
              className={`min-h-[42px] rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                type === 'Pengeluaran'
                  ? 'bg-white text-red-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pengeluaran
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kategori
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TransactionCategory)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tanggal Transaksi
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nominal (Rp) <span className="text-red-600">*</span>
            </label>
            <input
              type="number"
              min="100"
              step="500"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Contoh: 250000"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kamar Terkait (Opsional)
            </label>
            <select
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
            >
              <option value="">Umum / Seluruh Kos</option>
              {rooms
                .slice()
                .sort((a, b) => a.number.localeCompare(b.number))
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    Kamar {r.number} ({r.floor})
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Catatan / Keterangan
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Beli token listrik pompa air, perbaikan keran, dll."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
          />
        </div>
      </form>
    </ModalSheet>
  );
};
