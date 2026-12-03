import React, { useEffect, useState } from 'react';
import { Room, Tenant } from '../types';
import { addMonthsISO, formatDateID, formatRupiah, getTodayISO } from '../utils/format';
import { ModalSheet } from './ui/ModalSheet';

interface MarkPaidModalProps {
  open: boolean;
  onClose: () => void;
  tenant: Tenant | null;
  room: Room | null;
  onConfirm: (params: {
    tenantId: string;
    amount: number;
    date: string;
    nextDueDate: string;
    notes: string;
  }) => void;
}

export const MarkPaidModal: React.FC<MarkPaidModalProps> = ({
  open,
  onClose,
  tenant,
  room,
  onConfirm,
}) => {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [nextDueDate, setNextDueDate] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (open && tenant) {
      const defaultRate = room?.monthlyRate ?? 0;
      setAmount(String(defaultRate));
      setDate(getTodayISO());
      setNextDueDate(addMonthsISO(tenant.nextDueDate, 1));
      setNotes(`Sewa kamar ${room?.number ?? ''} a.n. ${tenant.fullName}`.trim());
    }
  }, [open, tenant, room]);

  if (!tenant) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount) || 0;
    if (numAmount <= 0) return;
    onConfirm({
      tenantId: tenant.id,
      amount: numAmount,
      date,
      nextDueDate,
      notes,
    });
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="Konfirmasi Pembayaran Sewa"
      subtitle={`${tenant.fullName} · Kamar ${room?.number ?? '-'}`}
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="submit"
            form="mark-paid-form"
            className="min-h-[44px] px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-sm font-semibold text-white transition-colors whitespace-nowrap"
          >
            Simpan & Tandai Lunas
          </button>
        </div>
      }
    >
      <form id="mark-paid-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-100 text-xs sm:text-sm text-teal-900 space-y-1">
          <p className="font-semibold">Otomatisasi Keuangan & Siklus Sewa</p>
          <p className="text-teal-800">
            Menandai lunas akan otomatis mencatat pemasukan sebesar{' '}
            <span className="font-mono font-semibold tabular-nums">
              {formatRupiah(Number(amount) || 0)}
            </span>{' '}
            ke buku kas dan memajukan jatuh tempo ke{' '}
            <span className="font-semibold">{formatDateID(nextDueDate)}</span>.
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Nominal Pembayaran (Rp)
          </label>
          <input
            type="number"
            min="1000"
            step="1000"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tanggal Bayar
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Jatuh Tempo Berikutnya
            </label>
            <input
              type="date"
              required
              value={nextDueDate}
              onChange={(e) => setNextDueDate(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Catatan Transaksi
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Transfer BCA bulan ini"
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
          />
        </div>
      </form>
    </ModalSheet>
  );
};
