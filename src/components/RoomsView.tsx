import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  DoorOpen,
  Edit3,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { AppSettings, Room, RoomStatus, Tenant } from '../types';
import {
  buildWhatsAppUrl,
  computeTenantDueInfo,
  formatDateID,
  formatRupiah,
  getTodayISO,
  renderReminderMessage,
} from '../utils/format';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { ModalSheet } from './ui/ModalSheet';

type RoomFilter = 'Semua' | 'Kosong' | 'Terisi' | 'Perbaikan' | 'Jatuh Tempo';

interface RoomsViewProps {
  rooms: Room[];
  tenants: Tenant[];
  settings: AppSettings;
  onSaveRoom: (
    input: Omit<Room, 'id' | 'updatedAt'>,
    existingId?: string
  ) => { ok: boolean; error?: string };
  onDeleteRoom: (roomId: string) => { ok: boolean; error?: string };
  onOpenAddTenantForRoom: (roomId: string) => void;
  onOpenCheckout: (tenant: Tenant, room: Room) => void;
  onOpenMarkPaid: (tenant: Tenant, room: Room) => void;
  onSelectTenantDetail: (tenant: Tenant) => void;
  onShowToast: (type: 'success' | 'error', message: string) => void;
}

export const RoomsView: React.FC<RoomsViewProps> = ({
  rooms,
  tenants,
  settings,
  onSaveRoom,
  onDeleteRoom,
  onOpenAddTenantForRoom,
  onOpenCheckout,
  onOpenMarkPaid,
  onSelectTenantDetail,
  onShowToast,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<RoomFilter>('Semua');

  // Room Form State
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [roomNumber, setRoomNumber] = useState('');
  const [roomFloor, setRoomFloor] = useState('Lantai 1');
  const [roomRate, setRoomRate] = useState('1500000');
  const [roomStatus, setRoomStatus] = useState<RoomStatus>('Kosong');
  const [roomFacilities, setRoomFacilities] = useState('');
  const [formError, setFormError] = useState('');

  // Delete Confirmation State
  const [deletingRoom, setDeletingRoom] = useState<Room | null>(null);

  const todayISO = getTodayISO();

  const roomDetails = useMemo(() => {
    return rooms.map((room) => {
      const tenant = tenants.find((t) => t.roomId === room.id) || null;
      const due = tenant ? computeTenantDueInfo(tenant, todayISO) : null;
      return { room, tenant, due };
    });
  }, [rooms, tenants, todayISO]);

  const counts = useMemo(() => {
    return {
      Semua: roomDetails.length,
      Kosong: roomDetails.filter((d) => d.room.status === 'Kosong').length,
      Terisi: roomDetails.filter((d) => d.room.status === 'Terisi').length,
      Perbaikan: roomDetails.filter((d) => d.room.status === 'Perbaikan').length,
      'Jatuh Tempo': roomDetails.filter((d) => d.due?.isUrgent).length,
    };
  }, [roomDetails]);

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roomDetails
      .filter(({ room, tenant, due }) => {
        if (filter === 'Kosong' && room.status !== 'Kosong') return false;
        if (filter === 'Terisi' && room.status !== 'Terisi') return false;
        if (filter === 'Perbaikan' && room.status !== 'Perbaikan') return false;
        if (filter === 'Jatuh Tempo' && !due?.isUrgent) return false;

        if (!q) return true;
        return (
          room.number.toLowerCase().includes(q) ||
          room.floor.toLowerCase().includes(q) ||
          room.facilities.toLowerCase().includes(q) ||
          (tenant?.fullName.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => a.room.number.localeCompare(b.room.number));
  }, [roomDetails, filter, search]);

  const openAddRoom = () => {
    setEditingRoom(null);
    setRoomNumber('');
    setRoomFloor('Lantai 1');
    setRoomRate('1500000');
    setRoomStatus('Kosong');
    setRoomFacilities('AC, Kamar Mandi Dalam, Kasur, Lemari, Wi-Fi');
    setFormError('');
    setRoomModalOpen(true);
  };

  const openEditRoom = (room: Room) => {
    setEditingRoom(room);
    setRoomNumber(room.number);
    setRoomFloor(room.floor);
    setRoomRate(String(room.monthlyRate));
    setRoomStatus(room.status);
    setRoomFacilities(room.facilities);
    setFormError('');
    setRoomModalOpen(true);
  };

  const handleSaveRoom = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!roomNumber.trim()) {
      setFormError('Nomor/nama kamar wajib diisi.');
      return;
    }
    const rateNum = Number(roomRate) || 0;
    if (rateNum <= 0) {
      setFormError('Tarif sewa bulanan harus lebih dari Rp 0.');
      return;
    }
    const res = onSaveRoom(
      {
        number: roomNumber,
        floor: roomFloor || 'Lantai 1',
        monthlyRate: rateNum,
        status: roomStatus,
        facilities: roomFacilities,
      },
      editingRoom?.id
    );

    if (!res.ok) {
      setFormError(res.error || 'Gagal menyimpan data kamar.');
      return;
    }

    setRoomModalOpen(false);
    onShowToast(
      'success',
      editingRoom ? `Kamar ${roomNumber} diperbarui.` : `Kamar ${roomNumber} berhasil ditambahkan.`
    );
  };

  const handleConfirmDeleteRoom = () => {
    if (!deletingRoom) return;
    const res = onDeleteRoom(deletingRoom.id);
    if (!res.ok) {
      onShowToast('error', res.error || 'Kamar gagal dihapus.');
    } else {
      onShowToast('success', `Kamar ${deletingRoom.number} berhasil dihapus.`);
    }
    setDeletingRoom(null);
  };

  const filters: RoomFilter[] = ['Semua', 'Kosong', 'Terisi', 'Jatuh Tempo', 'Perbaikan'];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Manajemen Kamar
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {counts.Terisi} terisi · {counts.Kosong} kosong · {counts.Perbaikan} perbaikan
          </p>
        </div>
        <button
          type="button"
          onClick={openAddRoom}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-xs sm:text-sm font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Kamar
        </button>
      </div>

      {/* Search & Filter Segmented Bar */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor kamar, lantai, fasilitas, atau nama penyewa..."
            className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70">
            {filters.map((item) => {
              const active = filter === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFilter(item)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item}{' '}
                  <span className="tabular-nums text-slate-400 ml-0.5">
                    ({counts[item]})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Room Cards Grid */}
      {filteredRooms.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
          <DoorOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-900">
            {rooms.length === 0
              ? 'Belum ada data kamar'
              : 'Tidak ada kamar yang cocok dengan filter'}
          </p>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            {rooms.length === 0
              ? 'Mulai dengan menambahkan kamar pertama di Kos Griyatala.'
              : 'Ubah kata kunci pencarian atau pilih filter status lainnya.'}
          </p>
          {rooms.length === 0 && (
            <button
              type="button"
              onClick={openAddRoom}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-xs font-semibold text-white inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Tambah Kamar Pertama
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredRooms.map(({ room, tenant, due }) => {
            const waMessage =
              tenant && due
                ? renderReminderMessage({
                    template: settings.waTemplate,
                    tenantName: tenant.fullName,
                    roomNumber: room.number,
                    amount: room.monthlyRate,
                    dueDateISO: tenant.nextDueDate,
                    kosName: settings.kosName,
                    paymentInfo: settings.paymentInfo,
                    dueStatusText: due.shortLabel,
                  })
                : '';
            const waUrl = tenant ? buildWhatsAppUrl(tenant.phone, waMessage) : '#';

            return (
              <article
                key={room.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                {/* Top section: Number + status + Edit/Delete */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span>{room.floor}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            room.status === 'Terisi'
                              ? 'text-teal-700'
                              : room.status === 'Kosong'
                                ? 'text-amber-700'
                                : 'text-slate-600'
                          }`}
                        >
                          {room.status === 'Perbaikan' && <Wrench className="w-3 h-3" />}
                          {room.status}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                        Kamar {room.number}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditRoom(room)}
                        aria-label={`Edit kamar ${room.number}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingRoom(room)}
                        aria-label={`Hapus kamar ${room.number}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Rate & Facilities */}
                  <div>
                    <p className="text-base font-bold font-mono tabular-nums text-slate-900">
                      {formatRupiah(room.monthlyRate)}
                      <span className="text-xs font-sans font-normal text-slate-500">
                        {' '}
                        / bulan
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
                      {room.facilities || 'Belum ada catatan fasilitas.'}
                    </p>
                  </div>

                  {/* Tenant Info (when occupied) */}
                  {room.status === 'Terisi' && tenant && due && (
                    <div className="pt-3 border-t border-slate-100 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectTenantDetail(tenant)}
                          className="text-sm font-semibold text-slate-900 hover:text-teal-700 text-left truncate"
                        >
                          {tenant.fullName}
                        </button>
                        <span className="text-xs text-slate-500 tabular-nums shrink-0">
                          Tempo {formatDateID(tenant.nextDueDate, true)}
                        </span>
                      </div>
                      <p
                        className={`text-xs font-semibold flex items-center gap-1.5 tabular-nums ${
                          due.urgency === 'terlambat' || due.urgency === 'hari_ini'
                            ? 'text-red-700'
                            : due.urgency === 'menjelang' || due.urgency === 'belum_lunas'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {due.isUrgent ? (
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        )}
                        {due.shortLabel}
                      </p>
                    </div>
                  )}
                </div>

                {/* Action Footer */}
                <div className="pt-2 border-t border-slate-100 flex items-center gap-2 flex-wrap">
                  {room.status === 'Kosong' && (
                    <button
                      type="button"
                      onClick={() => onOpenAddTenantForRoom(room.id)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <UserPlus className="w-4 h-4" />
                      Tambah Penyewa
                    </button>
                  )}

                  {room.status === 'Terisi' && tenant && (
                    <>
                      {due?.needsPaymentAction && (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenMarkPaid(tenant, room)}
                            className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            Tandai Lunas
                          </button>
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[44px] px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                          >
                            <MessageCircle className="w-4 h-4" />
                            WA
                          </a>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenCheckout(tenant, room)}
                        className={`${
                          due?.needsPaymentAction ? '' : 'w-full'
                        } min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-amber-50 hover:border-amber-200 text-xs font-semibold text-slate-700 hover:text-amber-800 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap`}
                      >
                        <DoorOpen className="w-4 h-4" />
                        Kosongkan Kamar
                      </button>
                    </>
                  )}

                  {room.status === 'Perbaikan' && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = onSaveRoom(
                          {
                            number: room.number,
                            floor: room.floor,
                            monthlyRate: room.monthlyRate,
                            status: 'Kosong',
                            facilities: room.facilities,
                          },
                          room.id
                        );
                        if (res.ok) {
                          onShowToast('success', `Kamar ${room.number} siap disewakan (Kosong).`);
                        }
                      }}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-4 h-4 text-teal-700" />
                      Selesai Perbaikan (Set Kosong)
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Add / Edit Room */}
      <ModalSheet
        open={roomModalOpen}
        onClose={() => setRoomModalOpen(false)}
        title={editingRoom ? `Edit Kamar ${editingRoom.number}` : 'Tambah Kamar Baru'}
        subtitle="Atur nomor kamar, tarif bulanan, status, dan fasilitas"
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setRoomModalOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              form="room-form"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-sm font-semibold text-white transition-colors"
            >
              {editingRoom ? 'Simpan Perubahan' : 'Simpan Kamar'}
            </button>
          </div>
        }
      >
        <form id="room-form" onSubmit={handleSaveRoom} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 font-medium">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama / Nomor Kamar <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                placeholder="Contoh: A-05 atau 101"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Lantai / Area
              </label>
              <input
                type="text"
                value={roomFloor}
                onChange={(e) => setRoomFloor(e.target.value)}
                placeholder="Contoh: Lantai 1 / Paviliun"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tarif Sewa Bulanan (Rp) <span className="text-red-600">*</span>
              </label>
              <input
                type="number"
                min="10000"
                step="50000"
                required
                value={roomRate}
                onChange={(e) => setRoomRate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Status Kamar
              </label>
              <select
                value={roomStatus}
                onChange={(e) => setRoomStatus(e.target.value as RoomStatus)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
              >
                <option value="Kosong">Kosong</option>
                <option value="Terisi">Terisi</option>
                <option value="Perbaikan">Perbaikan</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Catatan Fasilitas Kamar
            </label>
            <textarea
              rows={3}
              value={roomFacilities}
              onChange={(e) => setRoomFacilities(e.target.value)}
              placeholder="AC, Kamar Mandi Dalam, Kasur Springbed, Lemari, Wi-Fi..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
            />
          </div>
        </form>
      </ModalSheet>

      {/* Delete Room Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingRoom)}
        onClose={() => setDeletingRoom(null)}
        onConfirm={handleConfirmDeleteRoom}
        title={`Hapus Kamar ${deletingRoom?.number ?? ''}?`}
        description="Data kamar akan dihapus permanen dari daftar. Jika kamar masih ditempati penyewa aktif, harap kosongkan kamar terlebih dahulu."
        confirmLabel="Hapus Kamar"
        danger
      />
    </div>
  );
};
