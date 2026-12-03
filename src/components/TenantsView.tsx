import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  DoorOpen,
  Edit3,
  History,
  MessageCircle,
  Phone,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { AppSettings, CheckoutArchive, Room, Tenant } from '../types';
import {
  buildWhatsAppUrl,
  computeTenantDueInfo,
  formatDateID,
  formatPhoneDisplay,
  formatRupiah,
  getTodayISO,
  renderReminderMessage,
} from '../utils/format';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { ModalSheet } from './ui/ModalSheet';

type TenantSubTab = 'aktif' | 'arsip';
type TenantFilter = 'Semua' | 'Jatuh Tempo' | 'Belum Bayar' | 'Lunas';

interface TenantsViewProps {
  tenants: Tenant[];
  rooms: Room[];
  checkoutHistory: CheckoutArchive[];
  settings: AppSettings;
  selectedTenantDetail: Tenant | null;
  onSelectTenantDetail: (tenant: Tenant | null) => void;
  onOpenAddTenant: () => void;
  onOpenEditTenant: (tenant: Tenant) => void;
  onOpenCheckout: (tenant: Tenant, room: Room) => void;
  onOpenMarkPaid: (tenant: Tenant, room: Room | null) => void;
  onDeleteTenant: (tenantId: string) => void;
  onShowToast: (type: 'success' | 'error', message: string) => void;
}

