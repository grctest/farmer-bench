/** Honey storage quality action handler (split for file-size limits). */
import {
  apiaryStorageQuality,
  dryStorageSuitability,
} from '../../engine/apiary-quality.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { gradeMultiplier } from '../../engine/market-sale-paths.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  numberArg,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';
import { honeyStorageEconomics } from './registry-apiary-upkeep.ts';

// @lat: [[tool-domains#Tool domains#Bee and apiary actions]]
export function manageBeesStorage(
  state: FarmState,
  input: Record<string, unknown>,
  _context?: ToolInvocationContext,
): ToolInvocationResult {
  const honeyEntry = state.apiary.find((entry) => entry.colony.honeyKg > 0);
  const moisturePct = numberArg(
    input,
    'moisturePct',
    honeyEntry?.honeyMoisturePct ?? 17.5,
  );
  const floralPurityPct = numberArg(
    input,
    'floralPurityPct',
    honeyEntry?.honeyFloralPurityPct ?? 92,
  );
  const tempC = numberArg(input, 'tempC', honeyEntry?.storageTempC ?? 20);
  const humidityPct = numberArg(
    input,
    'humidityPct',
    honeyEntry?.storageHumidityPct ?? 55,
  );
  const days = numberArg(input, 'days', honeyEntry?.storageDays ?? 180);
  const smokeTaintPct = honeyEntry?.smokeTaintPct ?? 0;
  const rejectedSmokeTaintArg =
    input['smokeTaintPct'] === undefined ? false : true;
  const suitability = dryStorageSuitability({
    moisturePct,
    tempC,
    humidityPct,
    days,
  });
  const stored = apiaryStorageQuality({
    moisturePct,
    floralPurityPct,
    smokeTaintPct,
    tempC,
    humidityPct,
    days,
  });
  const apiary = state.apiary.map((entry) => ({
    ...entry,
    storageTempC: tempC,
    storageHumidityPct: humidityPct,
    storageDays: days,
    storedGrade: stored.grade,
    storageLossPct: stored.lossPct,
  }));
  let revaluedLots = 0;
  const inventory = state.inventory.map((lot) => {
    if (lot.productId !== 'honey_extracted') return lot;
    revaluedLots += 1;
    const priorMultiplier = gradeMultiplier(lot.grade);
    return {
      ...lot,
      grade: stored.grade,
      valueCents: Math.round(
        (lot.valueCents * gradeMultiplier(stored.grade)) /
          Math.max(0.25, priorMultiplier),
      ),
    };
  });
  // Carryover economics live in the upkeep split (file-size limits).
  const economics = honeyStorageEconomics(state, input);
  const storageCostCents = economics.oversupply.storageCostCents;
  let ledger = state.ledger;
  let finance = state.finance;
  if (storageCostCents > 0) {
    if (state.finance.cashCents < storageCostCents) {
      return {
        state,
        code: 'INSUFFICIENT_FUNDS',
        data: {
          enablingTool: 'borrow_operating_line',
          requiredCents: storageCostCents,
        },
      };
    }
    ledger = postLedgerEntry(
      state.ledger,
      state.clock,
      'Honey carryover storage',
      [
        {
          accountId: 'storage',
          direction: 'debit',
          amountCents: storageCostCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: storageCostCents,
        },
      ],
    );
    finance = {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    };
  }
  return {
    state: { ...state, apiary, inventory, ledger, finance },
    code: 'OK',
    data: {
      moisturePct,
      ...suitability,
      storedGrade: stored.grade,
      priceMultiplier: stored.priceMultiplier,
      storageLossPct: stored.lossPct,
      revaluedLots,
      ...economics,
      smokeTaintPct,
      ...(rejectedSmokeTaintArg ? { ignoredArgs: ['smokeTaintPct'] } : {}),
      ...(storageCostCents > 0 ? { storageCostCents } : {}),
    },
  };
}
