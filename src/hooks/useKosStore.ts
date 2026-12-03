import { useCallback, useEffect, useState } from 'react';
import { createEmptyData, createSeedData } from '../data/seedData';
import {
  AppSettings,
  CheckoutArchive,
  KosData,
  Room,
  RoomStatus,
  Tenant,
  Transaction,
} from '../types';
import {
  addMonthsISO,
  DEFAULT_WA_TEMPLATE,
  generateId,
  getTodayISO,
  normalizeWhatsAppNumber,
} from '../utils/format';

const STORAGE_KEY = 'kos_griyatala_data_v1';

function sanitizeLoadedData(parsed: unknown): KosData | null {
  if (!parsed || typeof parsed !== 'object') return null;
  const obj = parsed as Partial<KosData>;
  if (!Array.isArray(obj.rooms) || !Array.isArray(obj.tenants) || !Array.isArray(obj.transactions)) {
    return null;
  }

  const defaultSettings = createEmptyData().settings;
  const incomingSettings: Partial<AppSettings> =
    obj.settings && typeof obj.settings === 'object' ? obj.settings : {};

  return {
    version: typeof obj.version === 'number' ? obj.version : 1,
    rooms: obj.rooms,
    tenants: obj.tenants,
    checkoutHistory: Array.isArray(obj.checkoutHistory) ? obj.checkoutHistory : [],
    transactions: obj.transactions,
    settings: {
      kosName:
        typeof incomingSettings.kosName === 'string' && incomingSettings.kosName.trim()
          ? incomingSettings.kosName
          : defaultSettings.kosName,
      kosAddress:
        typeof incomingSettings.kosAddress === 'string'
          ? incomingSettings.kosAddress
          : defaultSettings.kosAddress,
      paymentInfo:
        typeof incomingSettings.paymentInfo === 'string'
          ? incomingSettings.paymentInfo
          : defaultSettings.paymentInfo,
      waTemplate:
        typeof incomingSettings.waTemplate === 'string' && incomingSettings.waTemplate.trim()
          ? incomingSettings.waTemplate
          : DEFAULT_WA_TEMPLATE,
      initialBalance:
        typeof incomingSettings.initialBalance === 'number' && !Number.isNaN(incomingSettings.initialBalance)
          ? incomingSettings.initialBalance
          : 0,
      initialBalanceNote:
        typeof incomingSettings.initialBalanceNote === 'string'
          ? incomingSettings.initialBalanceNote
          : defaultSettings.initialBalanceNote,
    },
  };
}

function loadInitialData(): KosData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createSeedData();
    }
    const parsed = JSON.parse(raw);
    const sanitized = sanitizeLoadedData(parsed);
    return sanitized ?? createSeedData();
  } catch {
    return createSeedData();
  }
}

