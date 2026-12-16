import type { SimClock } from './clock.ts';
import { postLedgerEntry, postOnceKeyedLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';
import { type BurstRepairRecord, burstPipeOutcome } from './water-rights.ts';

// @lat: [[crop-operations#Crop operations#Agronomy charge settlement]]
/**
 * Stable ledger marker binding one burst-irrigation repair to its field and
 * crop year. Purpose: the Night settlement and the repair tool observe the
 * same key, so clearing the field stamp cannot mint a second repair charge.
 * Owner: agronomy charges; Sync: field ids are stable across the run.
 */
export function burstIrrigationRepairOnceKey(
  fieldId: string,
  yearIndex: number,
): string {
  if (fieldId.length === 0) {
    throw new RangeError('burst field id must not be empty');
  }
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('burst year index must be a non-negative integer');
  }
  return `settlement:burst-irrigation-repair:${fieldId}:${yearIndex}`;
}

export function settleAgronomyCharges(input: {
  readonly ledger: FarmState['ledger'];
  readonly completedClock: SimClock;
  readonly burstRepairs: readonly BurstRepairRecord[];
  readonly weedCharges: readonly {
    readonly orderId: string;
    readonly cents: number;
  }[];
}): {
  readonly ledger: FarmState['ledger'];
  readonly totalChargeCents: number;
} {
  const {
    ledger: startingLedger,
    completedClock,
    burstRepairs,
    weedCharges,
  } = input;
  let ledgerAfterBurst = startingLedger;
  let burstCostCents = 0;
  for (const repair of burstRepairs) {
    const outcome =
      repair.repairCostCents === undefined
        ? burstPipeOutcome({
            winterised: false,
            overdue: true,
            coldSnap: true,
            day: completedClock.day,
            yearIndex: completedClock.yearIndex,
          })
        : {
            failed: true,
            repairCostCents: repair.repairCostCents,
          };
    const costCents = outcome.repairCostCents ?? 0;
    if (costCents <= 0) continue;
    const posted = postOnceKeyedLedgerEntry(
      ledgerAfterBurst,
      completedClock,
      `Burst irrigation pipe repair (${repair.fieldId})`,
      [
        {
          accountId: 'repairs',
          direction: 'debit',
          amountCents: costCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: costCents,
        },
      ],
      burstIrrigationRepairOnceKey(repair.fieldId, completedClock.yearIndex),
    );
    ledgerAfterBurst = posted.ledger;
    if (posted.posted) burstCostCents += costCents;
  }
  const weedChargeCents = weedCharges.reduce(
    (total, charge) => total + charge.cents,
    0,
  );
  const ledger =
    weedCharges.length === 0
      ? ledgerAfterBurst
      : postLedgerEntry(
          ledgerAfterBurst,
          completedClock,
          `Weed control (${weedCharges.map((charge) => charge.orderId).join(', ')})`,
          [
            {
              accountId: 'crop_protection',
              direction: 'debit',
              amountCents: weedChargeCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: weedChargeCents,
            },
          ],
        );
  return { ledger, totalChargeCents: burstCostCents + weedChargeCents };
}
