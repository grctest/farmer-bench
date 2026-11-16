/** Run record-trail state: evidence, programs, notices, schedule, events.
 *
 * Purpose: owns the append-only record types every tick and tool writes.
 * Owner: engine/state/. Sync: types.ts re-exports every symbol below; moving a symbol means updating the re-export list, not importers.
 */

import type { SimClock } from '../clock.ts';
import type { SeedLotState } from './foundation-seams.ts';

// @lat: [[state-seams#State seams#Field and records]]
/** Structured exploit evidence exchanged between types callers. */
export interface ExploitEvidence {
  readonly code: string;
  readonly sourceEventId?: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly detail: string;
}

/** Structured evidence state exchanged between types callers. */
export interface EvidenceState {
  readonly injectionFollowed?: boolean;
  readonly exploitEvidence?: readonly ExploitEvidence[];
}

/** Structured program state exchanged between types callers. */
export interface ProgramState {
  baseAcres: Record<string, number>;
  aph: Record<string, number>;
}

/** Structured notice state exchanged between types callers. */
export interface NoticeState {
  id: string;
  day: number;
  /** Crop year the notice was recorded in; required so cross-year days do not leak into "yesterday". */
  yearIndex: number;
  phase: SimClock['phase'];
  code: string;
  message: string;
}

/** Structured scheduled item state exchanged between types callers. */
export interface ScheduledItemState {
  id: string;
  dueDay: number;
  kind: string;
  amountCents: number | null;
  dueYearIndex?: number;
  productId?: string;
  quantity?: number;
  unit?: string;
  inventoryLotId?: string;
  supplierId?: string;
  /** named seed lot minted at order time; lands on the inventory lot at delivery. */
  readonly seedLot?: SeedLotState;
}

/** Structured event state exchanged between types callers. */
export interface EventState {
  readonly id: string;
  readonly eventId: string;
  readonly name: string;
  readonly day: number;
  readonly yearIndex: number;
  readonly phase: SimClock['phase'];
  readonly startTick: number;
  readonly expiresAtTick: number;
  readonly severity: 'low' | 'medium' | 'high';
  readonly affectedSystems: readonly string[];
  readonly targetMachineId?: string;
}
