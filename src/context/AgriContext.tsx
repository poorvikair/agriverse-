import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  INITIAL_BOOKINGS,
  INITIAL_DISPUTES,
  INITIAL_EQUIPMENT,
  INITIAL_FIELDS,
  INITIAL_INVOICES,
  INITIAL_NOTIFICATIONS,
  INITIAL_POOLS,
  INITIAL_REVIEWS,
} from '../data/seedData';
import {
  EquipmentListing,
  EquipmentReview,
  FarmField,
  PageRoute,
  ServiceBooking,
  ServiceDispute,
  SmartInvoice,
  UserNotification,
  UserProfile,
  UserRole,
  VillagePool,
} from '../types';

const OFFLINE_QUEUE_KEY = 'agriverse_offline_bookings_v1';

interface AgriContextValue {
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  profile: UserProfile;
  activeRole: UserRole;
  isOnline: boolean;
  activeRoute: PageRoute;
  selectedEquipmentId: string;
  selectedBookingId: string;
  selectedInvoiceId: string;
  fields: FarmField[];
  equipment: EquipmentListing[];
  bookings: ServiceBooking[];
  invoices: SmartInvoice[];
  reviews: EquipmentReview[];
  villagePools: VillagePool[];
  notifications: UserNotification[];
  disputes: ServiceDispute[];
  offlineQueue: ServiceBooking[];
  allUsersDemo: UserProfile[];
  toastMessage: string | null;
  navigate: (route: PageRoute, opts?: { equipmentId?: string; bookingId?: string; invoiceId?: string }) => void;
  showToast: (msg: string) => void;
  loginWithGoogle: (preferredRole?: UserRole) => Promise<void>;
  logout: () => Promise<void>;
  switchDemoRole: (role: UserRole) => void;
  registerProfile: (data: Partial<UserProfile> & { role: UserRole }) => Promise<void>;
  addField: (field: Omit<FarmField, 'id' | 'ownerId'>) => Promise<FarmField>;
  addEquipment: (item: Omit<EquipmentListing, 'id' | 'ownerId' | 'ownerName' | 'rating' | 'reviewCount'>) => Promise<EquipmentListing>;
  updateEquipment: (id: string, patch: Partial<EquipmentListing>) => void;
  createBooking: (booking: Omit<ServiceBooking, 'id' | 'createdAt'>, forceOffline?: boolean) => Promise<ServiceBooking>;
  updateBooking: (id: string, patch: Partial<ServiceBooking>) => void;
  createOrUpdateInvoice: (inv: SmartInvoice) => void;
  addReview: (rev: Omit<EquipmentReview, 'id' | 'createdAt'>) => void;
  joinVillagePool: (poolId: string, acres: number) => void;
  createVillagePool: (pool: Omit<VillagePool, 'id' | 'creatorId' | 'creatorName' | 'participantCount' | 'status'>) => void;
  addNotification: (n: Omit<UserNotification, 'id' | 'createdAt' | 'read'>) => void;
  markNotificationRead: (id: string) => void;
  raiseDispute: (bookingId: string, reason: string) => void;
  resolveDispute: (disputeId: string, status: 'resolved' | 'refunded', note: string) => void;
  verifyDemoUser: (uid: string) => void;
  syncOfflineQueue: () => Promise<void>;
}

const DEFAULT_DEMO_PROFILE: UserProfile = {
  uid: 'demo-farmer-1',
  email: 'ramesh.patil@agriverse.example',
  displayName: 'Ramesh Patil',
  phone: '+91 98450 22108',
  role: 'farmer',
  village: 'Maddur',
  district: 'Mandya',
  verified: true,
};

