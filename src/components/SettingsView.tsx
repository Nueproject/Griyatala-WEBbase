import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppSettings, KosData } from '../types';
import {
  DEFAULT_WA_TEMPLATE,
  getTodayISO,
  renderReminderMessage,
} from '../utils/format';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { ModalSheet } from './ui/ModalSheet';

interface SettingsViewProps {
  data: KosData;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onResetToSeed: () => void;
  onClearAllData: () => void;
  onParseImportPreview: (jsonText: string) => {
    ok: boolean;
    data?: KosData;
    error?: string;
  };
  onApplyImportedData: (imported: KosData) => void;
  onShowToast: (type: 'success' | 'error', message: string) => void;
}

const TEMPLATE_VARIABLES = [
  '{nama_penyewa}',
  '{nomor_kamar}',
  '{nominal}',
  '{tanggal_jatuh_tempo}',
  '{nama_kos}',
  '{status_tagihan}',
  '{info_pembayaran}',
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  data,
  onUpdateSettings,
  onResetToSeed,
  onClearAllData,
  onParseImportPreview,
  onApplyImportedData,
  onShowToast,
}) => {
  const [kosName, setKosName] = useState(data.settings.kosName);
  const [kosAddress, setKosAddress] = useState(data.settings.kosAddress);
  const [paymentInfo, setPaymentInfo] = useState(data.settings.paymentInfo);
  const [waTemplate, setWaTemplate] = useState(data.settings.waTemplate);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importPreviewData, setImportPreviewData] = useState<KosData | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  useEffect(() => {
    setKosName(data.settings.kosName);
    setKosAddress(data.settings.kosAddress);
    setPaymentInfo(data.settings.paymentInfo);
    setWaTemplate(data.settings.waTemplate);
  }, [data.settings]);

  const handleSaveProfileAndTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      kosName: kosName.trim() || 'Kos Griyatala',
      kosAddress: kosAddress.trim(),
      paymentInfo: paymentInfo.trim(),
      waTemplate: waTemplate.trim() || DEFAULT_WA_TEMPLATE,
    });
    onShowToast('success', 'Pengaturan kos dan template WhatsApp disimpan.');
  };

  const insertVariable = (variable: string) => {
    setWaTemplate((prev) => `${prev}${prev.endsWith(' ') || prev.endsWith('\n') ? '' : ' '}${variable}`);
  };

  const handleExportJSON = () => {
    const payload = JSON.stringify(data, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = (data.settings.kosName || 'kos-griyatala')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    a.href = url;
    a.download = `${safeName}-backup-${getTodayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onShowToast('success', 'File backup JSON berhasil diunduh.');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = onParseImportPreview(text);
      if (!result.ok || !result.data) {
        onShowToast('error', result.error || 'File backup tidak valid.');
      } else {
        setImportPreviewData(result.data);
      }
    };
    reader.onerror = () => {
      onShowToast('error', 'Gagal membaca file yang dipilih.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const samplePreviewMessage = renderReminderMessage({
    template: waTemplate,
    tenantName: data.tenants[0]?.fullName || 'Dimas Pratama',
    roomNumber:
      data.rooms.find((r) => r.id === data.tenants[0]?.roomId)?.number || 'A-01',
    amount:
      data.rooms.find((r) => r.id === data.tenants[0]?.roomId)?.monthlyRate ||
      1500000,
    dueDateISO: data.tenants[0]?.nextDueDate || getTodayISO(),
    kosName: kosName || 'Kos Griyatala',
    paymentInfo: paymentInfo || 'BCA 8420-1192-44 a.n. Griyatala Property',
    dueStatusText: 'Jatuh Tempo Hari Ini',
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          Pengaturan & Backup Data
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Atur identitas kos, template pengingat WhatsApp, dan cadangkan data secara lokal
        </p>
      </div>

      <form onSubmit={handleSaveProfileAndTemplate} className="space-y-5">
        {/* Identitas & Rekening Kos */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Identitas & Info Pembayaran
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Nama kos dan info pembayaran otomatis disisipkan ke pesan pengingat WhatsApp
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Rumah Kos
              </label>
              <input
                type="text"
                required
                value={kosName}
                onChange={(e) => setKosName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Alamat Kos
              </label>
              <input
                type="text"
                value={kosAddress}
                onChange={(e) => setKosAddress(e.target.value)}
                placeholder="Jl. Griyatala No. 18..."
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Informasi Pembayaran / Rekening Transfer
            </label>
            <textarea
              rows={2}
              value={paymentInfo}
              onChange={(e) => setPaymentInfo(e.target.value)}
              placeholder="Contoh: BCA 8420-1192-44 a.n. Griyatala Property"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
            />
          </div>
        </section>

        {/* Template WhatsApp */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Template Pesan WhatsApp Pengingat
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Ketuk variabel di bawah untuk menyisipkan data penyewa secara otomatis
              </p>
            </div>
            <button
              type="button"
              onClick={() => setWaTemplate(DEFAULT_WA_TEMPLATE)}
              className="text-xs font-semibold text-teal-700 hover:underline self-start sm:self-auto"
            >
              Pulihkan Template Default
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {TEMPLATE_VARIABLES.map((variable) => (
              <button
                key={variable}
                type="button"
                onClick={() => insertVariable(variable)}
                className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-teal-50 hover:border-teal-200 text-xs font-mono text-slate-700 hover:text-teal-800 transition-colors"
              >
                + {variable}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Isi Template Pesan
              </label>
              <textarea
                rows={9}
                value={waTemplate}
                onChange={(e) => setWaTemplate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-sans text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
              />
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-700 mb-1.5">
                Pratinjau Pesan Terkirim
              </p>
              <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs sm:text-sm text-slate-800 whitespace-pre-wrap leading-relaxed min-h-[200px]">
                {samplePreviewMessage}
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-sm font-semibold text-white inline-flex items-center gap-2 transition-colors"
            >
              <Save className="w-4 h-4" />
              Simpan Pengaturan
            </button>
          </div>
        </section>
      </form>

      {/* Export / Import JSON */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Backup & Pemulihan Data (JSON)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Semua data tersimpan otomatis di browser perangkat ini. Unduh file JSON secara berkala sebagai cadangan.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleExportJSON}
            className="min-h-[48px] px-4 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800 inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4 text-teal-700" />
            Export Backup JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[48px] px-4 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800 inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Upload className="w-4 h-4 text-teal-700" />
            Import Backup JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </section>

      {/* Data Contoh & Reset */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Pengelolaan Data Aplikasi
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Gunakan data contoh untuk simulasi cepat atau kosongkan seluruh data untuk memulai pencatatan baru
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="min-h-[48px] px-4 py-3 rounded-xl border border-amber-200 bg-amber-50/70 hover:bg-amber-100/70 text-sm font-semibold text-amber-900 inline-flex items-center justify-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Reset ke Data Contoh
          </button>

          <button
            type="button"
            onClick={() => setClearConfirmOpen(true)}
            className="min-h-[48px] px-4 py-3 rounded-xl border border-red-200 bg-red-50/70 hover:bg-red-100/70 text-sm font-semibold text-red-700 inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Hapus Semua Data
          </button>
        </div>
      </section>

      {/* Import Confirmation Modal */}
      <ModalSheet
        open={Boolean(importPreviewData)}
        onClose={() => setImportPreviewData(null)}
        title="Konfirmasi Import Backup JSON"
        subtitle="Data saat ini akan digantikan oleh isi file backup"
        maxWidthClass="sm:max-w-md"
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setImportPreviewData(null)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                if (!importPreviewData) return;
                onApplyImportedData(importPreviewData);
                setImportPreviewData(null);
                onShowToast('success', 'Data backup berhasil dipulihkan.');
              }}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-sm font-semibold text-white"
            >
              Terapkan Backup
            </button>
          </div>
        }
      >
        {importPreviewData && (
          <div className="space-y-3 text-sm text-slate-700">
            <p>Ringkasan isi file backup yang akan dimuat:</p>
            <dl className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <dt className="text-slate-500">Nama Kos</dt>
                <dd className="font-bold text-slate-900 mt-0.5">
                  {importPreviewData.settings.kosName}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Jumlah Kamar</dt>
                <dd className="font-bold text-slate-900 tabular-nums mt-0.5">
                  {importPreviewData.rooms.length} kamar
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Penyewa Aktif</dt>
                <dd className="font-bold text-slate-900 tabular-nums mt-0.5">
                  {importPreviewData.tenants.length} orang
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Catatan Transaksi</dt>
                <dd className="font-bold text-slate-900 tabular-nums mt-0.5">
                  {importPreviewData.transactions.length} transaksi
                </dd>
              </div>
            </dl>
          </div>
        )}
      </ModalSheet>

      {/* Reset Seed Confirmation */}
      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          onResetToSeed();
          onShowToast('success', 'Data berhasil direset ke data contoh awal.');
        }}
        title="Reset ke Data Contoh?"
        description="Seluruh perubahan yang ada saat ini akan diganti dengan data simulasi awal Kos Griyatala (8 kamar, 5 penyewa aktif, dan transaksi contoh)."
        confirmLabel="Ya, Reset Data Contoh"
      />

      {/* Clear All Confirmation */}
      <ConfirmDialog
        open={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={() => {
          onClearAllData();
          onShowToast('success', 'Seluruh data kamar, penyewa, dan transaksi telah dikosongkan.');
        }}
        title="Hapus Semua Data?"
        description="Seluruh kamar, penyewa, arsip check-out, transaksi keuangan, dan saldo awal akan dihapus permanen. Pastikan Anda sudah Export Backup JSON jika masih membutuhkannya."
        confirmLabel="Hapus Semua Data"
        danger
      />
    </div>
  );
};
