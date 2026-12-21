export type AgentRole =
  | "Supervisor Orchestrator"
  | "Guest Profile Agent"
  | "Reservation Agent"
  | "Concierge Agent"
  | "Housekeeping & Maintenance Agent"
  | "Food & Room-Service Agent"
  | "Transport Agent"
  | "Billing & Checkout Agent";

export type Department =
  | "Reservations"
  | "Housekeeping"
  | "Maintenance"
  | "Kitchen"
  | "Transport"
  | "Billing"
  | "Concierge";

export type TaskStatus =
  | "pending"
  | "in_progress"
  | "awaiting_approval"
  | "blocked"
  | "failed"
  | "completed";

export type Priority = "low" | "normal" | "high" | "urgent";

export type ApprovalType =
  | "reservation_charge"
  | "room_service_order"
  | "transport_booking"
  | "room_change"
  | "billing_adjustment"
  | "checkout_settlement";

export interface RoomInventory {
  slug: string;
  name: string;
  type: "Rooms" | "Suites";
  rate: number;
  max: number;
  size: number;
  view: string;
  level: string;
  feature: string;
  status: "available" | "occupied" | "maintenance" | "reserved";
  currentGuestId?: string;
}

export interface GuestPreference {
  key: string;
  value: string;
  consented: boolean;
  updatedAt: string;
}

export interface GuestProfile {
  id: string;
  name: string;
  email: string;
  language: "en" | "it" | "fr" | "es";
  roomSlug: string | null;
  checkIn: string;
  checkOut: string;
  guestsCount: number;
  status: "arriving" | "in_house" | "checkout_pending" | "checked_out";
  arrivalNote?: string;
  loyaltyTier: "Guest" | "Returning" | "Founders";
  preferences: GuestPreference[];
}

export interface Reservation {
  id: string;
  guestId: string;
  roomSlug: string;
  checkIn: string;
  checkOut: string;
  guestsCount: number;
  nightlyRate: number;
  totalAmount: number;
  status: "proposed" | "confirmed" | "cancelled" | "checked_out";
  createdAt: string;
  notes?: string;
}

export interface MenuItem {
  id: string;
  name: string;
  category: "Main" | "Starter" | "Dessert" | "Beverage" | "Late Night";
  price: number;
  available: boolean;
  lateNight: boolean;
  dietary: string[];
  prepMinutes: number;
  description: string;
}

export interface Vehicle {
  id: string;
  name: string;
  capacity: number;
  available: boolean;
  rateToAirport: number;
  etaMinutes: number;
  driver: string;
}

export interface StaffMember {
  id: string;
  name: string;
  department: Department;
  available: boolean;
  shift: string;
  activeTaskId?: string;
}

export interface OperationalTask {
  id: string;
  guestId: string;
  department: Department;
  agent: AgentRole;
  title: string;
  details: string;
  priority: Priority;
  status: TaskStatus;
  assigneeId: string | null;
  assigneeName: string | null;
  dependsOn: string[];
  approvalId?: string;
  slaMinutes: number;
  createdAt: string;
  slaDeadline: string;
  completedAt?: string;
  retryCount: number;
  lastError?: string;
  conflictWarning?: string;
  scenarioTag?: string;
}

export interface ApprovalItem {
  id: string;
  guestId: string;
  type: ApprovalType;
  title: string;
  summary: string;
  requestedBy: AgentRole;
  amount: number;
  currency: "INR";
  financialImpact: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  decidedAt?: string;
  decidedBy?: string;
  decisionNote?: string;
  linkedTaskIds: string[];
  payload: Record<string, unknown>;
}

export interface FolioItem {
  id: string;
  guestId: string;
  category: "Room" | "Dining" | "Minibar" | "Transport" | "Spa" | "Adjustment";
  label: string;
  amount: number;
  timestamp: string;
  status: "posted" | "disputed" | "waived" | "pending_approval";
  evidenceNote?: string;
}

export interface AgentTraceStep {
  id: string;
  agent: AgentRole;
  action: string;
  status: "ok" | "gated" | "escalated" | "warning" | "error";
  detail: string;
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  guestId: string;
  role: "guest" | "assistant" | "system";
  content: string;
  language: string;
  timestamp: string;
  trace?: AgentTraceStep[];
  approvalIds?: string[];
  taskIds?: string[];
}

export interface NotificationItem {
  id: string;
  guestId: string;
  channel: "In-App" | "SMS" | "Email" | "Desk";
  message: string;
  timestamp: string;
  kind: "update" | "approval_needed" | "escalation" | "summary";
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  event: string;
  detail: string;
}

export interface HotelState {
  hotelName: string;
  updatedAt: string;
  rooms: RoomInventory[];
  guests: GuestProfile[];
  reservations: Reservation[];
  menu: MenuItem[];
  vehicles: Vehicle[];
  staff: StaffMember[];
  tasks: OperationalTask[];
  approvals: ApprovalItem[];
  folio: FolioItem[];
  messages: ChatMessage[];
  notifications: NotificationItem[];
  auditLog: AuditLogEntry[];
}
