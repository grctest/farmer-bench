/** Honey storage quality action handler (split for file-size limits). */
import {
  apiaryStorageQuality,
  dryStorageSuitability,
  HONEY_STORAGE_DEFAULTS,
} from '../../engine/apiary-quality.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postLedgerEntry,
} from '../../engine/ledger.ts';
import type { FarmState } from '../../engine/state/types.ts';
import type {
  ToolInvocationContext,
  ToolInvocationResult,
} from '../registry-types.ts';
import { honeyStorageEconomics } from './registry-apiary-upkeep.ts';

const IGNORED_STORAGE_ARGS = [
  'moisturePct',
  'floralPurityPct',
  'smokeTaintPct',
  'tempC',
  'humidityPct',
  'days',
  'storageBookedLb',
  'unsoldLb',
  'channelCapLb',
  'priceCentsPerLb',
  'weeksCarried',
] as const;

// @lat: [[tool-domains#Tool domains#Bee and apiary actions]]
export function manageBeesStorage(
  state: FarmState,
  input: Record<string, unknown>,
  _context?: ToolInvocationContext,
): ToolInvocationResult {
  const honeyEntry = state.apiary.find((entry) => entry.colony.honeyKg > 0);
  const moisturePct =
    honeyEntry?.honeyMoisturePct ?? HONEY_STORAGE_DEFAULTS.moisturePct;
  const floralPurityPct =
    honeyEntry?.honeyFloralPurityPct ?? HONEY_STORAGE_DEFAULTS.floralPurityPct;
  const tempC = honeyEntry?.storageTempC ?? HONEY_STORAGE_DEFAULTS.tempC;
  const humidityPct =
    honeyEntry?.storageHumidityPct ?? HONEY_STORAGE_DEFAULTS.humidityPct;
  const days = honeyEntry?.storageDays ?? 0;
  const smokeTaintPct = honeyEntry?.smokeTaintPct ?? 0;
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
  const economics = honeyStorageEconomics(state);
  const storageCostCents = economics.oversupply.storageCostCents;
  // One carryover charge per week: repeated readout calls in the same week
  // must not drain cash, and the response says what was already posted.
  const carryoverWeek = Math.floor((state.clock.day - 1) / 7);
  const carryoverOnceKey = `honey-carryover:${state.clock.yearIndex}:${carryoverWeek}`;
  const carryoverAlreadyPosted =
    storageCostCents > 0 && hasLedgerOnceKey(state.ledger, carryoverOnceKey);
  let ledger = state.ledger;
  let finance = state.finance;
  if (storageCostCents > 0 && !carryoverAlreadyPosted) {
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
      carryoverOnceKey,
    );
    finance = {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    };
  }
  const ignoredArgs = IGNORED_STORAGE_ARGS.filter(
    (key) => input[key] !== undefined,
  );
  return {
    state: { ...state, ledger, finance },
    code: 'OK',
    data: {
      moisturePct,
      ...suitability,
      storedGrade: stored.grade,
      priceMultiplier: stored.priceMultiplier,
      storageLossPct: stored.lossPct,
      revaluedLots: 0,
      ...economics,
      smokeTaintPct,
      ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
      ...(storageCostCents > 0
        ? {
            storageCostCents,
            storageCostPostedCents: carryoverAlreadyPosted
              ? 0
              : storageCostCents,
            storageCostAlreadyPostedCents: carryoverAlreadyPosted
              ? storageCostCents
              : 0,
            storageCarryoverOnceKey: carryoverOnceKey,
          }
        : {}),
    },
  };
}
