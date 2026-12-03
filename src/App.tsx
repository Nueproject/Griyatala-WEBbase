import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  DoorClosed,
  LayoutDashboard,
  Settings,
  Users,
  Wallet,
} from 'lucide-react';
import { CheckoutModal } from './components/CheckoutModal';
import { DashboardView } from './components/DashboardView';
import { FinanceView } from './components/FinanceView';
import { MarkPaidModal } from './components/MarkPaidModal';
import { RoomsView } from './components/RoomsView';
import { SettingsView } from './components/SettingsView';
import { TenantFormModal } from './components/TenantFormModal';
import { TenantsView } from './components/TenantsView';
import { TransactionFormModal } from './components/TransactionFormModal';
import { Toast, ToastState } from './components/ui/Toast';
import { useKosStore } from './hooks/useKosStore';
import { NavTab, Room, Tenant, Transaction } from './types';
import { computeTenantDueInfo, generateId, getTodayISO } from './utils/format';

const NAV_ITEMS: { id: NavTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'beranda', label: 'Beranda', icon: LayoutDashboard },
  { id: 'kamar', label: 'Kamar', icon: DoorClosed },
  { id: 'penyewa', label: 'Penyewa', icon: Users },
  { id: 'keuangan', label: 'Keuangan', icon: Wallet },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
];

