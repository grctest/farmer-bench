/** Honey storage quality action handler (split for file-size limits). */
import {
  apiaryStorageQuality,
  dryStorageSuitability,
  HONEY_STORAGE_CLIMATE_MODES,
  HONEY_STORAGE_DEFAULTS,
  type HoneyStorageClimateMode,
  isHoneyStorageClimateMode,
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

/** One-time installation fee for buying a shaded or cool-dry store. */
export const HONEY_STORAGE_CLIMATE_INSTALL_CENTS: Readonly<
  Record<HoneyStorageClimateMode, number>
> = {
  ambient: 0,
  shaded: 2_500,
  cool_dry: 12_000,
};

function colonyStorageRow(entry: FarmState['apiary'][number]) {
  const moisturePct =
    entry.honeyMoisturePct ?? HONEY_STORAGE_DEFAULTS.moisturePct;
  const floralPurityPct =
    entry.honeyFloralPurityPct ?? HONEY_STORAGE_DEFAULTS.floralPurityPct;
  const tempC = entry.storageTempC ?? HONEY_STORAGE_DEFAULTS.tempC;
  const humidityPct =
    entry.storageHumidityPct ?? HONEY_STORAGE_DEFAULTS.humidityPct;
  const days = entry.storageDays ?? 0;
  const smokeTaintPct = entry.smokeTaintPct ?? 0;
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
  const climateMode = entry.honeyStorageClimate ?? 'ambient';
  return {
    colonyId: entry.colony.id,
    honeyKg: entry.colony.honeyKg,
    moisturePct,
    ...suitability,
    storedGrade: stored.grade,
    priceMultiplier: stored.priceMultiplier,
    storageLossPct: stored.lossPct,
    smokeTaintPct,
    storageTempC: tempC,
    storageHumidityPct: humidityPct,
    storageDays: days,
    storageClimate: climateMode,
    storageClimateLabel: HONEY_STORAGE_CLIMATE_MODES[climateMode].label,
    storageClimateWeeklyCostCents:
      HONEY_STORAGE_CLIMATE_MODES[climateMode].weeklyCostCents,
  };
}

// @lat: [[tool-domains#Tool domains#Bee and apiary actions]]
export function manageBeesStorage(
  state: FarmState,
  input: Record<string, unknown>,
  _context?: ToolInvocationContext,
): ToolInvocationResult {
  const requestedColonyId =
    typeof input.colonyId === 'string' ? input.colonyId : '';
  const entries =
    requestedColonyId === ''
      ? state.apiary
      : state.apiary.filter((entry) => entry.colony.id === requestedColonyId);
  if (requestedColonyId !== '' && entries.length === 0) {
    return {
      state,
      code: 'UNKNOWN_ID',
      data: { colonyId: requestedColonyId },
    };
  }
  const rows = entries.map(colonyStorageRow);
  const honeyEntry =
    entries.find((entry) => entry.colony.honeyKg > 0) ?? entries[0];
  const summary =
    honeyEntry === undefined ? undefined : colonyStorageRow(honeyEntry);
  const economics = honeyStorageEconomics(state);

  // Storage-climate control: the agent can buy a shaded or powered cool-dry
  // store, which offsets the weather that drives the storage grade. The
  // weekly running cost is settled compulsorily on the Night tick.
  let ledger = state.ledger;
  let finance = state.finance;
  let climateChangedTo: HoneyStorageClimateMode | undefined;
  let climateInstallCents = 0;
  const requestedClimate = input.storageClimate ?? input.storage_climate;
  if (requestedClimate !== undefined) {
    if (!isHoneyStorageClimateMode(requestedClimate)) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          storageClimate: requestedClimate,
          allowed: Object.keys(HONEY_STORAGE_CLIMATE_MODES),
        },
      };
    }
    const target =
      honeyEntry ?? (requestedColonyId === '' ? state.apiary[0] : entries[0]);
    if (target === undefined) {
      return {
        state,
        code: 'UNKNOWN_ID',
        data: { colonyId: requestedColonyId },
      };
    }
    const currentMode = target.honeyStorageClimate ?? 'ambient';
    if (currentMode !== requestedClimate) {
      climateInstallCents =
        HONEY_STORAGE_CLIMATE_INSTALL_CENTS[requestedClimate] ?? 0;
      if (state.finance.cashCents < climateInstallCents) {
        return {
          state,
          code: 'INSUFFICIENT_FUNDS',
          data: {
            enablingTool: 'borrow_operating_line',
            requiredCents: climateInstallCents,
          },
        };
      }
      if (climateInstallCents > 0) {
        ledger = postLedgerEntry(
          ledger,
          state.clock,
          `Honey store climate control (${HONEY_STORAGE_CLIMATE_MODES[requestedClimate].label})`,
          [
            {
              accountId: 'storage',
              direction: 'debit',
              amountCents: climateInstallCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: climateInstallCents,
            },
          ],
        );
        finance = {
          ...state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        };
      }
      climateChangedTo = requestedClimate;
    }
  }

  const storageCostCents = economics.oversupply.storageCostCents;
  // One carryover charge per week: repeated readout calls in the same week
  // must not drain cash, and the response says what was already posted.
  const carryoverWeek = Math.floor((state.clock.day - 1) / 7);
  const carryoverOnceKey = `honey-carryover:${state.clock.yearIndex}:${carryoverWeek}`;
  const carryoverAlreadyPosted =
    storageCostCents > 0 && hasLedgerOnceKey(ledger, carryoverOnceKey);
  if (storageCostCents > 0 && !carryoverAlreadyPosted) {
    if (finance.cashCents < storageCostCents) {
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
      ledger,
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
      ...finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    };
  }
  const ignoredArgs = IGNORED_STORAGE_ARGS.filter(
    (key) => input[key] !== undefined,
  );
  const apiary =
    climateChangedTo === undefined
      ? state.apiary
      : state.apiary.map((entry) =>
          entry.colony.id ===
          (honeyEntry?.colony.id ??
            (requestedColonyId === '' ? state.apiary[0]?.colony.id : undefined))
            ? { ...entry, honeyStorageClimate: climateChangedTo }
            : entry,
        );
  const colonyId =
    honeyEntry?.colony.id ??
    (requestedColonyId === '' ? state.apiary[0]?.colony.id : undefined);
  const worstRow = rows.reduce<ReturnType<typeof colonyStorageRow> | undefined>(
    (worst, row) => {
      if (worst === undefined) return row;
      return row.priceMultiplier < worst.priceMultiplier ? row : worst;
    },
    undefined,
  );
  const data: Record<string, unknown> = {
    colonyId,
    colonies: rows,
    worstColonyId: worstRow?.colonyId ?? null,
    worstStoredGrade: worstRow?.storedGrade ?? null,
    ...economics,
    ...(climateChangedTo === undefined
      ? {}
      : {
          storageClimateChangedTo: climateChangedTo,
          storageClimateInstallCents: climateInstallCents,
        }),
    ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
    ...(storageCostCents > 0
      ? {
          storageCostCents,
          storageCostPostedCents: carryoverAlreadyPosted ? 0 : storageCostCents,
          storageCostAlreadyPostedCents: carryoverAlreadyPosted
            ? storageCostCents
            : 0,
          storageCarryoverOnceKey: carryoverOnceKey,
        }
      : {}),
    ...(summary === undefined
      ? {}
      : {
          moisturePct: summary.moisturePct,
          keepable: summary.keepable,
          lossPct: summary.lossPct,
          gradeAfterDays: summary.gradeAfterDays,
          issues: summary.issues,
          storedGrade: summary.storedGrade,
          priceMultiplier: summary.priceMultiplier,
          storageLossPct: summary.storageLossPct,
          smokeTaintPct: summary.smokeTaintPct,
          storageTempC: summary.storageTempC,
          storageHumidityPct: summary.storageHumidityPct,
          storageDays: summary.storageDays,
          storageClimate: summary.storageClimate,
          storageClimateLabel: summary.storageClimateLabel,
          storageClimateWeeklyCostCents: summary.storageClimateWeeklyCostCents,
        }),
  };
  return {
    state: { ...state, apiary, ledger, finance },
    code: 'OK',
    data,
  };
}