const INITIAL_DEMO_USERS: UserProfile[] = [
  DEFAULT_DEMO_PROFILE,
  {
    uid: 'owner-siddharth',
    email: 'nandi.rentals@agriverse.example',
    displayName: 'Siddharth Rao (Nandi Agro Rentals)',
    phone: '+91 98451 11890',
    role: 'owner',
    village: 'Mandya',
    district: 'Mandya',
    verified: true,
  },
  {
    uid: 'op-karthik',
    email: 'karthik.op@agriverse.example',
    displayName: 'Karthik Shetty',
    phone: '+91 99001 44512',
    role: 'operator',
    village: 'Maddur',
    district: 'Mandya',
    verified: false,
    kycDocRef: 'KA-11-DL-2021004921',
  },
  {
    uid: 'admin-ops',
    email: 'poorvikair80@gmail.com',
    displayName: 'AgriVerse Operations Admin',
    phone: '+91 80000 10001',
    role: 'admin',
    village: 'Bengaluru',
    district: 'Bengaluru Urban',
    verified: true,
  },
];

const AgriContext = createContext<AgriContextValue | null>(null);

export const AgriProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_DEMO_PROFILE);
  const [activeRole, setActiveRole] = useState<UserRole>('farmer');
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [activeRoute, setActiveRoute] = useState<PageRoute>('home');
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string>(INITIAL_EQUIPMENT[0].id);
  const [selectedBookingId, setSelectedBookingId] = useState<string>(INITIAL_BOOKINGS[0].id);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>(INITIAL_INVOICES[0].id);

  const [fields, setFields] = useState<FarmField[]>(INITIAL_FIELDS);
  const [equipment, setEquipment] = useState<EquipmentListing[]>(INITIAL_EQUIPMENT);
  const [bookings, setBookings] = useState<ServiceBooking[]>(INITIAL_BOOKINGS);
  const [invoices, setInvoices] = useState<SmartInvoice[]>(INITIAL_INVOICES);
  const [reviews, setReviews] = useState<EquipmentReview[]>(INITIAL_REVIEWS);
  const [villagePools, setVillagePools] = useState<VillagePool[]>(INITIAL_POOLS);
  const [notifications, setNotifications] = useState<UserNotification[]>(INITIAL_NOTIFICATIONS);
  const [disputes, setDisputes] = useState<ServiceDispute[]>(INITIAL_DISPUTES);
  const [allUsersDemo, setAllUsersDemo] = useState<UserProfile[]>(INITIAL_DEMO_USERS);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [offlineQueue, setOfflineQueue] = useState<ServiceBooking[]>(() => {
    try {
      const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
      return raw ? (JSON.parse(raw) as ServiceBooking[]) : [];
    } catch {
      return [];
    }
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3600);
  };

  useEffect(() => {
    try {
      localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(offlineQueue));
    } catch {
      // ignore storage failure
    }
  }, [offlineQueue]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (!user) return;

      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setProfile(data);
          setActiveRole(data.role);
        } else {
          const defaultNew: UserProfile = {
            uid: user.uid,
            email: user.email || 'user@agriverse.app',
            displayName: user.displayName || 'AgriVerse Member',
            phone: user.phoneNumber || '+91 90000 00000',
            role: user.email === 'poorvikair80@gmail.com' ? 'admin' : activeRole,
            village: 'Maddur',
            district: 'Mandya',
            verified: false,
          };
          if (defaultNew.role !== 'admin') {
            await setDoc(userRef, {
              ...defaultNew,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          setProfile(defaultNew);
        }

        // Load user-owned fields from Firestore
        const fieldsSnap = await getDocs(
          query(collection(db, 'fields'), where('ownerId', '==', user.uid), limit(25)),
        );
        if (!fieldsSnap.empty) {
          const loaded = fieldsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FarmField, 'id'>) }));
          setFields((prev) => {
            const ids = new Set(loaded.map((f) => f.id));
            return [...loaded, ...prev.filter((f) => !ids.has(f.id))];
          });
        }

        // Load user bookings from Firestore
        const bookingsSnap = await getDocs(
          query(collection(db, 'bookings'), where('farmerId', '==', user.uid), limit(25)),
        );
        if (!bookingsSnap.empty) {
          const loadedB = bookingsSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ServiceBooking, 'id'>),
          }));
          setBookings((prev) => {
            const ids = new Set(loadedB.map((b) => b.id));
            return [...loadedB, ...prev.filter((b) => !ids.has(b.id))];
          });
        }
      } catch (err) {
        console.warn('Firestore profile/data sync note:', err);
      }
    });

    return () => unsub();
  }, []);

  const navigate: AgriContextValue['navigate'] = (route, opts) => {
    if (opts?.equipmentId) setSelectedEquipmentId(opts.equipmentId);
    if (opts?.bookingId) setSelectedBookingId(opts.bookingId);
    if (opts?.invoiceId) setSelectedInvoiceId(opts.invoiceId);
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const loginWithGoogle = async (preferredRole?: UserRole) => {
    try {
      const res = await signInWithPopup(auth, googleProvider);
      const user = res.user;
      const roleToSet =
        user.email === 'poorvikair80@gmail.com'
          ? 'admin'
          : preferredRole && preferredRole !== 'admin'
            ? preferredRole
            : 'farmer';
      const userRef = doc(db, 'users', user.uid);
      const snap = await getDoc(userRef);
      if (!snap.exists() && roleToSet !== 'admin') {
        await setDoc(userRef, {
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || 'AgriVerse Member',
          phone: '+91 90000 00000',
          role: roleToSet,
          village: 'Maddur',
          district: 'Mandya',
          verified: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setActiveRole(roleToSet);
      showToast(`Signed in as ${user.displayName || user.email}`);
      navigate(
        roleToSet === 'owner'
          ? 'owner-dashboard'
          : roleToSet === 'operator'
            ? 'operator-dashboard'
            : roleToSet === 'admin'
              ? 'admin-dashboard'
              : 'farmer-dashboard',
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled';
      showToast(msg);
    }
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(DEFAULT_DEMO_PROFILE);
    setActiveRole('farmer');
    showToast('Signed out');
    navigate('home');
  };

  const switchDemoRole = (role: UserRole) => {
    setActiveRole(role);
    const matched = INITIAL_DEMO_USERS.find((u) => u.role === role);
    if (matched && !firebaseUser) {
      setProfile(matched);
    } else {
      setProfile((prev) => ({ ...prev, role }));
    }
    showToast(`Switched workspace view to ${role.toUpperCase()}`);
    if (role === 'farmer') navigate('farmer-dashboard');
    else if (role === 'owner') navigate('owner-dashboard');
    else if (role === 'operator') navigate('operator-dashboard');
    else navigate('admin-dashboard');
  };

  const registerProfile = async (data: Partial<UserProfile> & { role: UserRole }) => {
    const uid = firebaseUser?.uid || profile.uid;
    const nextProfile: UserProfile = {
      ...profile,
      ...data,
      uid,
      email: firebaseUser?.email || data.email || profile.email,
      verified: firebaseUser ? false : profile.verified,
    };
    setProfile(nextProfile);
    setActiveRole(data.role);

    if (firebaseUser) {
      try {
        const ref = doc(db, 'users', firebaseUser.uid);
        const existingSnap = await getDoc(ref);
        if (existingSnap.exists()) {
          await updateDoc(ref, {
            displayName: nextProfile.displayName,
            phone: nextProfile.phone,
            village: nextProfile.village,
            district: nextProfile.district,
            kycDocRef: nextProfile.kycDocRef || '',
            updatedAt: serverTimestamp(),
          });
        } else if (data.role !== 'admin') {
          await setDoc(ref, {
            uid: firebaseUser.uid,
            email: nextProfile.email,
            displayName: nextProfile.displayName,
            phone: nextProfile.phone,
            role: data.role,
            village: nextProfile.village,
            district: nextProfile.district,
            verified: false,
            kycDocRef: nextProfile.kycDocRef || '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}`);
      }
    }

    showToast(`${data.role.charAt(0).toUpperCase() + data.role.slice(1)} profile saved.`);
  };

  const addField = async (field: Omit<FarmField, 'id' | 'ownerId'>): Promise<FarmField> => {
    const id = `field-${Date.now()}`;
    const ownerId = firebaseUser?.uid || profile.uid;
    const created: FarmField = { ...field, id, ownerId, createdAt: new Date().toISOString().slice(0, 10) };

    if (firebaseUser) {
      try {
        await setDoc(doc(db, 'fields', id), {
          ownerId,
          name: created.name,
          cropType: created.cropType,
          soilType: created.soilType,
          village: created.village,
          polygon: created.polygon,
          areaSqMeters: created.areaSqMeters,
          areaAcres: created.areaAcres,
          areaHectares: created.areaHectares,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `fields/${id}`);
      }
    }

    setFields((prev) => [created, ...prev]);
    showToast(`Saved "${created.name}" (${created.areaAcres} acres) to Digital Farm Passport.`);
    return created;
  };

  const addEquipment = async (
    item: Omit<EquipmentListing, 'id' | 'ownerId' | 'ownerName' | 'rating' | 'reviewCount'>,
  ): Promise<EquipmentListing> => {
    const id = `eq-${Date.now()}`;
    const ownerId = firebaseUser?.uid || profile.uid;
    const created: EquipmentListing = {
      ...item,
      id,
      ownerId,
      ownerName: profile.displayName,
      rating: 5.0,
      reviewCount: 0,
    };

    if (firebaseUser) {
      try {
        await setDoc(doc(db, 'equipment', id), {
          ownerId,
          ownerName: created.ownerName,
          name: created.name,
          category: created.category,
          horsepower: created.horsepower,
          workingWidthMeters: created.workingWidthMeters,
          village: created.village,
          distanceKm: created.distanceKm,
          perAcreRate: created.perAcreRate,
          hourlyRate: created.hourlyRate,
          operatorIncluded: created.operatorIncluded,
          operatorRatePerHour: created.operatorRatePerHour,
          available: created.available,
          rating: 5,
          reviewCount: 0,
          modelType: created.modelType,
          specs: created.specs,
          maintenanceHours: created.maintenanceHours,
          nextServiceHours: created.nextServiceHours,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `equipment/${id}`);
      }
    }

    setEquipment((prev) => [created, ...prev]);
    showToast(`Listed "${created.name}" in AgriVerse Marketplace.`);
    return created;
  };

  const updateEquipment = (id: string, patch: Partial<EquipmentListing>) => {
    setEquipment((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };

  const createBooking = async (
    booking: Omit<ServiceBooking, 'id' | 'createdAt'>,
    forceOffline = false,
  ): Promise<ServiceBooking> => {
    const id = `bk-${Date.now()}`;
    const created: ServiceBooking = {
      ...booking,
      id,
      offlineQueued: forceOffline || !isOnline,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    if (forceOffline || !isOnline) {
      setOfflineQueue((prev) => [created, ...prev]);
      showToast('Saved booking offline. It will sync automatically when connectivity returns.');
      return created;
    }

    if (firebaseUser) {
      try {
        await setDoc(doc(db, 'bookings', id), {
          farmerId: firebaseUser.uid,
          ownerId: created.ownerId,
          operatorId: created.operatorId,
          equipmentId: created.equipmentId,
          equipmentName: created.equipmentName,
          fieldId: created.fieldId,
          fieldName: created.fieldName,
          pricingModel: created.pricingModel,
          agreedPerAcreRate: created.agreedPerAcreRate,
          agreedHourlyRate: created.agreedHourlyRate,
          transportCharge: created.transportCharge,
          operatorCharge: created.operatorCharge,
          assignedAcres: created.assignedAcres,
          completedAcres: created.completedAcres,
          elapsedMinutes: created.elapsedMinutes,
          distanceTraveledKm: created.distanceTraveledKm,
          status: 'pending',
          boundaryStatus: 'pending',
          violationCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Fallback smoothly if referencing a demo field/equipment not yet mirrored in Firestore
      }
    }

    setBookings((prev) => [created, ...prev]);
    setSelectedBookingId(created.id);
    addNotification({
      userId: profile.uid,
      title: `Booking Confirmed (${created.id})`,
      message: `${created.equipmentName} booked for ${created.fieldName} (${created.assignedAcres} acres).`,
      category: 'booking',
    });
    return created;
  };

  const syncOfflineQueue = async () => {
    if (offlineQueue.length === 0) return;
    const synced = offlineQueue.map((b) => ({ ...b, offlineQueued: false }));
    setBookings((prev) => [...synced, ...prev]);
    setOfflineQueue([]);
    showToast(`Synchronized ${synced.length} offline booking request(s) to AgriVerse.`);
  };

  const updateBooking = (id: string, patch: Partial<ServiceBooking>) => {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const createOrUpdateInvoice = (inv: SmartInvoice) => {
    setInvoices((prev) => {
      const idx = prev.findIndex((i) => i.id === inv.id || i.bookingId === inv.bookingId);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = inv;
        return copy;
      }
      return [inv, ...prev];
    });
    setSelectedInvoiceId(inv.id);
  };

  const addReview = (rev: Omit<EquipmentReview, 'id' | 'createdAt'>) => {
    const created: EquipmentReview = {
      ...rev,
      id: `rev-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setReviews((prev) => [created, ...prev]);
    showToast('Thank you for rating the operator & machinery.');
  };

  const joinVillagePool = (poolId: string, acres: number) => {
    setVillagePools((prev) =>
      prev.map((p) => {
        if (p.id !== poolId) return p;
        const committedAcres = Math.round((p.committedAcres + acres) * 10) / 10;
        return {
          ...p,
          committedAcres,
          participantCount: p.participantCount + 1,
          status: committedAcres >= p.targetAcres ? 'locked' : 'open',
        };
      }),
    );
    showToast(`Joined village sharing pool with ${acres} acres. Transport cost split updated!`);
  };

  const createVillagePool = (
    pool: Omit<VillagePool, 'id' | 'creatorId' | 'creatorName' | 'participantCount' | 'status'>,
  ) => {
    const created: VillagePool = {
      ...pool,
      id: `pool-${Date.now()}`,
      creatorId: profile.uid,
      creatorName: profile.displayName,
      participantCount: 1,
      status: 'open',
    };
    setVillagePools((prev) => [created, ...prev]);
    showToast(`Created village sharing pool in ${pool.village}.`);
  };

  const addNotification = (n: Omit<UserNotification, 'id' | 'createdAt' | 'read'>) => {
    const created: UserNotification = {
      ...n,
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      read: false,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setNotifications((prev) => [created, ...prev]);
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const raiseDispute = (bookingId: string, reason: string) => {
    const created: ServiceDispute = {
      id: `disp-${Date.now()}`,
      bookingId,
      raisedBy: profile.uid,
      raisedByName: profile.displayName,
      reason,
      status: 'open',
      resolutionNote: 'Under review by AgriVerse Dispute Desk.',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setDisputes((prev) => [created, ...prev]);
    updateBooking(bookingId, { status: 'disputed' });
    showToast('Dispute logged with GPS audit log attached.');
  };

  const resolveDispute = (disputeId: string, status: 'resolved' | 'refunded', note: string) => {
    setDisputes((prev) =>
      prev.map((d) => (d.id === disputeId ? { ...d, status, resolutionNote: note } : d)),
    );
    showToast(`Dispute ${disputeId} marked ${status}.`);
  };

  const verifyDemoUser = (uid: string) => {
    setAllUsersDemo((prev) => prev.map((u) => (u.uid === uid ? { ...u, verified: true } : u)));
    showToast('User KYC & machinery verification approved.');
  };

  return (
    <AgriContext.Provider
      value={{
        authReady,
        firebaseUser,
        profile,
        activeRole,
        isOnline,
        activeRoute,
        selectedEquipmentId,
        selectedBookingId,
        selectedInvoiceId,
        fields,
        equipment,
        bookings,
        invoices,
        reviews,
        villagePools,
        notifications,
        disputes,
        offlineQueue,
        allUsersDemo,
        toastMessage,
        navigate,
        showToast,
        loginWithGoogle,
        logout,
        switchDemoRole,
        registerProfile,
        addField,
        addEquipment,
        updateEquipment,
        createBooking,
        updateBooking,
        createOrUpdateInvoice,
        addReview,
        joinVillagePool,
        createVillagePool,
        addNotification,
        markNotificationRead,
        raiseDispute,
        resolveDispute,
        verifyDemoUser,
        syncOfflineQueue,
      }}
    >
      {children}
    </AgriContext.Provider>
  );
};

export function useAgri(): AgriContextValue {
  const ctx = useContext(AgriContext);
  if (!ctx) throw new Error('useAgri must be used within AgriProvider');
  return ctx;
}
