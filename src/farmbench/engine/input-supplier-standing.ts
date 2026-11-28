/**
 * Supplier-standing bookkeeping for settled input orders.
 *
 * Purpose: keep the one-shot reputation credit for a prepaid order independent
 * of the input catalog and purchase flow. Owner: input market. Sync: the marker
 * prefix must stay stable inside `programsState.applications`; the standing
 * thresholds mirror the reputation seam's published increments.
 */
import { recordInputSupplierStanding } from './reputation.ts';
import type { FarmState, ReputationState } from './state/types.ts';

/** Marker for one prepaid input order whose supplier standing was credited. */
export function inputSupplierSettlementKey(orderId: string): string {
  return `input_supplier_settled:${orderId}`;
}

// @lat: [[community-welfare#Counterparty reputation]]
/**
 * Credits the supplier once per settled order, preserving other reputation seams.
 * Purpose: a re-delivered order must never earn a second standing bump.
 * Owner: input market. Sync: the dated marker lives in `programsState` so it
 * survives loads; callers pass the already-computed ledger cost in cents.
 */
export function withSupplierSettlementStanding(
  state: FarmState,
  orderId: string,
  costCents: number,
  supplierId?: string,
): { readonly state: FarmState; readonly delta: number } {
  const applications = state.programsState?.applications ?? [];
  const marker = inputSupplierSettlementKey(orderId);
  if (applications.includes(marker)) return { state, delta: 0 };
  const delta = costCents >= 50_000 ? 2 : 1;
  const written = recordInputSupplierStanding(
    state,
    delta,
    `input order settled: ${orderId}`,
    supplierId,
  );
  return {
    state: {
      ...written,
      reputation: {
        ...state.reputation,
        ...written.reputation,
      } as ReputationState,
      programsState: {
        applications: [...applications, marker],
        funds: state.programsState?.funds ?? {},
      },
    },
    delta,
  };
}
