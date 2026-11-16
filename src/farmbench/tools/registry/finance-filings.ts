/** Defines agent tools for tax forms, ARC benchmarks, and construction reviews. */
import { errorMessage } from '../../core/errors.ts';

import { recordConstructionReview } from '../../engine/compliance.ts';
import {
  parseArcBaseHistoryKey,
  recordArcBenchmark,
} from '../../engine/programs.ts';
import {
  depreciationScheduleCents,
  estimatedTaxDue,
  expensingDeductionCents,
  TAX_EXTENSION_PREFIX,
  taxFormReadout,
} from '../../engine/tax.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';
import { ARC_PLC_REFERENCE_CENTS } from './programs.ts';

// @lat: [[tool-catalog#Tool catalog#Money and risk]]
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
        'Return the income-tax form readout (income, deductions with depreciation/expensing schedules, tax due, prepayments, balance/refund), the quarterly estimated-payment status, and the year-end completion state.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const income = numberArg(input, 'incomeCents', 0);
        const deductions = numberArg(input, 'deductionsCents', 0);
        const assetCostCents = numberArg(input, 'assetCostCents', 0);
        const usefulLifeYears = numberArg(input, 'usefulLifeYears', 0);
        const expensingEligibleCents = numberArg(
          input,
          'expensingEligibleCents',
          0,
        );
        const expensingLimitCents = numberArg(input, 'expensingLimitCents', 0);
        const rateBps = Math.round(numberArg(input, 'rateBps', 2000));
        if (
          !Number.isSafeInteger(income) ||
          income < 0 ||
          !Number.isSafeInteger(deductions) ||
          deductions < 0 ||
          !Number.isSafeInteger(assetCostCents) ||
          assetCostCents < 0 ||
          !Number.isSafeInteger(usefulLifeYears) ||
          usefulLifeYears < 0 ||
          !Number.isSafeInteger(expensingEligibleCents) ||
          expensingEligibleCents < 0 ||
          !Number.isSafeInteger(expensingLimitCents) ||
          expensingLimitCents < 0 ||
          !Number.isFinite(rateBps) ||
          rateBps < 0
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { income, deductions },
          };
        }
        let depreciationCents = 0;
        let depreciationSchedule: readonly number[] = [];
        let expensingCents = 0;
        try {
          if (assetCostCents > 0 && usefulLifeYears > 0) {
            depreciationSchedule = depreciationScheduleCents(
              assetCostCents,
              usefulLifeYears,
            );
            depreciationCents = depreciationSchedule[0] ?? 0;
          }
          if (expensingEligibleCents > 0 || expensingLimitCents > 0) {
            expensingCents = expensingDeductionCents(
              expensingEligibleCents,
              expensingLimitCents,
            );
          }
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        const prepaidCents = state.finance.taxPrepaidCents ?? 0;
        const form = taxFormReadout({
          incomeCents: income,
          deductionsCents: deductions,
          depreciationCents,
          expensingCents,
          prepaidCents,
          rateBps,
        });
        const filed = state.finance.taxLastFiled;
        const filedThisYear = filed?.yearIndex === state.clock.yearIndex;
        const extensionThisYear = (
          state.programsState?.applications ?? []
        ).includes(`${TAX_EXTENSION_PREFIX}${state.clock.yearIndex}`);
        const quarterlyDueDays = [90, 180, 270, 360];
        const elapsedQuarters = quarterlyDueDays.filter(
          (day) => state.clock.day >= day,
        ).length;
        const lastAnnualDue =
          filed === undefined
            ? 0
            : estimatedTaxDue(
                {
                  incomeCents: filed.incomeCents,
                  deductionsCents: 0,
                  estimatedPaymentsCents: 0,
                },
                rateBps,
              );
        return {
          state,
          code: 'OK',
          data: {
            form,
            depreciationSchedule,
            depreciationCents,
            expensingCents,
            filed: filed ?? null,
            filedThisYear,
            extensionThisYear,
            yearEndComplete: filedThisYear || extensionThisYear,
            prepaidCents,
            quarterly: {
              dueDays: quarterlyDueDays,
              elapsedQuarters,
              suggestedQuarterlyCents: Math.round(lastAnnualDue / 4),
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
        const crop = stringArg(input, 'crop');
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
        let record: ReturnType<typeof recordArcBenchmark>;
        try {
          record = recordArcBenchmark({
            crop,
            yieldsBuPerAcre,
            priceCentsPerBu,
            latestYearIndex: state.clock.yearIndex,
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
          },
        };
      },
    },
  },
];
