import React, { useEffect, useState } from 'react';
import { PaymentStatus, Room, Tenant } from '../types';
import {
  addMonthsISO,
  formatPhoneDisplay,
  formatRupiah,
  getTodayISO,
  normalizeWhatsAppNumber,
} from '../utils/format';
import { ModalSheet } from './ui/ModalSheet';

interface TenantFormModalProps {
  open: boolean;
  onClose: () => void;
  editingTenant: Tenant | null;
  preselectedRoomId?: string | null;
  rooms: Room[];
  tenants: Tenant[];
  onSave: (
    input: Omit<Tenant, 'id' | 'createdAt'>,
    existingId?: string
  ) => { ok: boolean; error?: string };
}

export const TenantFormModal: React.FC<TenantFormModalProps> = ({
  open,
  onClose,
  editingTenant,
  preselectedRoomId,
  rooms,
  tenants,
  onSave,
}) => {
  const [fullName, setFullName] = useState('');
  const [nik, setNik] = useState('');
  const [phone, setPhone] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [roomId, setRoomId] = useState('');
  const [moveInDate, setMoveInDate] = useState(getTodayISO());
  const [nextDueDate, setNextDueDate] = useState(addMonthsISO(getTodayISO(), 1));
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('Belum Bayar');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  // Available rooms: rooms with status Kosong (or Perbaikan if forced, prefer Kosong), plus current room if editing
  const selectableRooms = rooms.filter((r) => {
    if (editingTenant && r.id === editingTenant.roomId) return true;
    if (preselectedRoomId && r.id === preselectedRoomId) return true;
    const isOccupied = tenants.some((t) => t.roomId === r.id);
    return !isOccupied && r.status !== 'Perbaikan';
  });

  useEffect(() => {
    if (!open) return;
    setError('');

    if (editingTenant) {
      setFullName(editingTenant.fullName);
      setNik(editingTenant.nik);
      setPhone(editingTenant.phone);
      setEmergencyContactName(editingTenant.emergencyContactName);
      setEmergencyContactPhone(editingTenant.emergencyContactPhone);
      setRoomId(editingTenant.roomId);
      setMoveInDate(editingTenant.moveInDate);
      setNextDueDate(editingTenant.nextDueDate);
      setPaymentStatus(editingTenant.paymentStatus);
      setNotes(editingTenant.notes || '');
    } else {
      const today = getTodayISO();
      const firstEmpty =
        preselectedRoomId ||
        rooms.find(
          (r) => r.status === 'Kosong' && !tenants.some((t) => t.roomId === r.id)
        )?.id ||
        '';
      setFullName('');
      setNik('');
      setPhone('');
      setEmergencyContactName('');
      setEmergencyContactPhone('');
      setRoomId(firstEmpty);
      setMoveInDate(today);
      setNextDueDate(addMonthsISO(today, 1));
      setPaymentStatus('Lunas');
      setNotes('');
    }
  }, [open, editingTenant, preselectedRoomId, rooms, tenants]);

  const normalizedPhonePreview = normalizeWhatsAppNumber(phone);
  const normalizedEmergencyPreview = normalizeWhatsAppNumber(emergencyContactPhone);

  const handleMoveInChange = (val: string) => {
    setMoveInDate(val);
    if (!editingTenant && val) {
      setNextDueDate(addMonthsISO(val, 1));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!fullName.trim()) {
      setError('Nama lengkap penyewa wajib diisi.');
      return;
    }
    if (!roomId) {
      setError('Silakan pilih kamar yang ditempati.');
      return;
    }
    if (!normalizedPhonePreview || normalizedPhonePreview.length < 10) {
      setError('Masukkan nomor HP / WhatsApp yang valid.');
      return;
    }

    const res = onSave(
      {
        fullName,
        nik,
        phone: normalizedPhonePreview,
        emergencyContactName,
        emergencyContactPhone: normalizedEmergencyPreview,
        roomId,
        moveInDate,
        nextDueDate,
        paymentStatus,
        notes,
      },
      editingTenant?.id
    );

    if (!res.ok) {
      setError(res.error || 'Gagal menyimpan data penyewa.');
      return;
    }
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={editingTenant ? 'Edit Data Penyewa' : 'Tambah Penyewa Baru'}
      subtitle={
        editingTenant
          ? `Perbarui data ${editingTenant.fullName}`
          : 'Lengkapi identitas penyewa & siklus tagihan'
      }
      maxWidthClass="sm:max-w-xl"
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
            form="tenant-form"
            className="min-h-[44px] px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-sm font-semibold text-white transition-colors whitespace-nowrap"
          >
            {editingTenant ? 'Simpan Perubahan' : 'Simpan Penyewa'}
          </button>
        </div>
      }
    >
      <form id="tenant-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 font-medium">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Nama Lengkap <span className="text-red-600">*</span>
          </label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Contoh: Dimas Pratama Wijaya"
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nomor KTP / NIK
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={16}
              value={nik}
              onChange={(e) => setNik(e.target.value.replace(/\D/g, ''))}
              placeholder="16 digit NIK"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nomor HP / WhatsApp <span className="text-red-600">*</span>
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="081234567890"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
            />
            {phone.trim() && (
              <p className="mt-1 text-xs text-teal-700 font-mono tabular-nums">
                Format WA: {normalizedPhonePreview || '-'} ({formatPhoneDisplay(normalizedPhonePreview)})
              </p>
            )}
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100">
          <p className="text-xs font-semibold text-slate-900 mb-2.5">
            Kontak Darurat (Keluarga / Wali)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Kontak Darurat
              </label>
              <input
                type="text"
                value={emergencyContactName}
                onChange={(e) => setEmergencyContactName(e.target.value)}
                placeholder="Contoh: Ibu Sri Wahyuni (Ibu)"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nomor HP Darurat
              </label>
              <input
                type="tel"
                value={emergencyContactPhone}
                onChange={(e) => setEmergencyContactPhone(e.target.value)}
                placeholder="0813xxxxxxxx"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
              />
              {emergencyContactPhone.trim() && (
                <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                  Format WA: {normalizedEmergencyPreview}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kamar yang Ditempati <span className="text-red-600">*</span>
            </label>
            {selectableRooms.length === 0 ? (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                Tidak ada kamar kosong yang tersedia. Tambahkan kamar baru atau kosongkan kamar yang terisi terlebih dahulu.
              </div>
            ) : (
              <select
                required
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
              >
                <option value="">-- Pilih Kamar --</option>
                {selectableRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    Kamar {r.number} ({r.floor}) — {formatRupiah(r.monthlyRate)}/bln
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tanggal Masuk
              </label>
              <input
                type="date"
                required
                value={moveInDate}
                onChange={(e) => handleMoveInChange(e.target.value)}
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

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Status Bayar Bulan Ini
              </label>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
              >
                <option value="Lunas">Lunas</option>
                <option value="Belum Bayar">Belum Bayar</option>
                <option value="Jatuh Tempo">Jatuh Tempo</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Catatan Tambahan (Opsional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Pekerjaan, kendaraan, atau kesepakatan khusus"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
            />
          </div>
        </div>
      </form>
    </ModalSheet>
  );
};