export function useKosStore() {
  const [data, setData] = useState<KosData>(loadInitialData);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors silently; app state stays in memory
    }
  }, [data]);

  const saveRoom = useCallback(
    (
      input: Omit<Room, 'id' | 'updatedAt'>,
      existingId?: string
    ): { ok: boolean; error?: string } => {
      const today = getTodayISO();
      let result: { ok: boolean; error?: string } = { ok: true };

      setData((prev) => {
        const duplicate = prev.rooms.find(
          (r) =>
            r.number.trim().toLowerCase() === input.number.trim().toLowerCase() &&
            r.id !== existingId
        );
        if (duplicate) {
          result = { ok: false, error: `Nomor kamar "${input.number}" sudah terdaftar.` };
          return prev;
        }

        if (existingId) {
          const hasActiveTenant = prev.tenants.some((t) => t.roomId === existingId);
          if (hasActiveTenant && input.status !== 'Terisi') {
            result = {
              ok: false,
              error:
                'Kamar masih memiliki penyewa aktif. Gunakan tombol "Kosongkan Kamar" untuk check-out terlebih dahulu.',
            };
            return prev;
          }

          return {
            ...prev,
            rooms: prev.rooms.map((r) =>
              r.id === existingId
                ? {
                    ...r,
                    ...input,
                    number: input.number.trim(),
                    floor: input.floor.trim(),
                    facilities: input.facilities.trim(),
                    updatedAt: today,
                  }
                : r
            ),
          };
        }

        const newRoom: Room = {
          id: generateId('room'),
          number: input.number.trim(),
          floor: input.floor.trim(),
          monthlyRate: Math.max(0, Math.round(input.monthlyRate)),
          status: input.status,
          facilities: input.facilities.trim(),
          updatedAt: today,
        };

        return {
          ...prev,
          rooms: [...prev.rooms, newRoom],
        };
      });

      return result;
    },
    []
  );

  const deleteRoom = useCallback((roomId: string): { ok: boolean; error?: string } => {
    let result: { ok: boolean; error?: string } = { ok: true };
    setData((prev) => {
      const occupied = prev.tenants.some((t) => t.roomId === roomId);
      if (occupied) {
        result = {
          ok: false,
          error: 'Kamar sedang ditempati penyewa aktif. Kosongkan kamar terlebih dahulu sebelum menghapus.',
        };
        return prev;
      }
      return {
        ...prev,
        rooms: prev.rooms.filter((r) => r.id !== roomId),
      };
    });
    return result;
  }, []);

  const saveTenant = useCallback(
    (
      input: Omit<Tenant, 'id' | 'createdAt'>,
      existingId?: string
    ): { ok: boolean; error?: string } => {
      const today = getTodayISO();
      let result: { ok: boolean; error?: string } = { ok: true };

      setData((prev) => {
        const targetRoom = prev.rooms.find((r) => r.id === input.roomId);
        if (!targetRoom) {
          result = { ok: false, error: 'Pilih kamar yang valid untuk penyewa.' };
          return prev;
        }

        const occupiedByOther = prev.tenants.find(
          (t) => t.roomId === input.roomId && t.id !== existingId
        );
        if (occupiedByOther) {
          result = {
            ok: false,
            error: `Kamar ${targetRoom.number} sudah ditempati oleh ${occupiedByOther.fullName}.`,
          };
          return prev;
        }

        const normalizedPhone = normalizeWhatsAppNumber(input.phone);
        const normalizedEmergencyPhone = normalizeWhatsAppNumber(input.emergencyContactPhone);

        if (existingId) {
          const prevTenant = prev.tenants.find((t) => t.id === existingId);
          const oldRoomId = prevTenant?.roomId;

          const updatedTenants = prev.tenants.map((t) =>
            t.id === existingId
              ? {
                  ...t,
                  fullName: input.fullName.trim(),
                  nik: input.nik.trim(),
                  phone: normalizedPhone,
                  emergencyContactName: input.emergencyContactName.trim(),
                  emergencyContactPhone: normalizedEmergencyPhone,
                  roomId: input.roomId,
                  moveInDate: input.moveInDate,
                  nextDueDate: input.nextDueDate,
                  paymentStatus: input.paymentStatus,
                  notes: input.notes?.trim() || '',
                }
              : t
          );

          const updatedRooms = prev.rooms.map((r) => {
            if (r.id === input.roomId) {
              return { ...r, status: 'Terisi' as RoomStatus, updatedAt: today };
            }
            if (oldRoomId && oldRoomId !== input.roomId && r.id === oldRoomId) {
              return { ...r, status: 'Kosong' as RoomStatus, updatedAt: today };
            }
            return r;
          });

          return {
            ...prev,
            tenants: updatedTenants,
            rooms: updatedRooms,
          };
        }

        const newTenant: Tenant = {
          id: generateId('tenant'),
          fullName: input.fullName.trim(),
          nik: input.nik.trim(),
          phone: normalizedPhone,
          emergencyContactName: input.emergencyContactName.trim(),
          emergencyContactPhone: normalizedEmergencyPhone,
          roomId: input.roomId,
          moveInDate: input.moveInDate,
          nextDueDate: input.nextDueDate,
          paymentStatus: input.paymentStatus,
          notes: input.notes?.trim() || '',
          createdAt: today,
        };

        const updatedRooms = prev.rooms.map((r) =>
          r.id === input.roomId ? { ...r, status: 'Terisi' as RoomStatus, updatedAt: today } : r
        );

        return {
          ...prev,
          tenants: [newTenant, ...prev.tenants],
          rooms: updatedRooms,
        };
      });

      return result;
    },
    []
  );

  const checkoutTenant = useCallback(
    (tenantId: string, checkoutDate: string, reason = '') => {
      const today = getTodayISO();
      setData((prev) => {
        const tenant = prev.tenants.find((t) => t.id === tenantId);
        if (!tenant) return prev;
        const room = prev.rooms.find((r) => r.id === tenant.roomId);

        const archiveEntry: CheckoutArchive = {
          id: generateId('hist'),
          tenantName: tenant.fullName,
          nik: tenant.nik,
          phone: tenant.phone,
          roomId: tenant.roomId,
          roomNumber: room?.number ?? '-',
          monthlyRate: room?.monthlyRate ?? 0,
          moveInDate: tenant.moveInDate,
          checkoutDate: checkoutDate || today,
          reason: reason.trim(),
        };

        return {
          ...prev,
          tenants: prev.tenants.filter((t) => t.id !== tenantId),
          rooms: prev.rooms.map((r) =>
            r.id === tenant.roomId
              ? { ...r, status: 'Kosong' as RoomStatus, updatedAt: today }
              : r
          ),
          checkoutHistory: [archiveEntry, ...prev.checkoutHistory],
        };
      });
    },
    []
  );

  const deleteTenant = useCallback((tenantId: string) => {
    const today = getTodayISO();
    setData((prev) => {
      const tenant = prev.tenants.find((t) => t.id === tenantId);
      if (!tenant) return prev;
      return {
        ...prev,
        tenants: prev.tenants.filter((t) => t.id !== tenantId),
        rooms: prev.rooms.map((r) =>
          r.id === tenant.roomId ? { ...r, status: 'Kosong' as RoomStatus, updatedAt: today } : r
        ),
      };
    });
  }, []);

  const markTenantPaid = useCallback(
    (params: {
      tenantId: string;
      amount: number;
      date: string;
      nextDueDate?: string;
      notes?: string;
    }) => {
      const { tenantId, amount, date, nextDueDate, notes } = params;
      setData((prev) => {
        const tenant = prev.tenants.find((t) => t.id === tenantId);
        if (!tenant) return prev;
        const room = prev.rooms.find((r) => r.id === tenant.roomId);

        const computedNextDue = nextDueDate || addMonthsISO(tenant.nextDueDate, 1);

        const tx: Transaction = {
          id: generateId('tx'),
          type: 'Pemasukan',
          category: 'Sewa Kamar',
          amount: Math.max(0, Math.round(amount)),
          date: date || getTodayISO(),
          roomId: room?.id,
          roomNumber: room?.number,
          tenantId: tenant.id,
          tenantName: tenant.fullName,
          notes:
            notes?.trim() ||
            `Pembayaran sewa kamar ${room?.number ?? ''} a.n. ${tenant.fullName}`.trim(),
          createdAt: getTodayISO(),
        };

        return {
          ...prev,
          tenants: prev.tenants.map((t) =>
            t.id === tenantId
              ? {
                  ...t,
                  nextDueDate: computedNextDue,
                  paymentStatus: 'Lunas',
                }
              : t
          ),
          transactions: [tx, ...prev.transactions],
        };
      });
    },
    []
  );

  const saveTransaction = useCallback(
    (input: Omit<Transaction, 'id' | 'createdAt'>, existingId?: string) => {
      const today = getTodayISO();
      setData((prev) => {
        const linkedRoom = input.roomId
          ? prev.rooms.find((r) => r.id === input.roomId)
          : undefined;

        if (existingId) {
          return {
            ...prev,
            transactions: prev.transactions.map((tx) =>
              tx.id === existingId
                ? {
                    ...tx,
                    ...input,
                    amount: Math.max(0, Math.round(input.amount)),
                    roomId: linkedRoom?.id,
                    roomNumber: linkedRoom?.number,
                    notes: input.notes.trim(),
                  }
                : tx
            ),
          };
        }

        const newTx: Transaction = {
          id: generateId('tx'),
          ...input,
          amount: Math.max(0, Math.round(input.amount)),
          roomId: linkedRoom?.id,
          roomNumber: linkedRoom?.number,
          notes: input.notes.trim(),
          createdAt: today,
        };

        return {
          ...prev,
          transactions: [newTx, ...prev.transactions],
        };
      });
    },
    []
  );

  const deleteTransaction = useCallback((txId: string) => {
    setData((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((tx) => tx.id !== txId),
    }));
  }, []);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...partial,
      },
    }));
  }, []);

  const resetToSeed = useCallback(() => {
    setData(createSeedData());
  }, []);

  const clearAllData = useCallback(() => {
    setData(createEmptyData());
  }, []);

  const parseImportPreview = useCallback((jsonText: string): { ok: boolean; data?: KosData; error?: string } => {
    try {
      const parsed = JSON.parse(jsonText);
      const sanitized = sanitizeLoadedData(parsed);
      if (!sanitized) {
        return {
          ok: false,
          error: 'Format file JSON tidak valid. Pastikan file berasal dari Export Backup Kos Griyatala.',
        };
      }
      return { ok: true, data: sanitized };
    } catch {
      return {
        ok: false,
        error: 'Gagal membaca file JSON. Pastikan isi file tidak rusak.',
      };
    }
  }, []);

  const applyImportedData = useCallback((imported: KosData) => {
    setData(imported);
  }, []);

  return {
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
  };
}
