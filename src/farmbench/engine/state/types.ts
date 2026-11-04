import type { SimClock } from '../clock.ts';
import type { LedgerState } from '../ledger.ts';
import type { WorkOrderState } from '../scheduler/work-orders.ts';

export type Tenure = 'leased' | 'owned';

export interface LandParcelState {
  parcelId: string;
  acres: number;
  soilClass: string;
  tenure: Tenure;
  annualRentCents: number | null;
}

export interface MachineState {
  machineId: string;
  condition: number;
  engineHours: number | null;
  resaleValueCents: number;
}

export interface StructureState {
  id: string;
  name: string;
  capacity: number;
  capacityUnit: string;
  condition: number;
  resaleValueCents: number;
}

export interface InventoryLotState {
  id: string;
  productId: string;
  quantity: number;
  unit: string;
  valueCents: number;
}

export interface FieldState {
  readonly id: string;
  readonly parcelId: string;
  readonly acres: number;
  readonly widthM: number;
  readonly lengthM: number;
  readonly soilClass: string;
  readonly trafficable: boolean;
  readonly gddAccrued: number;
  readonly soil: import('../soil.ts').SoilState;
}

export interface HerdState {
  id: string;
  speciesId: string;
  head: number;
  valueCents: number;
}

export interface FinanceState {
  cashCents: number;
  debtCents: number;
  operatingLineCents: number;
  householdDrawCentsPerMonth: number;
}

export type ObligationKind = 'lease_rent';

export interface ObligationState {
  id: string;
  kind: ObligationKind;
  dueDay: number;
  amountCents: number;
}

export interface ProgramState {
  baseAcres: Record<string, number>;
  aph: Record<string, number>;
}

export interface NoticeState {
  id: string;
  day: number;
  phase: SimClock['phase'];
  code: string;
  message: string;
}

export interface ScheduledItemState {
  id: string;
  dueDay: number;
  kind: string;
  amountCents: number | null;
}

export interface FarmState {
  schemaVersion: 1;
  configId: string;
  clock: SimClock;
  finance: FinanceState;
  land: { parcels: LandParcelState[] };
  machinery: { machines: MachineState[] };
  structures: StructureState[];
  inventory: InventoryLotState[];
  fields: FieldState[];
  livestock: HerdState[];
  obligations: ObligationState[];
  programs: ProgramState;
  ledger: LedgerState;
  notices: NoticeState[];
  scheduled: ScheduledItemState[];
  workOrders: WorkOrderState[];
}
