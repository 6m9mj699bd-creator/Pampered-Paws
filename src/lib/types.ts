export type Role = 'owner' | 'staff' | 'customer';

export interface User {
  id: string;
  role: Role;
  name: string;
  email: string;
  phone: string;
  /** Staff job title, e.g. "Kennel Tech". */
  title?: string;
  address?: string;
  emergencyContact?: string;
  vet?: string;
  createdAt: string;
}

export type Species = 'dog' | 'cat';

export interface Vaccines {
  /** Expiry dates (YYYY-MM-DD), or null when not on file. */
  rabies: string | null;
  distemper: string | null;
  bordetella: string | null;
}

export interface Pet {
  id: string;
  ownerId: string;
  name: string;
  species: Species;
  breed: string;
  age: string;
  weight: number | null;
  sex: 'male' | 'female' | '';
  fixed: boolean;
  coat: 'short' | 'long';
  feeding: string;
  medications: string;
  notes: string;
  vaccines: Vaccines;
  /** Key into PetPhotos (demo); a storage URL once on Supabase. */
  photo?: string;
}

export type ServiceType = 'boarding' | 'cat' | 'daycare';
export type BookingStatus = 'requested' | 'approved' | 'declined' | 'checked-in' | 'checked-out' | 'cancelled';

export interface SpaAddOns {
  bath?: boolean;
  nails?: boolean;
  ears?: boolean;
  glands?: boolean;
}

export interface Shuttle {
  type: 'none' | 'to' | 'from' | 'round';
  distance: '10' | '15' | 'far';
}

export type PaymentMethod = 'online' | 'in-person';

export interface Payment {
  id: string;
  amount: number;
  method: PaymentMethod;
  /** e.g. "Square online checkout" or "Square kiosk at front desk". */
  note: string;
  at: string;
  recordedBy: string;
}

export interface Booking {
  id: string;
  ref: string;
  customerId: string;
  petIds: string[];
  service: ServiceType;
  suite: string | null;
  share: boolean;
  daycareType: 'full' | 'half';
  start: string;
  end: string;
  spa: Record<string, SpaAddOns>;
  inHeat: string[];
  shuttle: Shuttle;
  houseFood: boolean;
  notes: string;
  status: BookingStatus;
  total: number;
  payments: Payment[];
  staffNotes: string;
  createdAt: string;
  decidedBy?: string;
}

export type CareKind = 'breakfast' | 'dinner' | 'meds' | 'potty' | 'play';

export interface CareLog {
  id: string;
  bookingId: string;
  petId: string;
  date: string;
  kind: CareKind;
  at: string;
  by: string;
}

export interface PetUpdate {
  id: string;
  bookingId: string;
  petId: string;
  at: string;
  by: string;
  mood: 'great' | 'good' | 'settling';
  text: string;
}

export interface StaffTask {
  id: string;
  title: string;
  /** YYYY-MM-DD the task is for. */
  date: string;
  assigneeId: string | null;
  done: boolean;
  doneBy?: string;
  doneAt?: string;
  createdBy: string;
}
