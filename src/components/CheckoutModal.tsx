import React, { useEffect, useState } from 'react';
import { Room, Tenant } from '../types';
import { formatDateID, getTodayISO } from '../utils/format';
import { ModalSheet } from './ui/ModalSheet';

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  tenant: Tenant | null;
  room: Room | null;
  onConfirm: (tenantId: string, checkoutDate: string, reason: string) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  open,
  onClose,
  tenant,
  room,
  onConfirm,
}) => {
  const [checkoutDate, setCheckoutDate] = useState(getTodayISO());
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (open) {
      setCheckoutDate(getTodayISO());
      setReason('');
    }
  }, [open]);

  if (!tenant || !room) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(tenant.id, checkoutDate, reason);
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="Kosongkan Kamar (Check-out)"
      subtitle={`Kamar ${room.number} · ${tenant.fullName}`}
      maxWidthClass="sm:max-w-md"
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
            form="checkout-form"
            className="min-h-[44px] px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-sm font-semibold text-white transition-colors whitespace-nowrap"
          >
            Arsipkan & Kosongkan
          </button>
        </div>
      }
    >
      <form id="checkout-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-900 space-y-1">
          <p className="font-semibold">Riwayat sewa akan diarsipkan</p>
          <p className="text-amber-800">
            Data penyewa <span className="font-semibold">{tenant.fullName}</span> (masuk{' '}
            {formatDateID(tenant.moveInDate, true)}) akan dipindahkan ke arsip riwayat check-out dan status Kamar{' '}
            <span className="font-semibold">{room.number}</span> berubah menjadi Kosong.
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Tanggal Keluar / Check-out
          </label>
          <input
            type="date"
            required
            value={checkoutDate}
            onChange={(e) => setCheckoutDate(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Alasan / Catatan Check-out (Opsional)
          </label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Contoh: Selesai masa studi / pindah kerja"
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
          />
        </div>
      </form>
    </ModalSheet>
  );
};
