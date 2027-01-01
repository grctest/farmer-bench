/** Certification, waste-spill, and compliance-violation state.
 *
 * Purpose: owns the inspection-lottery inputs.
 * Owner: engine/state/. Sync: types.ts re-exports every symbol below; moving a symbol means updating the re-export list, not importers.
 */

import type { SimClock } from '../clock.ts';

/** A dated field/herd operation that backs one certification record. */
export interface CertificationRecord {
  readonly fieldId?: string;
  readonly herdId?: string;
  readonly day: number;
  readonly yearIndex: number;
  readonly kind: string;
}

// @lat: [[state-seams#State seams#Herds, community, and compliance]]
export interface CertificationApplicationState {
  readonly id: string;
  readonly certificationId: string;
  readonly status: 'applying' | 'certified' | 'suspended' | 'expired';
  readonly startedAt: SimClock;
  readonly certifiedAt?: SimClock;
  readonly expiresAt?: SimClock;
  readonly acres: number;
  readonly feeCents: number;
  /** Compliance records filed for the current crop year. */
  readonly recordCount: number;
  /** Dated work evidence backing the filed records; absent on legacy applications. */
  readonly records?: readonly CertificationRecord[];
  readonly lastAuditYearIndex?: number;
  readonly lastAuditPassed?: boolean;
  readonly suspendedUntilDay?: number;
  readonly suspendedUntilYearIndex?: number;
}

/** Structured certification state exchanged between types callers. */
export interface CertificationState {
  readonly applications: readonly CertificationApplicationState[];
}

/** Structured waste spill record state exchanged between types callers. */
export interface WasteSpillRecordState {
  readonly id: string;
  readonly material: string;
  readonly quantity: number;
  readonly unit: string;
  readonly fieldId?: string;
  readonly recordedAt: SimClock;
  readonly containedAt?: SimClock;
  readonly reportingThresholdStatus: 'unconfigured';
}

/**
 * A recorded rule cut: the act was allowed (free will), but an inspector may
 * fine it later. Fines land through the Night inspection lottery.
 */
export interface ComplianceViolation {
  readonly id: string;
  readonly kind:
    | 'spray_label'
    | 'spray_drift'
    | 'spray_pollinator'
    | 'spray_inversion'
    | 'spray_rainfast'
    | 'spray_temperature'
    | 'spray_buffer'
    | 'spray_rup'
    | 'spray_stage'
    | 'spray_plant_back'
    | 'spray_annual_rate'
    | 'manure_window'
    | 'manure_frozen'
    | 'manure_runoff'
    | 'manure_overflow'
    | 'yard_runoff'
    | 'irrigation_allocation'
    | 'crp_planting'
    | 'certification_fraud'
    | 'residue_test'
    | 'welfare'
    | 'community_complaint'
    | 'avian_evasion';
  readonly fieldId?: string;
  readonly herdId?: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly inspected: boolean;
  readonly fineCents?: number;
  readonly reason?: string;
}
