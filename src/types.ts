export type UserRole = 'farmer' | 'owner' | 'operator' | 'admin';

export type EquipmentCategory =
  | 'Tractor'
  | 'Cultivator'
  | 'Rotavator'
  | 'Disc Plough'
  | 'Harvester'
  | 'Seed Drill'
  | 'Power Tiller'
  | 'Sprayer'
  | 'Drone Sprayer'
  | 'Thresher'
  | 'Planter'
  | 'Weeder'
  | 'Irrigation Equipment'
  | 'Land Leveller'
  | 'Excavator'
  | 'Straw Reaper'
  | 'Agricultural Trailer'
  | 'Fertilizer Spreader';

export type PricingModel = 'per_acre' | 'hourly' | 'hybrid';

export type BoundaryStatus = 'pending' | 'inside' | 'outside';

export type BookingStatus =
  | 'pending'
  | 'accepted'
  | 'in_progress'
  | 'completed'
  | 'approved'
  | 'disputed'
  | 'cancelled';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone: string;
  role: UserRole;
  village: string;
  district: string;
  verified: boolean;
  kycDocRef?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FarmField {
  id: string;
  ownerId: string;
  name: string;
  cropType: string;
  soilType: string;
  village: string;
  polygon: LatLng[];
  areaSqMeters: number;
  areaAcres: number;
  areaHectares: number;
  lastOperation?: string;
  createdAt?: string;
}

export type Model3DType =
  | 'tractor'
  | 'harvester'
  | 'drone'
  | 'rotavator'
  | 'sprayer'
  | 'excavator'
  | 'trailer'
  | 'implement';

export interface EquipmentListing {
  id: string;
  ownerId: string;
  ownerName: string;
  name: string;
  category: EquipmentCategory;
  horsepower: number;
  workingWidthMeters: number;
  village: string;
  district: string;
  distanceKm: number;
  perAcreRate: number;
  hourlyRate: number;
  operatorIncluded: boolean;
  operatorRatePerHour: number;
  available: boolean;
  availableDates: string[];
  rating: number;
  reviewCount: number;
  imageUrl?: string;
  modelType: Model3DType;
  specs: string;
  maintenanceHours: number;
  nextServiceHours: number;
}

export interface GpsActivityEntry {
  id: string;
  lat: number;
  lng: number;
  speedKmh: number;
  insideBoundary: boolean;
  timestamp: string;
  eventType: 'ping' | 'violation' | 'fraud_alert' | 'session_start' | 'session_stop';
  note?: string;
}

export interface FraudFlag {
  id: string;
  type: 'gps_jump' | 'impossible_speed' | 'duplicate_overlap';
  severity: 'warning' | 'critical';
  message: string;
  timestamp: string;
}

export interface ServiceBooking {
  id: string;
  farmerId: string;
  farmerName: string;
  ownerId: string;
  ownerName: string;
  operatorId: string;
  operatorName: string;
  equipmentId: string;
  equipmentName: string;
  equipmentCategory: EquipmentCategory;
  workingWidthMeters: number;
  fieldId: string;
  fieldName: string;
  pricingModel: PricingModel;
  agreedPerAcreRate: number;
  agreedHourlyRate: number;
  transportCharge: number;
  operatorCharge: number;
  assignedAcres: number;
  completedAcres: number;
  elapsedMinutes: number;
  distanceTraveledKm: number;
  scheduledDate: string;
  status: BookingStatus;
  boundaryStatus: BoundaryStatus;
  violationCount: number;
  fraudFlags: FraudFlag[];
  activityLog: GpsActivityEntry[];
  offlineQueued?: boolean;
  createdAt: string;
}

export interface SmartInvoice {
  id: string;
  bookingId: string;
  farmerId: string;
  farmerName: string;
  ownerId: string;
  ownerName: string;
  equipmentName: string;
  fieldName: string;
  pricingModel: PricingModel;
  assignedAcres: number;
  verifiedAcres: number;
  ratePerAcre: number;
  hourlyCharge: number;
  transportCharge: number;
  operatorCharge: number;
  platformFee: number;
  finalAmount: number;
  advancePaid: number;
  balanceDue: number;
  paymentMethod: string;
  paymentStatus: 'advance_paid' | 'settled' | 'refunded' | 'disputed';
  createdAt: string;
}

export interface EquipmentReview {
  id: string;
  bookingId: string;
  equipmentId: string;
  farmerId: string;
  reviewerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface VillagePool {
  id: string;
  creatorId: string;
  creatorName: string;
  village: string;
  equipmentId: string;
  equipmentName: string;
  targetAcres: number;
  committedAcres: number;
  participantCount: number;
  transportCostTotal: number;
  scheduledDate: string;
  status: 'open' | 'locked' | 'completed';
}

export interface UserNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: 'boundary' | 'booking' | 'payment' | 'maintenance' | 'system';
  read: boolean;
  createdAt: string;
}

export interface ServiceDispute {
  id: string;
  bookingId: string;
  raisedBy: string;
  raisedByName: string;
  reason: string;
  status: 'open' | 'resolved' | 'refunded';
  resolutionNote: string;
  createdAt: string;
}

export type PageRoute =
  | 'home'
  | 'about'
  | 'register-farmer'
  | 'register-owner'
  | 'register-operator'
  | 'login'
  | 'farmer-dashboard'
  | 'marketplace'
  | 'equipment-details'
  | 'farm-registration'
  | 'boundary-mapping'
  | 'booking-checkout'
  | 'live-tracking'
  | 'work-verification'
  | 'smart-billing'
  | 'payment-history'
  | 'digital-invoices'
  | 'owner-dashboard'
  | 'operator-dashboard'
  | 'admin-dashboard'
  | 'ai-assistant'
  | 'community-sharing'
  | 'notifications'
  | 'profile-settings'
  | 'help-support';