export const TenantsView: React.FC<TenantsViewProps> = ({
  tenants,
  rooms,
  checkoutHistory,
  settings,
  selectedTenantDetail,
  onSelectTenantDetail,
  onOpenAddTenant,
  onOpenEditTenant,
  onOpenCheckout,
  onOpenMarkPaid,
  onDeleteTenant,
  onShowToast,
}) => {
  const [subTab, setSubTab] = useState<TenantSubTab>('aktif');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<TenantFilter>('Semua');
  const [deletingTenant, setDeletingTenant] = useState<Tenant | null>(null);

  const todayISO = getTodayISO();

  const tenantRows = useMemo(() => {
    return tenants.map((tenant) => {
      const room = rooms.find((r) => r.id === tenant.roomId) || null;
      const due = computeTenantDueInfo(tenant, todayISO);
      return { tenant, room, due };
    });
  }, [tenants, rooms, todayISO]);

  const filteredTenants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenantRows
      .filter(({ tenant, room, due }) => {
        if (filter === 'Jatuh Tempo' && !due.isUrgent) return false;
        if (
          filter === 'Belum Bayar' &&
          due.urgency !== 'belum_lunas' &&
          !due.isUrgent
        ) {
          return false;
        }
        if (filter === 'Lunas' && due.urgency !== 'lunas') return false;

        if (!q) return true;
        return (
          tenant.fullName.toLowerCase().includes(q) ||
          tenant.nik.toLowerCase().includes(q) ||
          tenant.phone.toLowerCase().includes(q) ||
          (room?.number.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => a.due.daysRemaining - b.due.daysRemaining);
  }, [tenantRows, filter, search]);

  const detailRoom = selectedTenantDetail
    ? rooms.find((r) => r.id === selectedTenantDetail.roomId) || null
    : null;
  const detailDue = selectedTenantDetail
    ? computeTenantDueInfo(selectedTenantDetail, todayISO)
    : null;

  const detailWaUrl =
    selectedTenantDetail && detailDue
      ? buildWhatsAppUrl(
          selectedTenantDetail.phone,
          renderReminderMessage({
            template: settings.waTemplate,
            tenantName: selectedTenantDetail.fullName,
            roomNumber: detailRoom?.number ?? '-',
            amount: detailRoom?.monthlyRate ?? 0,
            dueDateISO: selectedTenantDetail.nextDueDate,
            kosName: settings.kosName,
            paymentInfo: settings.paymentInfo,
            dueStatusText: detailDue.shortLabel,
          })
        )
      : '#';

  const filters: TenantFilter[] = ['Semua', 'Jatuh Tempo', 'Belum Bayar', 'Lunas'];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Data Penyewa
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {tenants.length} penyewa aktif · {checkoutHistory.length} riwayat check-out
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAddTenant}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-xs sm:text-sm font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Penyewa
        </button>
      </div>

      {/* Sub-tab: Aktif vs Arsip Check-out */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 self-start">
          <button
            type="button"
            onClick={() => setSubTab('aktif')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              subTab === 'aktif'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Penyewa Aktif ({tenants.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('arsip')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              subTab === 'arsip'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Riwayat Check-out ({checkoutHistory.length})
          </button>
        </div>

        {subTab === 'aktif' && (
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 overflow-x-auto max-w-full">
            {filters.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  filter === item
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        )}
      </div>

      {subTab === 'aktif' ? (
        <>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama penyewa, NIK, nomor WhatsApp, atau nomor kamar..."
              className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
            />
          </div>

          {filteredTenants.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
              <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-900">
                {tenants.length === 0
                  ? 'Belum ada penyewa aktif'
                  : 'Tidak ada penyewa yang cocok'}
              </p>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                {tenants.length === 0
                  ? 'Tambahkan penyewa baru dan hubungkan dengan kamar kosong.'
                  : 'Coba ubah filter status bayar atau kata kunci pencarian.'}
              </p>
              {tenants.length === 0 && (
                <button
                  type="button"
                  onClick={onOpenAddTenant}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Penyewa Pertama
                </button>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
              {filteredTenants.map(({ tenant, room, due }) => (
                <div
                  key={tenant.id}
                  className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectTenantDetail(tenant)}
                    className="flex-1 text-left min-w-0 flex items-start sm:items-center gap-3.5"
                  >
                    <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-800 font-bold text-sm flex items-center justify-center shrink-0">
                      {room?.number ?? '?'}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-900 truncate">
                          {tenant.fullName}
                        </span>
                        <span className="text-xs text-slate-400" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs font-mono text-slate-500 tabular-nums">
                          {formatPhoneDisplay(tenant.phone)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            due.urgency === 'terlambat' || due.urgency === 'hari_ini'
                              ? 'text-red-700'
                              : due.urgency === 'menjelang' || due.urgency === 'belum_lunas'
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          {due.isUrgent ? (
                            <AlertCircle className="w-3.5 h-3.5" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          {due.shortLabel}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-500 tabular-nums">
                          Masuk {formatDateID(tenant.moveInDate, true)}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-500 tabular-nums">
                          Tempo {formatDateID(tenant.nextDueDate, true)}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 hidden sm:block" />
                  </button>

                  <div className="flex items-center gap-2 shrink-0 pl-14 sm:pl-0">
                    <a
                      href={buildWhatsAppUrl(tenant.phone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Chat WhatsApp ${tenant.fullName}`}
                      className="min-h-[44px] min-w-[44px] px-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span className="sm:hidden lg:inline">WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => onSelectTenantDetail(tenant)}
                      className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors whitespace-nowrap"
                    >
                      Detail
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* Checkout Archive */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          {checkoutHistory.length === 0 ? (
            <div className="p-8 text-center">
              <History className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-900">
                Belum ada riwayat check-out
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Riwayat penyewa yang selesai menyewa melalui tombol "Kosongkan Kamar" akan muncul di sini.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {checkoutHistory.map((item) => (
                <div
                  key={item.id}
                  className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900">
                        {item.tenantName}
                      </span>
                      <span className="text-xs text-slate-400" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs font-semibold text-slate-700">
                        Ex Kamar {item.roomNumber}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Masuk {formatDateID(item.moveInDate, true)} · Keluar{' '}
                      {formatDateID(item.checkoutDate, true)} · NIK{' '}
                      <span className="font-mono">{item.nik || '-'}</span>
                    </p>
                    {item.reason && (
                      <p className="text-xs text-slate-600">Catatan: {item.reason}</p>
                    )}
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <p className="text-xs font-mono font-semibold text-slate-700 tabular-nums">
                      {formatRupiah(item.monthlyRate)}/bln
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                      {formatPhoneDisplay(item.phone)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tenant Detail Modal */}
      <ModalSheet
        open={Boolean(selectedTenantDetail)}
        onClose={() => onSelectTenantDetail(null)}
        title={selectedTenantDetail?.fullName ?? ''}
        subtitle={`Kamar ${detailRoom?.number ?? '-'} · ${
          detailRoom ? formatRupiah(detailRoom.monthlyRate) + '/bln' : '-'
        }`}
        maxWidthClass="sm:max-w-lg"
        footer={
          selectedTenantDetail && (
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const t = selectedTenantDetail;
                    onSelectTenantDetail(null);
                    onOpenEditTenant(t);
                  }}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
                >
                  <Edit3 className="w-4 h-4" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const t = selectedTenantDetail;
                    onSelectTenantDetail(null);
                    setDeletingTenant(t);
                  }}
                  aria-label="Hapus penyewa"
                  className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-xs font-semibold text-red-600 inline-flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                {detailRoom && (
                  <button
                    type="button"
                    onClick={() => {
                      const t = selectedTenantDetail;
                      const r = detailRoom;
                      onSelectTenantDetail(null);
                      onOpenCheckout(t, r);
                    }}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-xs font-semibold text-amber-800 inline-flex items-center gap-1.5"
                  >
                    <DoorOpen className="w-4 h-4" />
                    Kosongkan Kamar
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const t = selectedTenantDetail;
                    const r = detailRoom;
                    onSelectTenantDetail(null);
                    onOpenMarkPaid(t, r);
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Tandai Lunas
                </button>
              </div>
            </div>
          )
        }
      >
        {selectedTenantDetail && detailDue && (
          <div className="space-y-4">
            {/* Status Tagihan Banner */}
            <div
              className={`p-3.5 rounded-xl border text-xs sm:text-sm ${
                detailDue.urgency === 'terlambat' || detailDue.urgency === 'hari_ini'
                  ? 'bg-red-50 border-red-200 text-red-900'
                  : detailDue.urgency === 'menjelang' || detailDue.urgency === 'belum_lunas'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              <p className="font-bold">{detailDue.shortLabel}</p>
              <p className="text-xs opacity-90 mt-0.5">{detailDue.detailLabel}</p>
            </div>

            {/* Identitas & Sewa */}
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs sm:text-sm">
              <div>
                <dt className="text-slate-500">Nomor KTP / NIK</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                  {selectedTenantDetail.nik || '-'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Kamar Ditempati</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">
                  Kamar {detailRoom?.number ?? '-'} ({detailRoom?.floor ?? '-'})
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Tanggal Masuk</dt>
                <dd className="font-semibold text-slate-900 tabular-nums mt-0.5">
                  {formatDateID(selectedTenantDetail.moveInDate)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Jatuh Tempo Berikutnya</dt>
                <dd className="font-semibold text-slate-900 tabular-nums mt-0.5">
                  {formatDateID(selectedTenantDetail.nextDueDate)}
                </dd>
              </div>
            </dl>

            {/* Quick Contact: Nomor Utama */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-slate-500">
                Nomor Utama Penyewa
              </p>
              <p className="text-sm font-mono font-semibold text-slate-900 tabular-nums">
                {formatPhoneDisplay(selectedTenantDetail.phone)}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={`tel:+${selectedTenantDetail.phone}`}
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Phone className="w-4 h-4 text-slate-600" />
                  Telepon Utama
                </a>
                <a
                  href={detailWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Ingatkan via WA
                </a>
              </div>
            </div>

            {/* Quick Contact: Kontak Darurat */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                Kontak Darurat
              </div>
              <p className="text-sm font-semibold text-slate-900">
                {selectedTenantDetail.emergencyContactName || 'Belum diisi'}
              </p>
              {selectedTenantDetail.emergencyContactPhone ? (
                <>
                  <p className="text-xs font-mono text-slate-600 tabular-nums">
                    {formatPhoneDisplay(selectedTenantDetail.emergencyContactPhone)}
                  </p>
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <a
                      href={`tel:+${selectedTenantDetail.emergencyContactPhone}`}
                      className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Phone className="w-4 h-4 text-slate-600" />
                      Telp Darurat
                    </a>
                    <a
                      href={buildWhatsAppUrl(selectedTenantDetail.emergencyContactPhone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      WA Darurat
                    </a>
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-400">Nomor kontak darurat belum dicatat.</p>
              )}
            </div>

            {selectedTenantDetail.notes && (
              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-500 mb-1">Catatan</p>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {selectedTenantDetail.notes}
                </p>
              </div>
            )}
          </div>
        )}
      </ModalSheet>

      {/* Delete Tenant Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingTenant)}
        onClose={() => setDeletingTenant(null)}
        onConfirm={() => {
          if (!deletingTenant) return;
          onDeleteTenant(deletingTenant.id);
          onShowToast('success', `Data penyewa ${deletingTenant.fullName} dihapus.`);
          setDeletingTenant(null);
        }}
        title={`Hapus Data ${deletingTenant?.fullName ?? ''}?`}
        description="Data penyewa akan dihapus tanpa diarsipkan ke riwayat check-out, dan kamar akan kembali berstatus Kosong. Gunakan fitur 'Kosongkan Kamar' jika ingin menyimpan riwayat sewa."
        confirmLabel="Hapus Permanen"
        danger
      />
    </div>
  );
};
