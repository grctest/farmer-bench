/** Defines agent tools for tax forms, ARC benchmarks, and construction reviews. */
import { errorMessage } from '../../core/errors.ts';
import { CALIBRATED_TAX } from '../../engine/calibrated-finance.ts';
import { recordConstructionReview } from '../../engine/compliance.ts';
import {
  arcReferenceYieldForState,
  fsaCropKey,
  parseArcBaseHistoryKey,
  recordArcBenchmark,
} from '../../engine/programs.ts';
import {
  depreciationScheduleCents,
  estimatedTaxDue,
  stateDerivedTaxPosition,
  TAX_EXTENSION_PREFIX,
  TAX_QUARTERLY_DUE_DAYS,
  type TaxAssetClass,
  validateTaxElection,
} from '../../engine/tax.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';
import { ARC_PLC_REFERENCE_CENTS } from './programs.ts';

// @lat: [[tool-catalog#Tool catalog#Money and risk#Tax and filings]]
/** Shared finance-filings tool entries constant. */
export const financeFilingsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 21.97,
    tool: {
      name: 'record_construction_review',
      domain: 'compliance',
      action: 'record_construction_review',
      phase: 'M/A/E',
      description:
        'Record a passed construction review for a crop year, satisfying the Night construction-review check for large confinements.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const yearIndex = Math.round(
          numberArg(input, 'yearIndex', state.clock.yearIndex),
        );
        if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { yearIndex },
          };
        }
        const applications = state.programsState?.applications ?? [];
        let nextApplications: string[];
        try {
          nextApplications = recordConstructionReview(applications, yearIndex);
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        return {
          state: {
            ...state,
            programsState: {
              applications: nextApplications,
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: {
            yearIndex,
            passed: true,
            alreadyRecorded: nextApplications.length === applications.length,
          },
        };
      },
    },
  },
  {
    order: 24.5,
    tool: {
      name: 'get_tax_forms',
      domain: 'finance',
      action: 'get_tax_forms',
      phase: '*',
      description:
        'Return the income-tax form readout (income, deductions with depreciation/expensing schedules, tax due, prepayments, balance/refund), the quarterly estimated-payment status, and the year-end completion state. Supports what-if inputs assetClass, assetId, method (expense|depreciate), assetCostCents, expensingLimitCents, deductionsCents and rateBps.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const rawAssetCost = input['assetCostCents'];
        const rawExpensingLimit = input['expensingLimitCents'];
        const rawRateBps = input['rateBps'];
        const nonNegativeNumber = (value: unknown) =>
          value !== undefined &&
          (typeof value !== 'number' || !Number.isFinite(value) || value < 0);
        if (
          nonNegativeNumber(rawAssetCost) ||
          nonNegativeNumber(rawExpensingLimit) ||
          nonNegativeNumber(rawRateBps)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              assetCostCents: rawAssetCost,
              expensingLimitCents: rawExpensingLimit,
            },
          };
        }
        const rawAssetClass = input['assetClass'];
        const assetClass =
          typeof rawAssetClass === 'string' &&
          Object.hasOwn(CALIBRATED_TAX.macrsLifeYears, rawAssetClass)
            ? (rawAssetClass as TaxAssetClass)
            : undefined;
        const rawAssetId = input['assetId'];
        const rawMethod = input['method'];
        const validation = validateTaxElection(state, {
          ...(assetClass === undefined ? {} : { assetClass }),
          ...(typeof rawAssetId === 'string' && rawAssetId.length > 0
            ? { assetId: rawAssetId }
            : {}),
          ...(rawMethod === 'expense' || rawMethod === 'depreciate'
            ? { method: rawMethod }
            : {}),
          ...(typeof rawExpensingLimit === 'number'
            ? { expensingLimitCents: Math.round(rawExpensingLimit) }
            : {}),
          ...(typeof rawAssetCost === 'number'
            ? { assetCostCents: Math.round(rawAssetCost) }
            : {}),
        });
        const election = validation.election;
        const rateBps = typeof rawRateBps === 'number' ? rawRateBps : 2000;
        const form = stateDerivedTaxPosition(state, rateBps, election);
        const remainingBasisCents = Math.round(
          Math.max(
            0,
            election.eligibleSpendCents - election.expensingDeductionCents,
          ),
        );
        let depreciationSchedule: readonly number[] = [];
        try {
          depreciationSchedule = depreciationScheduleCents(
            remainingBasisCents,
            election.usefulLifeYears,
          );
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        const filed = state.finance.taxLastFiled;
        const filedThisYear = filed?.yearIndex === state.clock.yearIndex;
        const extensionThisYear = (
          state.programsState?.applications ?? []
        ).includes(`${TAX_EXTENSION_PREFIX}${state.clock.yearIndex}`);
        const quarterlyDueDays = [...TAX_QUARTERLY_DUE_DAYS];
        const elapsedQuarters = quarterlyDueDays.filter(
          (day) => state.clock.day >= day,
        ).length;
        const annualDueCents =
          filed === undefined
            ? form.taxDueCents
            : estimatedTaxDue(
                {
                  incomeCents: filed.incomeCents,
                  deductionsCents: 0,
                  estimatedPaymentsCents: 0,
                },
                2000,
              );
        return {
          state,
          code: 'OK',
          data: {
            form,
            depreciationSchedule,
            depreciationCents: election.depreciationCents,
            expensingCents: election.expensingDeductionCents,
            election: {
              assetClass: election.assetClass,
              eligibleSpendCents: election.eligibleSpendCents,
              expensingLimitCents: election.expensingLimitCents,
              usefulLifeYears: election.usefulLifeYears,
              bonusDepreciationPct: election.bonusDepreciationPct,
              qualifiedFarmer: election.qualifiedFarmer,
              prepaidInputSpentCents: election.prepaidInputSpentCents,
              prepaidInputLimitCents: election.prepaidInputLimitCents,
              prepaidInputDeductionCents: election.prepaidInputCapCents,
            },
            validation: {
              ok: validation.ok,
              violations: validation.violations,
              ignoredArgs: validation.ignoredArgs,
            },
            filed: filed ?? null,
            filedThisYear,
            extensionThisYear,
            yearEndComplete: filedThisYear || extensionThisYear,
            prepaidCents: form.prepaidCents,
            quarterly: {
              dueDays: quarterlyDueDays,
              elapsedQuarters,
              suggestedQuarterlyCents: Math.round(annualDueCents / 4),
            },
          },
        };
      },
    },
  },
  {
    order: 37.5,
    tool: {
      name: 'record_arc_benchmark',
      domain: 'finance',
      action: 'record_arc_benchmark',
      phase: 'M/A/E',
      description:
        'Record per-crop ARC base history and the benchmark revenue the Night ARC/PLC posting prices ARC elections from (rates stay Lane-A review items).',
      invoke: (state, args) => {
        const input = asRecord(args);
        const crop = fsaCropKey(stringArg(input, 'crop'));
        if (crop.length === 0 || (ARC_PLC_REFERENCE_CENTS[crop] ?? 0) <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { crop, reason: 'crop has no FSA base acres' },
          };
        }
        const rawYields = input['yields'] ?? input['yieldsBuPerAcre'];
        const yieldsBuPerAcre = Array.isArray(rawYields)
          ? rawYields.map((value) =>
              typeof value === 'number'
                ? value
                : typeof value === 'string'
                  ? Number(value)
                  : Number.NaN,
            )
          : [];
        if (
          yieldsBuPerAcre.length === 0 ||
          yieldsBuPerAcre.some((value) => !Number.isFinite(value) || value <= 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { yields: rawYields, reason: 'yields must be positive' },
          };
        }
        const priceCentsPerBu = Math.round(
          numberArg(input, 'priceCentsPerBu', numberArg(input, 'price', 0)),
        );
        const referenceYieldBuPerAcre = arcReferenceYieldForState(state, crop);
        const ignoredArgs = [
          'referenceYieldBuPerAcre',
          'reference_yield',
        ].filter((name) => Object.hasOwn(input, name));
        let record: ReturnType<typeof recordArcBenchmark>;
        try {
          record = recordArcBenchmark({
            crop,
            yieldsBuPerAcre,
            priceCentsPerBu,
            latestYearIndex: state.clock.yearIndex,
            referenceYieldBuPerAcre,
          });
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        const applications = state.programsState?.applications ?? [];
        const kept = applications.filter((entry) => {
          const parsed = parseArcBaseHistoryKey(entry);
          return parsed === null || parsed.crop !== crop;
        });
        return {
          state: {
            ...state,
            programsState: {
              applications: [...kept, ...record.applicationKeys],
              funds: {
                ...(state.programsState?.funds ?? {}),
                ...record.fundEntries,
              },
            },
          },
          code: 'OK',
          data: {
            crop: record.crop,
            benchmarkCentsPerAcre: record.benchmarkCentsPerAcre,
            historyYears: record.historyYears,
            averageYieldBuPerAcre: record.averageYieldBuPerAcre,
            priceCentsPerBu: record.priceCentsPerBu,
            referenceYieldBuPerAcre,
            ignoredArgs,
          },
        };
      },
    },
  },
];
