import { money, titleCase } from '@/lib/format';
import type { FarmPlanDeskView } from './desk-views.ts';

// @lat: [[web-client#Web client#Game logic#Farm plan panel]]
/** One labelled readout on the Farm plan panel. */
export interface FarmPlanRow {
  readonly label: string;
  readonly value: string;
}

/** One enterprise's planned acres, ready for the panel table. */
export interface FarmPlanAcreageRow {
  readonly enterprise: string;
  readonly acres: string;
}

/** What the Farm plan panel can show from the published desk slice. */
export interface FarmPlanSummary {
  readonly planId: string;
  readonly planYear: string;
  readonly filed: string;
  /** Revision with the superseded plan id, or the original filing. */
  readonly version: string;
  readonly versionTone: 'original' | 'revised';
  readonly rows: readonly FarmPlanRow[];
  /** Realised actuals and variance rows from the engine's own variance figures. */
  readonly varianceRows: readonly FarmPlanRow[];
  readonly acreageRows: readonly FarmPlanAcreageRow[];
  readonly totalAcres: string;
  /** True when the desk slice carries at least one engine variance figure. */
  readonly variancePublished: boolean;
  readonly varianceNote: string;
}

export const FARM_PLAN_VARIANCE_UNPUBLISHED =
  'Not published in this desk slice; open the variance action to compare the plan with settled actuals.';

function acresLabel(acres: number): string {
  return `${Math.round(acres * 100) / 100} ac`;
}

function signedMoney(cents: number): string {
  return cents > 0 ? `+${money(cents)}` : money(cents);
}

function enterpriseLabel(id: string): string {
  return titleCase(id.replace(/([a-z0-9])([A-Z])/g, '$1 $2'));
}

/**
 * Flattens the filed plan into the panel's chips and rows. Every figure is the
 * record the engine stores; the panel never re-budgets the plan.
 */
export function farmPlanSummary(
  view: FarmPlanDeskView | undefined,
): FarmPlanSummary | undefined {
  if (view === undefined) return undefined;
  const total = view.acreageByEnterprise.reduce(
    (sum, row) => sum + row.acres,
    0,
  );
  const revision = view.revision;
  const varianceRows: FarmPlanRow[] = [
    ...(view.actualRevenueCents === undefined
      ? []
      : [{ label: 'Actual revenue', value: money(view.actualRevenueCents) }]),
    ...(view.actualExpenseCents === undefined
      ? []
      : [{ label: 'Actual expense', value: money(view.actualExpenseCents) }]),
    ...(view.revenueVarianceCents === undefined
      ? []
      : [
          {
            label: 'Revenue variance',
            value: signedMoney(view.revenueVarianceCents),
          },
        ]),
    ...(view.expenseVarianceCents === undefined
      ? []
      : [
          {
            label: 'Expense variance',
            value: signedMoney(view.expenseVarianceCents),
          },
        ]),
    ...(view.marginVarianceCents === undefined
      ? []
      : [
          {
            label: 'Margin variance',
            value: signedMoney(view.marginVarianceCents),
          },
        ]),
  ];
  return {
    planId: view.id,
    planYear: `Y${view.yearIndex + 1}`,
    filed: `Filed day ${view.filedDay}`,
    version:
      revision === undefined
        ? 'Original filing'
        : `Revision ${revision}${
            view.supersedes === undefined ? '' : ' · supersedes earlier filing'
          }`,
    versionTone: revision === undefined ? 'original' : 'revised',
    rows: [
      { label: 'Revenue intent', value: money(view.plannedRevenueCents) },
      { label: 'Expense intent', value: money(view.plannedExpenseCents) },
      { label: 'Capital intent', value: money(view.capitalIntentCents) },
    ],
    acreageRows: view.acreageByEnterprise.map((row) => ({
      enterprise: enterpriseLabel(row.enterpriseId),
      acres: acresLabel(row.acres),
    })),
    totalAcres: acresLabel(total),
    varianceRows,
    variancePublished: varianceRows.length > 0,
    varianceNote:
      varianceRows.length > 0 ? '' : FARM_PLAN_VARIANCE_UNPUBLISHED,
  };
}
