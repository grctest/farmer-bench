import type { SimClock } from './clock.ts';
import { postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';
import {
  type BurstRepairRecord,
  burstPipeOutcome,
  totalBurstRepairCostCents,
} from './water-rights.ts';

// @lat: [[crop-operations#Agronomy charge settlement]]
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
  const burstOutcomes = burstRepairs.map((repair) =>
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
        },
  );
  const burstCostCents = totalBurstRepairCostCents(burstOutcomes);
  const ledgerAfterBurst =
    burstRepairs.length === 0
      ? startingLedger
      : postLedgerEntry(
          startingLedger,
          completedClock,
          `Burst irrigation pipe repair (${burstRepairs.map((repair) => repair.fieldId).join(', ')})`,
          [
            {
              accountId: 'repairs',
              direction: 'debit',
              amountCents: burstCostCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: burstCostCents,
            },
          ],
        );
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