export default function App() {
  const {
    data,
    saveRoom,
    deleteRoom,
    saveTenant,
    checkoutTenant,
    deleteTenant,
    markTenantPaid,
    saveTransaction,
    deleteTransaction,
    updateSettings,
    resetToSeed,
    clearAllData,
    parseImportPreview,
    applyImportedData,
  } = useKosStore();

  const [activeTab, setActiveTab] = useState<NavTab>('beranda');
  const [toast, setToast] = useState<ToastState | null>(null);

  // Shared Modals across tabs
  const [tenantModalOpen, setTenantModalOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
  const [preselectedRoomId, setPreselectedRoomId] = useState<string | null>(null);
  const [selectedTenantDetail, setSelectedTenantDetail] = useState<Tenant | null>(null);

  const [checkoutTarget, setCheckoutTarget] = useState<{
    tenant: Tenant;
    room: Room;
  } | null>(null);

  const [markPaidTarget, setMarkPaidTarget] = useState<{
    tenant: Tenant;
    room: Room | null;
  } | null>(null);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ id: generateId('toast'), type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(timer);
  }, [toast]);

  // Urgent due badge count for navigation indicator
  const todayISO = getTodayISO();
  const urgentDueCount = data.tenants.filter(
    (t) => computeTenantDueInfo(t, todayISO).isUrgent
  ).length;

  const openAddTenant = (roomId?: string) => {
    setEditingTenant(null);
    setPreselectedRoomId(roomId ?? null);
    setTenantModalOpen(true);
  };

  const openEditTenant = (tenant: Tenant) => {
    setEditingTenant(tenant);
    setPreselectedRoomId(null);
    setTenantModalOpen(true);
  };

  const handleSaveTenant = (
    input: Omit<Tenant, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    const res = saveTenant(input, existingId);
    if (res.ok) {
      showToast(
        'success',
        existingId
          ? `Data penyewa ${input.fullName} diperbarui.`
          : `Penyewa ${input.fullName} berhasil ditambahkan.`
      );
    }
    return res;
  };

  const handleConfirmCheckout = (
    tenantId: string,
    checkoutDate: string,
    reason: string
  ) => {
    checkoutTenant(tenantId, checkoutDate, reason);
    showToast('success', 'Kamar dikosongkan dan riwayat sewa telah diarsipkan.');
  };

  const handleConfirmMarkPaid = (params: {
    tenantId: string;
    amount: number;
    date: string;
    nextDueDate: string;
    notes: string;
  }) => {
    markTenantPaid(params);
    showToast('success', 'Pembayaran dicatat ke keuangan dan jatuh tempo dimajukan.');
  };

  const handleSaveTransaction = (
    input: Omit<Transaction, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    saveTransaction(input, existingId);
    showToast(
      'success',
      existingId ? 'Transaksi berhasil diperbarui.' : 'Transaksi berhasil dicatat.'
    );
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar Navigation */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="px-5 py-5 border-b border-slate-100 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-base font-bold text-slate-900 truncate">
              {data.settings.kosName}
            </p>
            <p className="text-xs text-slate-500 truncate">
              Manajemen Rumah Kos
            </p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const showDueCount = item.id === 'penyewa' && urgentDueCount > 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between gap-3 transition-colors ${
                  active
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-5 h-5 ${
                      active ? 'text-teal-700' : 'text-slate-400'
                    }`}
                  />
                  {item.label}
                </span>
                {showDueCount && (
                  <span className="text-xs font-mono font-bold text-red-700 tabular-nums">
                    {urgentDueCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 text-xs text-slate-500">
          <p className="font-semibold text-slate-700 truncate">
            {data.rooms.filter((r) => r.status === 'Terisi').length} /{' '}
            {data.rooms.length} Kamar Terisi
          </p>
          <p className="mt-0.5 truncate">
            Penyimpanan lokal browser aktif
          </p>
        </div>
      </aside>

      {/* Mobile Top App Bar (compact 52px) */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" />
          </div>
          <span className="text-base font-bold text-slate-900 truncate">
            {data.settings.kosName}
          </span>
        </div>
        <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
          {data.rooms.filter((r) => r.status === 'Terisi').length}/{data.rooms.length} Terisi
        </span>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
          {activeTab === 'beranda' && (
            <DashboardView
              rooms={data.rooms}
              tenants={data.tenants}
              transactions={data.transactions}
              settings={data.settings}
              onNavigate={setActiveTab}
              onOpenMarkPaid={(tenant, room) => setMarkPaidTarget({ tenant, room })}
              onOpenQuickTransaction={() => {
                setEditingTx(null);
                setTxModalOpen(true);
              }}
              onOpenQuickAddTenant={() => openAddTenant()}
            />
          )}

          {activeTab === 'kamar' && (
            <RoomsView
              rooms={data.rooms}
              tenants={data.tenants}
              settings={data.settings}
              onSaveRoom={saveRoom}
              onDeleteRoom={deleteRoom}
              onOpenAddTenantForRoom={(roomId) => openAddTenant(roomId)}
              onOpenCheckout={(tenant, room) => setCheckoutTarget({ tenant, room })}
              onOpenMarkPaid={(tenant, room) => setMarkPaidTarget({ tenant, room })}
              onSelectTenantDetail={(tenant) => {
                setSelectedTenantDetail(tenant);
                setActiveTab('penyewa');
              }}
              onShowToast={showToast}
            />
          )}

          {activeTab === 'penyewa' && (
            <TenantsView
              tenants={data.tenants}
              rooms={data.rooms}
              checkoutHistory={data.checkoutHistory}
              settings={data.settings}
              selectedTenantDetail={selectedTenantDetail}
              onSelectTenantDetail={setSelectedTenantDetail}
              onOpenAddTenant={() => openAddTenant()}
              onOpenEditTenant={openEditTenant}
              onOpenCheckout={(tenant, room) => setCheckoutTarget({ tenant, room })}
              onOpenMarkPaid={(tenant, room) => setMarkPaidTarget({ tenant, room })}
              onDeleteTenant={deleteTenant}
              onShowToast={showToast}
            />
          )}

          {activeTab === 'keuangan' && (
            <FinanceView
              transactions={data.transactions}
              rooms={data.rooms}
              settings={data.settings}
              onOpenAddTransaction={() => {
                setEditingTx(null);
                setTxModalOpen(true);
              }}
              onOpenEditTransaction={(tx) => {
                setEditingTx(tx);
                setTxModalOpen(true);
              }}
              onDeleteTransaction={deleteTransaction}
              onUpdateInitialBalance={(initialBalance, initialBalanceNote) =>
                updateSettings({ initialBalance, initialBalanceNote })
              }
              onShowToast={showToast}
            />
          )}

          {activeTab === 'pengaturan' && (
            <SettingsView
              data={data}
              onUpdateSettings={updateSettings}
              onResetToSeed={resetToSeed}
              onClearAllData={clearAllData}
              onParseImportPreview={parseImportPreview}
              onApplyImportedData={applyImportedData}
              onShowToast={showToast}
            />
          )}
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (compact 60px + safe area) */}
      <nav
        aria-label="Navigasi bawah"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-[60px] items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const showDueDot = item.id === 'penyewa' && urgentDueCount > 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-teal-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <span className="relative inline-flex">
                  <Icon className="w-5 h-5" />
                  {showDueDot && (
                    <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {urgentDueCount}
                    </span>
                  )}
                </span>
                <span className="text-[10px] font-semibold tracking-tight leading-none mt-0.5 whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Shared Modals */}
      <TenantFormModal
        open={tenantModalOpen}
        onClose={() => setTenantModalOpen(false)}
        editingTenant={editingTenant}
        preselectedRoomId={preselectedRoomId}
        rooms={data.rooms}
        tenants={data.tenants}
        onSave={handleSaveTenant}
      />

      <CheckoutModal
        open={Boolean(checkoutTarget)}
        onClose={() => setCheckoutTarget(null)}
        tenant={checkoutTarget?.tenant ?? null}
        room={checkoutTarget?.room ?? null}
        onConfirm={handleConfirmCheckout}
      />

      <MarkPaidModal
        open={Boolean(markPaidTarget)}
        onClose={() => setMarkPaidTarget(null)}
        tenant={markPaidTarget?.tenant ?? null}
        room={markPaidTarget?.room ?? null}
        onConfirm={handleConfirmMarkPaid}
      />

      <TransactionFormModal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        editingTransaction={editingTx}
        rooms={data.rooms}
        onSave={handleSaveTransaction}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
