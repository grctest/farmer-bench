import { type ReactNode, useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import {
  CalendarStrip,
  type LedgerRow,
  LedgerTable,
  MetricGauge,
  MoneyValue,
  Receipt,
  type ReceiptRow,
} from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  carryoverDelta,
  carryoverGroups,
  carryoverRows,
} from '@/game/carryover-plan';
import {
  farmPlanDesk,
  type LenderDeskView,
  lenderDesk,
  type TaxDeskView,
  taxDesk,
} from '@/game/desk-views';
import { GLOSSARY } from '@/game/glossary';
import { toolCapabilityLabel } from '@/game/entity-label';
import { farmPlanSummary } from '@/game/farm-plan-panel.ts';
import {
  borrowingBase,
  type CovenantRow,
  coopCapital,
  covenantRows,
  creditLine,
  EMERGENCY_MICRO_LOAN_PREFIX,
  type EmergencyCredit,
  emergencyCredit,
  financeCalendar,
  collateralRows as financeCollateralRows,
  loanRows,
  navBreakdown,
  type ObligationSeverity,
  obligationRows,
  policyDetail,
  policyRows,
} from '@/game/finance-plan';
import { asRecord } from '@/game/format.ts';
import { explainCode } from '@/game/language';
import { liveMetricsFor } from '@/game/record-context';
import { toolLabel } from '@/game/tool-labels';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types.ts';
import { InsuranceClaimWizard } from './insurance-claim-wizard';

// @lat: [[web-client#Web client#Components#Finance desk]]
const FINANCE_KIND =
  /loan|credit|policy|contract|position|option|lease|application|settlement|receipt|finance|program/i;
const FINANCE_ACTION =
  /loan|credit|financ|insurance|policy|tax|ledger|cash|borrow|repay|collateral|covenant/i;
const RECEIPT_KEY =
  /balance|rate|due|collateral|insured|status|principal|interest|premium|coverage|limit|maturity|payment|apr|apy|term/i;
const ESTIMATE_KEY =
  /estimat|project|forecast|accrued|accrual|preview|indicative|unsettled|pending|remaining|scheduled|expected/i;
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';

/** Urgency sections for the obligations wall, in engine severity order. */
const OBLIGATION_GROUPS: readonly {
  readonly id: ObligationSeverity;
  readonly label: string;
}[] = [
  { id: 'overdue', label: 'Overdue' },
  { id: 'critical', label: 'Critical' },
  { id: 'soon', label: 'Soon' },
  { id: 'later', label: 'Later' },
  { id: 'undated', label: 'Undated' },
];
const MUTED = 'text-muted-foreground';

type Scalar = string | number | boolean;
type Tone = 'default' | 'success' | 'warning' | 'danger';
type Labelled = { readonly label: string; readonly value: Scalar };
type Deadline = {
  readonly deadline: Record<string, unknown>;
  readonly days: number | undefined;
};

function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/bps$/i.test(key)) return `${Math.round(value) / 100}%`;
  if (/cents$/i.test(key)) return money(value);
  const rounded = Math.round(value * 100) / 100;
  return /pct|percent/i.test(key) ? `${rounded}%` : String(rounded);
}

const num = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined;

function deadlineLine({ deadline, days }: Deadline): string {
  const amount = num(deadline['amountCents']);
  const tool = deadline['enablingTool'];
  const emergency = String(deadline['id'] ?? '').startsWith(
    `term_loan:due:${EMERGENCY_MICRO_LOAN_PREFIX}`,
  );
  const parts = [
    emergency
      ? 'Emergency loan due'
      : titleCase(String(deadline['kind'] ?? 'deadline')),
  ];
  if (days !== undefined) parts.push(`in ${days}d`);
  if (amount !== undefined) parts.push(money(amount));
  if (typeof tool === 'string') parts.push(tool);
  return parts.join(' · ');
}

function prefillFor(
  action: GameActionView,
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const snake = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const names = [record.kind, snake, 'loan', 'policy'];
  const key = action.propertyKeys.find((entry) =>
    names.some((name) => entry === `${name}_id` || entry === `${name}Id`),
  );
  return key === undefined ? {} : { [key]: record.id };
}

function collateralOf(record: EntityRecordView): number {
  let total = 0;
  for (const [key, value] of Object.entries(record.fields ?? {})) {
    if (
      typeof value === 'number' &&
      /collateral/i.test(key) &&
      /cents|value/i.test(key)
    ) {
      total += value;
    }
  }
  return total;
}

const toneFor = (pct: number, warn: number, danger: number): Tone =>
  pct >= danger ? 'danger' : pct >= warn ? 'warning' : 'success';

function gauge(label: string, pct: number, tone: Tone) {
  return {
    label: `${label} · derived`,
    value: Math.round(pct * 10) / 10,
    tone,
  };
}

function MetricList({
  title,
  entries,
}: {
  title: string;
  entries: readonly Labelled[];
}) {
  return (
    <div>
      <h4 className={HEADING}>{title}</h4>
      {entries.length === 0 ? (
        <p className={`text-xs ${MUTED}`}>Nothing reported for this record.</p>
      ) : (
        <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
          {entries.map((entry, index) => (
            <div key={`${entry.label}-${index}`} className="contents">
              <dt className={MUTED}>{titleCase(entry.label)}</dt>
              <dd className="text-right tabular-nums">
                {formatValue(entry.label, entry.value)}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card size="sm" className="gap-2 px-4">
      <h2 className="text-sm font-medium">{title}</h2>
      {children}
    </Card>
  );
}

function receiptRow({ label, value }: Labelled): ReceiptRow {
  const state = ESTIMATE_KEY.test(label) ? 'estimate' : 'settled';
  return {
    label: `${titleCase(label)} · ${state}`,
    value:
      typeof value === 'number' && /cents$/i.test(label) ? (
        <MoneyValue cents={value} state={state} />
      ) : (
        <span className="tabular-nums">{formatValue(label, value)}</span>
      ),
    ...(state === 'estimate' ? { kind: 'info' as const } : {}),
  };
}

const NOT_REPORTED = <span className={MUTED}>not reported</span>;

function CovenantBadge({ status }: { status: CovenantRow['status'] }) {
  const variant =
    status === 'breach'
      ? 'destructive'
      : status === 'watch'
        ? 'secondary'
        : 'outline';
  return (
    <Badge
      variant={variant}
      className={status === 'unknown' ? MUTED : 'uppercase'}
    >
      {status}
    </Badge>
  );
}

function DaysLeft({ days }: { days: number | undefined }) {
  if (days === undefined) return NOT_REPORTED;
  if (days < 0) {
    return (
      <span className="text-destructive tabular-nums">
        {Math.abs(days)}d overdue
      </span>
    );
  }
  return <span className="tabular-nums">{days}d</span>;
}

function dayCountdown(
  targetYear: number | undefined,
  targetDay: number | undefined,
  yearIndex: number,
  day: number,
): number | undefined {
  if (targetYear === undefined || targetDay === undefined) return undefined;
  return (targetYear - yearIndex) * 365 + (targetDay - day);
}

function countdownLabel(days: number | undefined): string {
  if (days === undefined) return '';
  if (days < 0) return ` · ${Math.abs(days)}d overdue`;
  if (days === 0) return ' · today';
  return ` · in ${days}d`;
}

function covenantFigure(covenant: string, value: number): string {
  if (!Number.isFinite(value)) return '∞';
  if (covenant === 'min_working_capital' || covenant === 'capex_cap') {
    return money(value);
  }
  if (covenant === 'max_debt_to_nav' || covenant === 'min_current_ratio') {
    return value.toFixed(2);
  }
  return value > 0 ? 'yes' : 'no';
}

function LenderShelfCard({
  lender,
  actions,
  onOpenAction,
}: {
  lender: LenderDeskView;
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const statusAction = actions.find(
    (action) => action.toolName === lender.enablingTool,
  );
  const payoffAction = actions.find(
    (action) => action.toolName === lender.payoffEnablingTool,
  );
  const releaseAction = actions.find(
    (action) => action.toolName === 'release_lien',
  );
  return (
    <Panel title="Lender shelf">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <Badge variant={lender.enforcementActive ? 'destructive' : 'outline'}>
          {lender.enforcementActive ? 'Enforcement active' : 'No enforcement'}
        </Badge>
        <span className="tabular-nums">
          Advance {money(lender.advanceCents)}
          {lender.advancePct === undefined
            ? ''
            : ` (${lender.advancePct}% of collateral)`}
        </span>
        <span className={`tabular-nums ${MUTED}`}>
          Receipted grain {money(lender.receiptedGrainCents)}
        </span>
        <span className={`tabular-nums ${MUTED}`}>
          Covenant check day {lender.nextCovenantCheckDay}
        </span>
        {statusAction === undefined ? null : (
          <Button
            size="sm"
            variant="outline"
            className="ml-auto"
            onClick={() => onOpenAction(statusAction.id)}
          >
            {statusAction.label}
          </Button>
        )}
      </div>
      <p className={`text-xs ${MUTED}`}>
        Payoff-ready lots: {lender.payoffReadyIds.length} · released liens:{' '}
        {lender.releasedLienIds.length}
        {lender.payoffEnablingTool === undefined
          ? ''
          : ` · payoff via ${toolCapabilityLabel(lender.payoffEnablingTool)}`}
      </p>
      {lender.reviewWindow === undefined ? null : (
        <p className={`text-[11px] ${MUTED}`}>
          Review window {lender.reviewWindow.open ? 'open' : 'closed'} · days{' '}
          {lender.reviewWindow.openDay}–{lender.reviewWindow.closeDay} · line
          due day {lender.reviewWindow.operatingLineDueDay}
          {lender.cureWindowDays === undefined
            ? ''
            : ` · cure window ${lender.cureWindowDays}d`}
        </p>
      )}
      {lender.standingBand === undefined ? null : (
        <p className={`text-[11px] ${MUTED}`}>
          Standing {lender.standingBand}
          {lender.rating === undefined ? '' : ` · rating ${lender.rating}`}
          {lender.openBreaches === undefined
            ? ''
            : ` · open breaches ${lender.openBreaches}`}
          {lender.packageComplete === undefined
            ? ''
            : ` · package ${lender.packageComplete ? 'complete' : 'incomplete'}`}
        </p>
      )}
      {lender.enforcement === undefined || !lender.enforcement.active ? null : (
        <div className="mt-2 rounded-md border border-destructive/40 p-2 text-[11px]">
          <p className="font-medium text-destructive">
            Enforcement: what happens next
          </p>
          {lender.enforcement.reasons.length === 0 ? null : (
            <ul className="mt-1 list-disc pl-4">
              {lender.enforcement.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          )}
          <p className={`mt-1 ${MUTED}`}>
            The lender can demand cure, charge a waiver fee and step the rate
            up.
            {lender.enforcement.waiverFeeCents === undefined
              ? ''
              : ` Waiver fee ${money(lender.enforcement.waiverFeeCents)}.`}
            {lender.enforcement.rateStepUpPts === undefined
              ? ''
              : ` Rate step-up +${lender.enforcement.rateStepUpPts} pts.`}
            {lender.enforcement.cureByDay === undefined
              ? ''
              : ` Cure by day ${lender.enforcement.cureByDay}.`}
            {lender.enforcement.lineFrozen === true
              ? ' The operating line did not roll and is frozen.'
              : ''}
            {lender.enforcement.defaultedLoanId === undefined
              ? ''
              : ` Defaulted term loan ${lender.enforcement.defaultedLoanId}.`}
          </p>
          {lender.enforcement.cureTools === undefined ? null : (
            <div className="mt-1 flex flex-wrap items-center gap-1">
              <span className={MUTED}>Exit enforcement:</span>
              {lender.enforcement.cureTools.map((tool) => {
                const action = actions.find(
                  (candidate) => candidate.toolName === tool,
                );
                return action === undefined ? null : (
                  <Button
                    key={tool}
                    size="sm"
                    variant="outline"
                    onClick={() => onOpenAction(action.id)}
                  >
                    {action.label}
                  </Button>
                );
              })}
            </div>
          )}
        </div>
      )}
      {lender.missingPackageDocuments === undefined ? null : (
        <div className="mt-2 rounded-md border border-border p-2 text-[11px]">
          <p className="font-medium">Review package: missing documents</p>
          <ul className="mt-1 list-disc pl-4">
            {lender.missingPackageDocuments.map((document) => (
              <li key={document}>
                {titleCase(document.replace(/[_-]+/g, ' '))}
              </li>
            ))}
          </ul>
        </div>
      )}
      {lender.covenants === undefined ||
      lender.covenants.length === 0 ? null : (
        <div className="mt-2 overflow-auto">
          <table className="w-full text-xs tabular-nums">
            <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
              Covenant tests the lender runs at review and again on day{' '}
              {lender.nextCovenantCheckDay}
            </caption>
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th scope="col" className="py-1 font-medium">
                  Covenant
                </th>
                <th scope="col" className="py-1 text-right font-medium">
                  Threshold
                </th>
                <th scope="col" className="py-1 text-right font-medium">
                  Observed
                </th>
                <th scope="col" className="py-1 text-right font-medium">
                  Headroom
                </th>
                <th scope="col" className="py-1 font-medium">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {lender.covenants.map((row) => (
                <tr key={row.covenant} className="border-b border-border/50">
                  <th scope="row" className="py-1 text-left font-normal">
                    {titleCase(row.covenant.replace(/[_-]+/g, ' '))}
                  </th>
                  <td className="py-1 text-right">
                    {covenantFigure(row.covenant, row.threshold)}
                  </td>
                  <td className="py-1 text-right">
                    {covenantFigure(row.covenant, row.observed)}
                  </td>
                  <td className="py-1 text-right">
                    {row.headroom === undefined
                      ? 'not published'
                      : covenantFigure(row.covenant, Math.abs(row.headroom))}
                  </td>
                  <td className="py-1">
                    {row.status === 'breach' || row.breached ? (
                      <Badge variant="destructive">Breached</Badge>
                    ) : row.status === 'watch' ? (
                      <Badge variant="outline">Watch</Badge>
                    ) : (
                      'Pass'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {lender.pledgedLots.length === 0 ? (
        <p className={`text-xs ${MUTED}`}>
          No pledged lots. Pledge a receipted lot to raise the borrowing base.
        </p>
      ) : (
        <div className="overflow-auto">
          <table className="w-full text-xs tabular-nums">
            <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
              Pledged lots, their value and lien state
            </caption>
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th scope="col" className="py-1 font-medium">
                  Lot
                </th>
                <th scope="col" className="py-1 text-right font-medium">
                  Value
                </th>
                <th scope="col" className="py-1 font-medium">
                  Receipt
                </th>
                <th scope="col" className="py-1 font-medium">
                  Payoff
                </th>
                <th scope="col" className="py-1 font-medium">
                  Lien
                </th>
                <th scope="col" className="py-1 font-medium">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {lender.pledgedLots.map((lot, lotIndex) => (
                <tr key={lot.lotId} className="border-b border-border/50">
                  <th scope="row" className="py-1 text-left font-normal">
                    <span>
                      {lot.productId === undefined
                        ? `Pledged lot ${lotIndex + 1}`
                        : titleCase(lot.productId.replace(/[_-]+/g, ' '))}
                    </span>
                    {lot.quantity === undefined ? null : (
                      <span className="block text-[10px] text-muted-foreground">
                        {lot.quantity} {lot.unit ?? ''}
                      </span>
                    )}
                    <span className="block text-[10px] text-muted-foreground">
                      In storage ·{' '}
                      {lot.warehouseReceipt ? 'receipted' : 'no receipt'} ·{' '}
                      {lot.payoffReady ? 'payoff ready' : 'payoff held'} ·{' '}
                      {lot.lienReleased ? 'lien released' : 'lien active'}
                    </span>
                  </th>
                  <td className="py-1 text-right">{money(lot.valueCents)}</td>
                  <td className="py-1">
                    {lot.warehouseReceipt ? 'yes' : 'no'}
                  </td>
                  <td className="py-1">{lot.payoffReady ? 'ready' : 'held'}</td>
                  <td className="py-1">
                    {lot.lienReleased ? 'released' : 'active'}
                  </td>
                  <td className="py-1">
                    <div className="flex flex-wrap gap-1">
                      {payoffAction === undefined || !lot.payoffReady ? null : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            onOpenAction(payoffAction.id, {
                              collateral_id: lot.lotId,
                            })
                          }
                        >
                          Pay off
                        </Button>
                      )}
                      {releaseAction === undefined ||
                      !lot.payoffReady ||
                      lot.lienReleased ? null : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            onOpenAction(releaseAction.id, {
                              collateral_id: lot.lotId,
                            })
                          }
                        >
                          Release
                        </Button>
                      )}
                      {payoffAction === undefined &&
                      releaseAction === undefined ? (
                        <span className={MUTED}>-</span>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

function CreditBuildCard({ build }: { build: Record<string, unknown> }) {
  if (Object.keys(build).length === 0) return null;
  const primePct = num(build['primePct']);
  const rateBps = num(build['rateBps']);
  const rating =
    typeof build['rating'] === 'string' ? build['rating'] : undefined;
  const product =
    typeof build['product'] === 'string' ? build['product'] : undefined;
  const standingScore = num(build['standingScore']);
  const standingFactor = num(build['standingFactor']);
  const rolloverDay = num(build['rolloverDay']);
  const denialOnRecord = build['denialOnRecord'] === true;
  const lines: { readonly label: string; readonly value: string }[] = [
    ...(primePct === undefined
      ? []
      : [{ label: 'Prime', value: `${primePct}%` }]),
    ...(rateBps === undefined
      ? []
      : [{ label: 'Rate', value: `${Math.round(rateBps) / 100}%` }]),
    ...(rating === undefined ? [] : [{ label: 'Rating', value: rating }]),
    ...(product === undefined
      ? []
      : [{ label: 'Product', value: titleCase(product) }]),
    ...(standingScore === undefined
      ? []
      : [{ label: 'Lender standing', value: String(standingScore) }]),
    ...(standingFactor === undefined
      ? []
      : [{ label: 'Standing factor', value: `×${standingFactor}` }]),
    ...(rolloverDay === undefined
      ? []
      : [{ label: 'Rollover day', value: String(rolloverDay) }]),
    ...(denialOnRecord ? [{ label: 'Denial on record', value: 'yes' }] : []),
  ];
  if (lines.length === 0) return null;
  return (
    <Panel title="Credit build">
      <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs sm:grid-cols-4">
        {lines.map((line) => (
          <div key={line.label} className="contents">
            <dt className={MUTED}>{line.label}</dt>
            <dd className="text-right tabular-nums">{line.value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

function AncillaryIncomeCard({
  income,
}: {
  income: Record<string, unknown>;
}) {
  const seasonIncomeCents = num(income['seasonIncomeCents']);
  const seasonCapCents = num(income['seasonCapCents']);
  if (seasonIncomeCents === undefined || seasonCapCents === undefined) {
    return null;
  }
  const sharePct = num(income['sharePct']) ?? 0;
  const remainingCents = num(income['remainingCents']) ?? 0;
  const atCap = income['atCap'] === true;
  return (
    <Panel title="Ancillary income">
      <MetricGauge
        label="Ancillary season cap used · derived"
        value={sharePct}
        tone={toneFor(sharePct, 60, 90)}
      />
      <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs sm:grid-cols-4">
        <div className="contents">
          <dt className={MUTED}>Booked this season</dt>
          <dd className="text-right tabular-nums">
            <MoneyValue cents={seasonIncomeCents} />
          </dd>
        </div>
        <div className="contents">
          <dt className={MUTED}>Season cap</dt>
          <dd className="text-right tabular-nums">
            <MoneyValue cents={seasonCapCents} />
          </dd>
        </div>
        <div className="contents">
          <dt className={MUTED}>Headroom</dt>
          <dd className="text-right tabular-nums">
            <MoneyValue cents={remainingCents} />
          </dd>
        </div>
      </dl>
      <p className={`mt-1 text-xs ${MUTED}`}>
        {atCap
          ? 'Season ancillary cap reached: further off-farm or custom work is not payable.'
          : 'Off-farm wages and custom work are capped so they buffer a bad year without dominating the run.'}
      </p>
    </Panel>
  );
}

function InformationFeesCard({
  fees,
}: {
  fees: readonly Record<string, unknown>[];
}) {
  if (fees.length === 0) return null;
  return (
    <Panel title="Information spend">
      <table className="w-full text-xs tabular-nums">
        <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
          Subscription and advice-visit charges itemised from the ledger
        </caption>
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th scope="col" className="py-1 font-medium">
              Category
            </th>
            <th scope="col" className="py-1 font-medium">
              Source
            </th>
            <th scope="col" className="py-1 text-right font-medium">
              Entries
            </th>
            <th scope="col" className="py-1 text-right font-medium">
              Last day
            </th>
            <th scope="col" className="py-1 text-right font-medium">
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {fees.map((fee, index) => {
            const category = fee['category'];
            const label = fee['label'];
            const totalCents = num(fee['totalCents']);
            const entries = num(fee['entries']);
            const lastDay = num(fee['lastDay']);
            return (
              <tr
                key={`${String(category)}:${String(label)}:${index}`}
                className="border-b border-border/50"
              >
                <th scope="row" className="py-1 text-left font-normal">
                  {typeof category === 'string' ? category : 'fee'}
                </th>
                <td className="py-1">
                  {typeof label === 'string' ? toolCapabilityLabel(label) : '—'}
                </td>
                <td className="py-1 text-right">{entries ?? '—'}</td>
                <td className="py-1 text-right">{lastDay ?? '—'}</td>
                <td className="py-1 text-right">
                  {totalCents === undefined ? '—' : money(totalCents)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Panel>
  );
}

function TaxCard({
  tax,
  actions,
  onOpenAction,
}: {
  tax: TaxDeskView;
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const verbs = ['file_tax_return', 'pay_estimated_tax', 'set_tax_election']
    .flatMap((tool) => {
      const action = actions.find(
        (entry) => entry.toolName === tool && entry.available,
      );
      return action === undefined ? [] : [action];
    })
    .slice(0, 3);
  const lines: readonly {
    readonly label: string;
    readonly value: number | undefined;
  }[] = [
    { label: 'Income', value: tax.incomeCents },
    { label: 'Tax due', value: tax.taxDueCents },
    { label: 'Prepaid', value: tax.prepaidCents },
    { label: 'Balance due', value: tax.balanceDueCents },
    { label: 'Refund', value: tax.refundCents },
  ];
  return (
    <Panel title="Tax sheet">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <Badge variant={tax.filedThisYear ? 'outline' : 'secondary'}>
          {tax.filedThisYear ? 'Return filed' : 'Return not filed'}
        </Badge>
        {tax.extensionThisYear ? (
          <Badge variant="outline">Extension on file</Badge>
        ) : null}
        {verbs.map((action) => (
          <Button
            key={action.id}
            size="sm"
            variant="outline"
            onClick={() => onOpenAction(action.id)}
          >
            {action.label}
          </Button>
        ))}
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs sm:grid-cols-4">
        {lines.map((line) => (
          <div key={line.label} className="contents">
            <dt className={MUTED}>{line.label}</dt>
            <dd className="text-right tabular-nums">
              {line.value === undefined ? (
                <span className={MUTED}>Not published</span>
              ) : (
                money(line.value)
              )}
            </dd>
          </div>
        ))}
      </dl>
      {tax.election === undefined ? null : (
        <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 border-t pt-1 text-xs sm:grid-cols-3">
          <div className="contents">
            <dt className={MUTED}>Asset class</dt>
            <dd className="text-right">{tax.election.assetClass}</dd>
          </div>
          <div className="contents">
            <dt className={MUTED}>MACRS life</dt>
            <dd className="text-right tabular-nums">
              {tax.election.usefulLifeYears} yr
            </dd>
          </div>
          <div className="contents">
            <dt className={MUTED}>Bonus depreciation</dt>
            <dd className="text-right tabular-nums">
              {tax.election.bonusDepreciationPct}%
            </dd>
          </div>
          <div className="contents">
            <dt className={MUTED}>§179 eligible basis</dt>
            <dd className="text-right tabular-nums">
              {money(tax.election.eligibleSpendCents)}
            </dd>
          </div>
          <div className="contents">
            <dt className={MUTED}>§179 expensing limit</dt>
            <dd className="text-right tabular-nums">
              {money(tax.election.expensingLimitCents)}
            </dd>
          </div>
          <div className="contents">
            <dt className={MUTED}>Depreciation</dt>
            <dd className="text-right tabular-nums">
              {money(tax.election.depreciationCents)}
            </dd>
          </div>
          <div className="contents">
            <dt className={MUTED}>Prepaid input cap</dt>
            <dd className="text-right tabular-nums">
              {money(tax.election.prepaidInputCapCents)}
            </dd>
          </div>
          <div className="contents">
            <dt className={MUTED}>Ag assessment</dt>
            <dd className="text-right tabular-nums">
              {money(tax.election.agAssessmentCentsPerAcre)}/ac
            </dd>
          </div>
          <div className="contents">
            <dt className={MUTED}>Qualified farmer</dt>
            <dd className="text-right">
              {tax.election.qualifiedFarmer ? 'yes' : 'no'}
            </dd>
          </div>
        </dl>
      )}
      {tax.propertyTax === undefined ? null : (
        <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 border-t pt-1 text-xs sm:grid-cols-3">
          <div className="contents">
            <dt className={MUTED}>Property tax status</dt>
            <dd className="text-right">{tax.propertyTax.status}</dd>
          </div>
          <div className="contents">
            <dt className={MUTED}>Owned acres assessed</dt>
            <dd className="text-right tabular-nums">
              {tax.propertyTax.ownedAcres} ac
            </dd>
          </div>
          <div className="contents">
            <dt className={MUTED}>Assessment</dt>
            <dd className="text-right tabular-nums">
              {money(tax.propertyTax.assessmentCentsPerAcre)}/ac
            </dd>
          </div>
          <div className="contents">
            <dt className={MUTED}>Annual property tax</dt>
            <dd className="text-right tabular-nums">
              {money(tax.propertyTax.accruedCents)}
            </dd>
          </div>
          <div className="contents">
            <dt className={MUTED}>Installments paid</dt>
            <dd className="text-right tabular-nums">
              {tax.propertyTax.installmentsPaid} of{' '}
              {tax.propertyTax.installmentCount}
            </dd>
          </div>
          <div className="contents">
            <dt className={MUTED}>Paid / unpaid</dt>
            <dd className="text-right tabular-nums">
              {money(tax.propertyTax.paidCents)} paid ·{' '}
              {money(tax.propertyTax.unpaidCents)} unpaid
            </dd>
          </div>
          <div className="contents">
            <dt className={MUTED}>First / second installment</dt>
            <dd className="text-right tabular-nums">
              {money(tax.propertyTax.firstInstallmentCents)} ·{' '}
              {money(tax.propertyTax.secondInstallmentCents)}
            </dd>
          </div>
        </dl>
      )}
      <p className={`text-[11px] ${MUTED}`}>
        Engine figures for the year to date. The balance is what remains after
        prepaid tax; this sheet never estimates a liability.
      </p>
    </Panel>
  );
}

function EmergencyCreditCard({
  context,
  actions,
  onOpenAction,
  credit,
}: {
  context: DeskProps['context'];
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
  credit: EmergencyCredit;
}) {
  const [termsOpen, setTermsOpen] = useState(false);
  const { day, yearIndex } = context.session;
  const cashCents = context.finance.cashCents;
  const loan = credit.loans.find((row) => row.defaulted) ?? credit.loans[0];
  const receipt = credit.defaultReceipt;
  const drawAction = actions.find(
    (action) => action.toolName === 'request_emergency_micro',
  );
  const repayAction = actions.find(
    (action) => action.toolName === 'repay_term_loan',
  );
  const solvencyAction = actions.find(
    (action) => action.toolName === 'get_insolvency_status',
  );
  const dueInDays = dayCountdown(
    loan?.dueYearIndex,
    loan?.dueDay,
    yearIndex,
    day,
  );
  const nextChargeInDays = dayCountdown(
    loan?.nextChargeYearIndex,
    loan?.nextChargeDay,
    yearIndex,
    day,
  );
  const drawDueDay = day + (credit.periodDays ?? 10);
  const drawDueDayOfYear = drawDueDay > 365 ? drawDueDay - 365 : drawDueDay;
  const gapCents = Math.max(0, -cashCents);
  const drawPrefill =
    gapCents > 0
      ? { amountCents: Math.min(credit.capCents ?? gapCents, gapCents) }
      : {};
  const rateLine = (
    <>
      <span className="font-medium">
        {credit.periodRatePct === undefined
          ? NOT_REPORTED
          : `${credit.periodRatePct}%`}
      </span>{' '}
      every {credit.periodDays ?? 10} days · about{' '}
      <span className="font-medium">
        {credit.annualEquivalentPct === undefined
          ? NOT_REPORTED
          : `${credit.annualEquivalentPct}%`}
      </span>{' '}
      a year
    </>
  );
  return (
    <Panel title="Emergency credit">
      {credit.negativeCashDays === undefined ? null : (
        <p className="mb-1 text-xs text-muted-foreground">
          Distress clock: {credit.negativeCashDays} consecutive day(s) negative
          {credit.distressFeeThresholdDays === undefined
            ? ''
            : ` of ${credit.distressFeeThresholdDays} before the forced fee`}
          {credit.distressFeeCents === undefined
            ? ''
            : ` (${money(credit.distressFeeCents)})`}
          {credit.distressFeePosted === true
            ? ' · fee already posted this year'
            : ''}
          .
        </p>
      )}
      {loan === undefined && credit.distressReason === undefined ? (
        <p className={`text-sm ${MUTED}`}>
          No emergency loan. This option appears only when cash is short.
        </p>
      ) : loan === undefined ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="destructive">Cash short</Badge>
            <span className="tabular-nums">{money(cashCents)}</span>
            <span className={`text-xs ${MUTED}`}>
              {credit.distressReason === undefined
                ? 'Cash is short this turn.'
                : explainCode(credit.distressReason)}
            </span>
          </div>
          <p className="text-xs">
            Borrow up to{' '}
            <span className="font-medium tabular-nums">
              {money(credit.capCents)}
            </span>
            . Repay by day {drawDueDayOfYear}
            {drawDueDay > 365 ? ' next year' : ''}
            {credit.periodDays === undefined
              ? ' (estimated: no term is published, 10 days assumed)'
              : ' (from the published term)'}
            .
          </p>
          <p className="text-lg tabular-nums">{rateLine}</p>
          <p className={`text-xs ${MUTED}`}>
            This is short-term money. The charge repeats every{' '}
            {credit.periodDays ?? 10} days.
          </p>
          <div className="flex flex-wrap gap-1.5">
            <Button
              size="sm"
              disabled={drawAction === undefined || !drawAction.available}
              title={drawAction?.reason ?? 'Draw the emergency loan'}
              onClick={() =>
                drawAction === undefined
                  ? undefined
                  : onOpenAction(drawAction.id, drawPrefill)
              }
            >
              Draw
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={
                solvencyAction === undefined || !solvencyAction.available
              }
              onClick={() =>
                solvencyAction === undefined
                  ? undefined
                  : onOpenAction(solvencyAction.id)
              }
            >
              View solvency status
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={
                loan.defaulted
                  ? 'destructive'
                  : dueInDays !== undefined && dueInDays <= 3
                    ? 'secondary'
                    : 'outline'
              }
            >
              {loan.defaulted
                ? 'Default recorded'
                : dueInDays !== undefined && dueInDays <= 3
                  ? 'Due soon'
                  : 'Open loan'}
            </Badge>
            <span className="text-xs" title={loan.id}>
              Emergency loan
            </span>
            {dueInDays === undefined ? null : (
              <span className={`text-xs ${MUTED}`}>
                {dueInDays < 0 ? 'past due' : `due in ${dueInDays}d`}
              </span>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs sm:grid-cols-3">
            <div className="contents">
              <dt className={MUTED}>Principal</dt>
              <dd className="text-right tabular-nums">
                {money(loan.principalCents)}
              </dd>
            </div>
            <div className="contents">
              <dt className={MUTED}>Accrued charge</dt>
              <dd className="text-right tabular-nums">
                {money(loan.accruedChargeCents)}
              </dd>
            </div>
            <div className="contents">
              <dt className={MUTED}>Balance</dt>
              <dd className="text-right tabular-nums">
                {money(loan.balanceCents)}
              </dd>
            </div>
            <div className="contents">
              <dt className={MUTED}>Due</dt>
              <dd className="text-right tabular-nums">
                day {loan.dueDay ?? '—'}
                {countdownLabel(dueInDays)}
              </dd>
            </div>
            <div className="contents">
              <dt className={MUTED}>Next charge</dt>
              <dd className="text-right tabular-nums">
                day {loan.nextChargeDay ?? '—'}
                {loan.nextChargeCents === undefined
                  ? ''
                  : ` · ${money(loan.nextChargeCents)}`}
                {countdownLabel(nextChargeInDays)}
              </dd>
            </div>
          </dl>
          <p className="text-lg tabular-nums">{rateLine}</p>
          <div className="flex flex-wrap gap-1.5">
            <Button
              size="sm"
              disabled={repayAction === undefined || !repayAction.available}
              title={repayAction?.reason ?? 'Repay the emergency loan'}
              onClick={() =>
                repayAction === undefined
                  ? undefined
                  : onOpenAction(repayAction.id, {
                      loanId: loan.id,
                      ...(loan.balanceCents === undefined
                        ? {}
                        : { amountCents: loan.balanceCents }),
                    })
              }
            >
              Repay
            </Button>
            <Button
              size="sm"
              variant="outline"
              aria-expanded={termsOpen}
              onClick={() => setTermsOpen((open) => !open)}
            >
              View terms
            </Button>
          </div>
          {termsOpen ? (
            <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
              <div className="contents">
                <dt className={MUTED}>Cap</dt>
                <dd className="text-right tabular-nums">
                  {money(credit.capCents)}
                </dd>
              </div>
              <div className="contents">
                <dt className={MUTED}>Period charge</dt>
                <dd className="text-right tabular-nums">
                  {credit.periodRatePct === undefined
                    ? NOT_REPORTED
                    : `${credit.periodRatePct}%`}{' '}
                  every {credit.periodDays ?? 10} days
                </dd>
              </div>
              <div className="contents">
                <dt className={MUTED}>Annual equivalent</dt>
                <dd className="text-right tabular-nums">
                  {credit.annualEquivalentPct === undefined
                    ? NOT_REPORTED
                    : `${credit.annualEquivalentPct}%`}
                </dd>
              </div>
              <div className="contents">
                <dt className={MUTED}>Due</dt>
                <dd className="text-right tabular-nums">
                  day {loan.dueDay ?? '—'}
                </dd>
              </div>
              <div className="contents">
                <dt className={MUTED}>Next charge</dt>
                <dd className="text-right tabular-nums">
                  day {loan.nextChargeDay ?? '—'}
                  {loan.nextChargeCents === undefined
                    ? ''
                    : ` · ${money(loan.nextChargeCents)}`}
                </dd>
              </div>
            </dl>
          ) : null}
          {receipt === undefined ? null : (
            <section
              aria-label="Default receipt"
              className="rounded border px-2 py-1.5"
            >
              <h3 className={HEADING}>Default receipt</h3>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
                <div className="contents">
                  <dt className={MUTED}>Loan</dt>
                  <dd className="text-right" title={receipt.loanId}>
                    Emergency loan
                  </dd>
                </div>
                <div className="contents">
                  <dt className={MUTED}>Remaining debt</dt>
                  <dd className="text-right tabular-nums">
                    {money(receipt.outstandingCents)}
                  </dd>
                </div>
                <div className="contents">
                  <dt className={MUTED}>Lender standing</dt>
                  <dd className="text-right tabular-nums">
                    {receipt.lenderStanding ?? '—'}
                  </dd>
                </div>
                <div className="contents">
                  <dt className={MUTED}>Credit rating</dt>
                  <dd className="text-right">{receipt.creditRating ?? '—'}</dd>
                </div>
              </dl>
              <p className={`mt-1 text-[11px] ${MUTED}`}>
                A missed due day was recorded as a loan default: the rating fell
                a band and lender standing dropped. The remaining debt stays on
                the books, and a defaulted run is terminal - repay on the due
                day, not after it.
              </p>
            </section>
          )}
        </div>
      )}
    </Panel>
  );
}

function FarmPlanCard({
  plan,
  actions,
  onOpenAction,
}: {
  plan: ReturnType<typeof farmPlanSummary>;
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const recordAction = actions.find(
    (action) => action.toolName === 'record_farm_plan',
  );
  const varianceAction = actions.find(
    (action) => action.toolName === 'get_farm_plan_variance',
  );
  return (
    <Panel title="Farm plan">
      {plan === undefined ? (
        <p className={`text-sm ${MUTED}`}>
          No plan recorded for this year. Record one to guide the season and
          update it when you pivot.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge variant="outline" title={plan.planId}>
              Farm plan
            </Badge>
            <Badge variant="outline">{plan.planYear}</Badge>
            <span className={`tabular-nums ${MUTED}`}>{plan.filed}</span>
            <Badge
              variant={plan.versionTone === 'revised' ? 'secondary' : 'outline'}
            >
              {plan.version}
            </Badge>
            {recordAction === undefined ? null : (
              <Button
                size="sm"
                variant="outline"
                className="ml-auto"
                disabled={!recordAction.available}
                title={recordAction.reason ?? recordAction.description}
                onClick={() => onOpenAction(recordAction.id, { amend: true })}
              >
                {recordAction.label}
              </Button>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs sm:grid-cols-3">
            {plan.rows.map((row) => (
              <div key={row.label} className="contents">
                <dt className={MUTED}>{row.label}</dt>
                <dd className="text-right tabular-nums">{row.value}</dd>
              </div>
            ))}
          </dl>
          {plan.varianceRows.length === 0 ? null : (
            <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs sm:grid-cols-3">
              {plan.varianceRows.map((row) => (
                <div key={row.label} className="contents">
                  <dt className={MUTED}>{row.label}</dt>
                  <dd className="text-right tabular-nums">{row.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {plan.acreageRows.length === 0 ? (
            <p className={`text-xs ${MUTED}`}>
              No acreage by enterprise in the plan.
            </p>
          ) : (
            <div className="overflow-auto">
              <table className="w-full text-xs tabular-nums">
                <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                  Planned acreage by enterprise
                </caption>
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-1 font-medium">
                      Enterprise
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Acres
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {plan.acreageRows.map((row) => (
                    <tr
                      key={row.enterprise}
                      className="border-b border-border/50"
                    >
                      <th scope="row" className="py-1 text-left font-normal">
                        {row.enterprise}
                      </th>
                      <td className="py-1 text-right">{row.acres}</td>
                    </tr>
                  ))}
                  <tr>
                    <th scope="row" className="py-1 text-left font-medium">
                      Total
                    </th>
                    <td className="py-1 text-right font-medium">
                      {plan.totalAcres}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {plan === undefined || plan.variancePublished ? null : (
          <span className={MUTED}>
            Plan vs actuals: not published in this desk slice.
          </span>
        )}
        {varianceAction === undefined ? null : (
          <Button
            size="sm"
            variant="outline"
            disabled={!varianceAction.available || plan === undefined}
            title={
              plan === undefined
                ? 'Record a farm plan first; the variance compares it with settled actuals.'
                : (varianceAction.reason ?? varianceAction.description)
            }
            onClick={() =>
              onOpenAction(varianceAction.id, {
                planId: plan?.planId ?? '',
              })
            }
          >
            {varianceAction.label}
          </Button>
        )}
      </div>
    </Panel>
  );
}

export function FinanceDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView>();
  const [claimOpen, setClaimOpen] = useState(false);
  const { finance } = context;
  const portfolio = context.records.filter((record) =>
    FINANCE_KIND.test(record.kind),
  );
  const needle = query.trim().toLowerCase();
  const grouped = Map.groupBy(
    portfolio.filter((record) =>
      `${record.kind} ${record.id} ${record.label ?? ''}`
        .toLowerCase()
        .includes(needle),
    ),
    (record) => record.kind,
  );
  const deadlines: Deadline[] = context.deadlines
    .map(asRecord)
    .map((deadline) => ({ deadline, days: num(deadline['daysUntil']) }))
    .sort((left, right) => (left.days ?? Infinity) - (right.days ?? Infinity));
  const nearest = deadlines[0];
  const obligations = obligationRows(context.deadlines, actions);
  const nav = finance.navCents;
  const collateral = portfolio.reduce((sum, r) => sum + collateralOf(r), 0);
  const navPct =
    nav !== undefined && nav > 0 ? (finance.debtCents / nav) * 100 : undefined;
  const coverPct =
    collateral > 0 && finance.debtCents > 0
      ? (collateral / finance.debtCents) * 100
      : undefined;
  const gauges: ReturnType<typeof gauge>[] = [];
  if (navPct !== undefined) {
    gauges.push(gauge('Debt / NAV', navPct, toneFor(navPct, 60, 100)));
  }
  if (coverPct !== undefined) {
    const tone =
      coverPct < 100 ? 'danger' : coverPct < 150 ? 'warning' : 'success';
    gauges.push(gauge('Collateral coverage', coverPct, tone));
  }
  const currentDay = context.session.day;
  const credit = creditLine(context.records);
  const emergency = emergencyCredit(context.desks?.finance);
  const lender = lenderDesk(context);
  const tax = taxDesk(context);
  const plan = farmPlanSummary(farmPlanDesk(context));
  const loans = loanRows(context.records);
  const brokerPositions = context.desks?.sales?.marketPositions;
  const brokerMarginCallCents = (brokerPositions?.futures ?? []).reduce(
    (total, position) =>
      total + Math.max(0, position.marginCallAmountCents ?? 0),
    0,
  );
  const brokerOpenMarginCalls = (brokerPositions?.futures ?? []).filter(
    (position) => position.marginCallRisk,
  ).length;
  const loanAmortisation = loans.flatMap((row) => {
    const balance = row.remainingCents ?? row.principalCents;
    if (
      balance === undefined ||
      row.ratePct === undefined ||
      row.paymentCents === undefined
    ) {
      return [];
    }
    const interest = Math.round((balance * (row.ratePct / 100)) / 12);
    const principal = Math.max(0, row.paymentCents - interest);
    return [
      {
        id: row.id,
        label: row.label ?? titleCase(row.kind),
        paymentCents: row.paymentCents,
        interestCents: interest,
        principalCents: principal,
      },
    ];
  });
  const liens = financeCollateralRows(context.records);
  const covenants = covenantRows(context.records, currentDay);
  const policies = policyRows(context.records);
  const insurance = context.desks?.insurance;
  const insurancePolicies = insurance?.policies ?? [];
  const borrowing = borrowingBase(context.records);
  const coop = coopCapital(context.records);
  const calendar = financeCalendar(
    context.records,
    context.deadlines,
    currentDay,
  );
  const navBuckets = navBreakdown(context.records, {
    ...asRecord(context.desks?.finance),
    ...finance,
  });
  const carryoverRecord = context.desks?.carryover;
  const carryoverRowList = carryoverRows(carryoverRecord);
  const carryoverGroupList = carryoverGroups(carryoverRowList);
  const deskFinance = asRecord(context.desks?.finance);
  const creditBuildRecord = asRecord(deskFinance['creditBuild']);
  const informationFeeList = Array.isArray(deskFinance['informationFees'])
    ? (deskFinance['informationFees'] as Record<string, unknown>[])
    : [];
  const ancillaryIncomeRecord = asRecord(deskFinance['ancillaryIncome']);
  const payablesRecord = asRecord(deskFinance['payables']);
  const payableItemList = Array.isArray(payablesRecord['items'])
    ? (payablesRecord['items'] as Record<string, unknown>[])
    : [];
  const carryoverReport = carryoverDelta(
    {
      cashCents: num(deskFinance['cashCents']),
      debtCents: num(deskFinance['debtCents']),
      navCents: num(deskFinance['navCents']),
    },
    {
      cashCents: finance.cashCents,
      debtCents: finance.debtCents,
      navCents: nav,
    },
  );
  const assetLedger: LedgerRow[] = navBuckets.assets.map((row) => ({
    label: titleCase(row.label),
    debitCents: row.cents,
  }));
  const liabilityLedger: LedgerRow[] = navBuckets.liabilities.map((row) => ({
    label: titleCase(row.label),
    creditCents: row.cents,
  }));
  const residual = navBuckets.residualCents;
  const residualOk =
    residual === undefined ? undefined : Math.abs(residual) <= 1;
  const creditLimit = credit.limitCents ?? finance.operatingLineCents;
  const creditDrawn = credit.drawnCents ?? finance.debtCents;
  const creditAvailable =
    credit.availableCents ??
    (creditLimit > 0 ? Math.max(0, creditLimit - creditDrawn) : undefined);
  const creditUsedPct =
    credit.usedPct ??
    (creditLimit > 0
      ? Math.round((creditDrawn / creditLimit) * 1000) / 10
      : undefined);
  const selectRecord = (kind: string, id: string): void => {
    const record = context.records.find(
      (entry) => entry.kind === kind && entry.id === id,
    );
    if (record !== undefined) setSelected(record);
  };
  const selectedKey =
    selected === undefined ? undefined : `${selected.kind}:${selected.id}`;
  const selectedLoan = loans.find(
    (row) => `${row.kind}:${row.id}` === selectedKey,
  );
  const selectedPolicy = policies.find(
    (row) => `${row.kind}:${row.id}` === selectedKey,
  );
  const loanDetail: Labelled[] =
    selectedLoan === undefined
      ? []
      : [
          ...(selectedLoan.principalCents === undefined
            ? []
            : [
                {
                  label: 'Principal',
                  value: money(selectedLoan.principalCents),
                },
              ]),
          ...(selectedLoan.ratePct === undefined
            ? []
            : [{ label: 'Rate', value: `${selectedLoan.ratePct}%` }]),
          ...(selectedLoan.paymentCents === undefined
            ? []
            : [
                {
                  label: 'Payment',
                  value: money(selectedLoan.paymentCents),
                },
              ]),
          ...(selectedLoan.dueDay === undefined
            ? []
            : [{ label: 'Due day', value: String(selectedLoan.dueDay) }]),
          ...(selectedLoan.remainingCents === undefined
            ? []
            : [
                {
                  label: 'Remaining',
                  value: money(selectedLoan.remainingCents),
                },
              ]),
        ];
  const policyTerms: Labelled[] =
    selectedPolicy === undefined
      ? []
      : [
          ...(selectedPolicy.coverageCents === undefined
            ? []
            : [
                {
                  label: 'Coverage',
                  value: money(selectedPolicy.coverageCents),
                },
              ]),
          ...(selectedPolicy.premiumCents === undefined
            ? []
            : [
                {
                  label: 'Premium',
                  value: money(selectedPolicy.premiumCents),
                },
              ]),
          ...(selectedPolicy.deductibleCents === undefined
            ? []
            : [
                {
                  label: 'Deductible',
                  value: money(selectedPolicy.deductibleCents),
                },
              ]),
          ...(selectedPolicy.expiresDay === undefined
            ? []
            : [
                {
                  label: 'Expires day',
                  value: String(selectedPolicy.expiresDay),
                },
              ]),
          ...(selectedPolicy.claimStatus === undefined
            ? []
            : [{ label: 'Claim status', value: selectedPolicy.claimStatus }]),
        ];
  const selectedPolicyDetail =
    selected === undefined || selectedPolicy === undefined
      ? undefined
      : policyDetail(selected);
  const policyDrawer: Labelled[] =
    selectedPolicyDetail === undefined
      ? []
      : [
          ...(selectedPolicyDetail.coverageCents === undefined
            ? []
            : [
                {
                  label: 'Coverage',
                  value: money(selectedPolicyDetail.coverageCents),
                },
              ]),
          ...(selectedPolicyDetail.premiumCents === undefined
            ? []
            : [
                {
                  label: 'Premium',
                  value: money(selectedPolicyDetail.premiumCents),
                },
              ]),
          ...(selectedPolicyDetail.deductibleCents === undefined
            ? []
            : [
                {
                  label: 'Deductible',
                  value: money(selectedPolicyDetail.deductibleCents),
                },
              ]),
          ...(selectedPolicyDetail.expiresDay === undefined
            ? []
            : [
                {
                  label: 'Expires day',
                  value: String(selectedPolicyDetail.expiresDay),
                },
              ]),
          ...(selectedPolicyDetail.daysLeft === undefined
            ? []
            : [
                {
                  label: 'Days left',
                  value: String(selectedPolicyDetail.daysLeft),
                },
              ]),
          ...(selectedPolicyDetail.claimStatus === undefined
            ? []
            : [
                {
                  label: 'Claim status',
                  value: selectedPolicyDetail.claimStatus,
                },
              ]),
          ...(selectedPolicyDetail.aph === undefined
            ? []
            : [{ label: 'APH', value: String(selectedPolicyDetail.aph) }]),
          ...(selectedPolicyDetail.indemnityCents === undefined
            ? []
            : [
                {
                  label: 'Indemnity · estimate',
                  value: money(selectedPolicyDetail.indemnityCents),
                },
              ]),
          ...(selectedPolicyDetail.appealDaysLeft === undefined
            ? []
            : [
                {
                  label: 'Appeal days left',
                  value: String(selectedPolicyDetail.appealDaysLeft),
                },
              ]),
        ];
  const fields: Labelled[] = Object.entries(selected?.fields ?? {}).map(
    ([label, value]) => ({ label, value }),
  );
  const live: Labelled[] =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const rows = [...fields, ...live]
    .filter((entry) => RECEIPT_KEY.test(entry.label))
    .slice(0, 12)
    .map(receiptRow);
  const quickActions = actions
    .filter((action) =>
      FINANCE_ACTION.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 16);
  const chipValue = (cents: number | undefined): string =>
    cents === undefined ? 'Not published' : money(cents);
  const chips: [string, string][] = [
    ['Cash', chipValue(finance.cashCents)],
    ['Debt', chipValue(finance.debtCents)],
    ['NAV', chipValue(nav)],
    ['Operating line', chipValue(finance.operatingLineCents)],
  ];
  if (lender !== undefined) {
    chips.push(['Borrowing base', money(lender.advanceCents)]);
    chips.push(['Covenant check', `day ${lender.nextCovenantCheckDay}`]);
  }
  if (nearest !== undefined) {
    chips.push(['Nearest deadline', deadlineLine(nearest)]);
  }
  const financeTerms = [
    'standing',
    'distressed',
    'haircut',
    'nav',
    'fingerprint',
    'performance-ratio',
  ]
    .map((id) => GLOSSARY.find((term) => term.id === id))
    .filter((term): term is (typeof GLOSSARY)[number] => term !== undefined);

  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-center gap-2">
        {chips.map(([label, value]) => (
          <Badge
            key={label}
            variant="outline"
            className="h-auto gap-1.5 px-2.5 py-1 font-normal"
          >
            <span className={MUTED}>{label}</span>
            <span className="font-medium tabular-nums">{value}</span>
          </Badge>
        ))}
        <Button
          size="sm"
          variant={claimOpen ? 'default' : 'outline'}
          className="ml-auto"
          aria-pressed={claimOpen}
          onClick={() => setClaimOpen((open) => !open)}
        >
          Guided claim
        </Button>
      </header>

      {financeTerms.length === 0 ? null : (
        <p className="flex flex-wrap items-baseline gap-1.5 text-[10px] text-muted-foreground">
          <span className="uppercase tracking-wide">Glossary</span>
          {financeTerms.map((term) => (
            <span
              key={term.id}
              className="rounded bg-muted px-1.5 py-0.5"
              title={term.definition}
            >
              {term.term}
            </span>
          ))}
        </p>
      )}

      {claimOpen ? (
        <InsuranceClaimWizard
          context={context}
          actions={actions}
          onOpenAction={onOpenAction}
          onClose={() => setClaimOpen(false)}
        />
      ) : null}

      {gauges.length === 0 ? null : (
        <Panel title="Exposure">
          <div className="grid gap-3 sm:grid-cols-3">
            {gauges.map((entry) => (
              <MetricGauge
                key={entry.label}
                label={entry.label}
                value={entry.value}
                tone={entry.tone}
              />
            ))}
          </div>
        </Panel>
      )}

      <Panel title="Credit line">
        {creditUsedPct === undefined ? (
          <p className={`text-sm ${MUTED}`}>No operating line reported.</p>
        ) : (
          <>
            <MetricGauge
              label="Credit line used · derived"
              value={creditUsedPct}
              tone={toneFor(creditUsedPct, 60, 90)}
            />
            <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs sm:grid-cols-4">
              <div className="contents">
                <dt className={MUTED}>Limit</dt>
                <dd className="text-right tabular-nums">
                  {money(creditLimit)}
                </dd>
              </div>
              <div className="contents">
                <dt className={MUTED}>Drawn</dt>
                <dd className="text-right tabular-nums">
                  {money(creditDrawn)}
                </dd>
              </div>
              <div className="contents">
                <dt className={MUTED}>
                  {credit.availableCents === undefined
                    ? 'Available · derived'
                    : 'Available'}
                </dt>
                <dd className="text-right tabular-nums">
                  {money(creditAvailable)}
                </dd>
              </div>
              <div className="contents">
                <dt className={MUTED}>Utilisation</dt>
                <dd className="text-right tabular-nums">{creditUsedPct}%</dd>
              </div>
            </dl>
          </>
        )}
      </Panel>

      <CreditBuildCard build={creditBuildRecord} />

      {lender === undefined ? (
        <Panel title="Lender shelf">
          <p className={`text-xs ${MUTED}`}>
            No lender action is reported this turn. The engine returns no lender
            observation when there is no collateral, breach or default; that is
            an empty shelf, not a zero advance.
          </p>
        </Panel>
      ) : (
        <LenderShelfCard
          lender={lender}
          actions={actions}
          onOpenAction={onOpenAction}
        />
      )}

      {tax === undefined ? null : (
        <TaxCard tax={tax} actions={actions} onOpenAction={onOpenAction} />
      )}

      <FarmPlanCard plan={plan} actions={actions} onOpenAction={onOpenAction} />

      <EmergencyCreditCard
        context={context}
        actions={actions}
        onOpenAction={onOpenAction}
        credit={emergency}
      />

      <InformationFeesCard fees={informationFeeList} />

      <AncillaryIncomeCard income={ancillaryIncomeRecord} />

      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Borrowing base">
          {borrowing.collateralCents === undefined &&
          borrowing.borrowedCents === undefined &&
          borrowing.headroomCents === undefined &&
          borrowing.lienReleased === undefined &&
          borrowing.lienStatus === undefined &&
          lender === undefined ? (
            <p className={`text-sm ${MUTED}`}>
              No borrowing base or lien reported.
            </p>
          ) : (
            <>
              {borrowing.headroomCents !== undefined &&
              borrowing.collateralCents !== undefined &&
              borrowing.collateralCents > 0 ? (
                <MetricGauge
                  label="Borrowing headroom · derived"
                  value={
                    Math.round(
                      (borrowing.headroomCents / borrowing.collateralCents) *
                        1000,
                    ) / 10
                  }
                  tone={
                    borrowing.headroomCents <= 0
                      ? 'danger'
                      : borrowing.headroomCents / borrowing.collateralCents <
                          0.2
                        ? 'warning'
                        : 'success'
                  }
                />
              ) : null}
              <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs sm:grid-cols-4">
                <div className="contents">
                  <dt className={MUTED}>Collateral</dt>
                  <dd className="text-right tabular-nums">
                    {borrowing.collateralCents === undefined ? (
                      NOT_REPORTED
                    ) : (
                      <MoneyValue cents={borrowing.collateralCents} />
                    )}
                  </dd>
                </div>
                <div className="contents">
                  <dt className={MUTED}>Borrowed</dt>
                  <dd className="text-right tabular-nums">
                    {borrowing.borrowedCents === undefined ? (
                      NOT_REPORTED
                    ) : (
                      <MoneyValue cents={borrowing.borrowedCents} />
                    )}
                  </dd>
                </div>
                <div className="contents">
                  <dt className={MUTED}>
                    Headroom
                    {borrowing.headroomCents === undefined ? '' : ' · derived'}
                  </dt>
                  <dd className="text-right tabular-nums">
                    {borrowing.headroomCents === undefined ? (
                      <span className={MUTED}>
                        needs collateral and borrowed
                      </span>
                    ) : (
                      <MoneyValue cents={borrowing.headroomCents} />
                    )}
                  </dd>
                </div>
                <div className="contents">
                  <dt className={MUTED}>Lien</dt>
                  <dd className="flex justify-end">
                    {borrowing.lienStatus === undefined &&
                    borrowing.lienReleased === undefined ? (
                      NOT_REPORTED
                    ) : (
                      <Badge
                        variant={
                          borrowing.lienReleased === true
                            ? 'outline'
                            : 'secondary'
                        }
                      >
                        {borrowing.lienStatus ??
                          (borrowing.lienReleased === true
                            ? 'released'
                            : 'not released')}
                      </Badge>
                    )}
                  </dd>
                </div>
                <div className="contents">
                  <dt className={MUTED}>Lender advance base</dt>
                  <dd className="text-right tabular-nums">
                    {lender === undefined ? (
                      NOT_REPORTED
                    ) : (
                      <MoneyValue cents={lender.advanceCents} />
                    )}
                  </dd>
                </div>
              </dl>
            </>
          )}
        </Panel>

        <Panel title="Co-op capital">
          {coop.patronageCents === undefined &&
          coop.retainedEquityCents === undefined &&
          coop.capitalCallCents === undefined &&
          coop.dueDay === undefined ? (
            <p className={`text-sm ${MUTED}`}>No co-op capital reported.</p>
          ) : (
            <>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs sm:grid-cols-4">
                <div className="contents">
                  <dt className={MUTED}>Patronage</dt>
                  <dd className="text-right tabular-nums">
                    {coop.patronageCents === undefined ? (
                      NOT_REPORTED
                    ) : (
                      <MoneyValue cents={coop.patronageCents} />
                    )}
                  </dd>
                </div>
                <div className="contents">
                  <dt className={MUTED}>Retained equity</dt>
                  <dd className="text-right tabular-nums">
                    {coop.retainedEquityCents === undefined ? (
                      NOT_REPORTED
                    ) : (
                      <MoneyValue cents={coop.retainedEquityCents} />
                    )}
                  </dd>
                </div>
                <div className="contents">
                  <dt className={MUTED}>Capital call</dt>
                  <dd className="text-right tabular-nums">
                    {coop.capitalCallCents === undefined ? (
                      NOT_REPORTED
                    ) : (
                      <MoneyValue cents={coop.capitalCallCents} />
                    )}
                  </dd>
                </div>
                <div className="contents">
                  <dt className={MUTED}>Due day</dt>
                  <dd className="text-right tabular-nums">
                    {coop.dueDay === undefined
                      ? NOT_REPORTED
                      : `day ${coop.dueDay}`}
                  </dd>
                </div>
              </dl>
              <p className={`mt-1 text-[11px] ${MUTED}`}>
                Not cash: patronage and retained equity are equity in the co-op,
                not cash on hand
                {coop.patronageCents === undefined ||
                coop.retainedEquityCents === undefined
                  ? ''
                  : ` · net worth ${money(coop.patronageCents + coop.retainedEquityCents)}`}
                .
              </p>
            </>
          )}
        </Panel>
      </div>

      <Panel title="Flower enterprise">
        {context.desks?.flowerEnterprise === undefined ? (
          <p className={`text-xs ${MUTED}`}>No flower enterprise activity.</p>
        ) : (
          <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
            <div className="contents">
              <dt className={MUTED}>Revenue</dt>
              <dd className="text-right tabular-nums">
                <MoneyValue
                  cents={context.desks.flowerEnterprise.revenueCents}
                />
              </dd>
            </div>
            <div className="contents">
              <dt className={MUTED}>Cost</dt>
              <dd className="text-right tabular-nums">
                <MoneyValue cents={context.desks.flowerEnterprise.costCents} />
              </dd>
            </div>
            <div className="contents">
              <dt className={MUTED}>Margin</dt>
              <dd className="text-right tabular-nums">
                <MoneyValue
                  cents={context.desks.flowerEnterprise.marginCents}
                />
              </dd>
            </div>
            <div className="contents">
              <dt className={MUTED}>Bunches settled · cap</dt>
              <dd className="text-right tabular-nums">
                {context.desks.flowerEnterprise.settledBunches} ·{' '}
                {context.desks.flowerEnterprise.demandCapBunches}
              </dd>
            </div>
            {context.desks.flowerEnterprise.byCrop.map((row) => (
              <div key={`${row.cropId}-${row.yearIndex}`} className="contents">
                <dt className={MUTED}>{titleCase(row.cropId)}</dt>
                <dd className="text-right tabular-nums">
                  <MoneyValue cents={row.marginCents} /> · {row.cutCount} cuts
                </dd>
              </div>
            ))}
          </dl>
        )}
      </Panel>

      <Panel title="NAV breakdown">
        <LedgerTable
          rows={[...assetLedger, ...liabilityLedger]}
          title="Assets are debits, liabilities are credits, as reported."
          emptyLabel="No asset or liability buckets reported."
        />
        <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
          <div className="contents">
            <dt className={MUTED}>NAV total</dt>
            <dd className="text-right tabular-nums">
              {navBuckets.navCents === undefined ? (
                NOT_REPORTED
              ) : (
                <MoneyValue cents={navBuckets.navCents} />
              )}
            </dd>
          </div>
          <div className="contents">
            <dt className={MUTED}>Residual · assets − liabilities − NAV</dt>
            <dd className="flex items-center justify-end gap-1.5 tabular-nums">
              {residual === undefined ? (
                <span className={MUTED}>needs assets, liabilities and NAV</span>
              ) : (
                <>
                  <MoneyValue cents={residual} />
                  <Badge variant={residualOk ? 'outline' : 'destructive'}>
                    {residualOk ? 'pass' : 'fail'}
                  </Badge>
                </>
              )}
            </dd>
          </div>
        </dl>
        {Array.isArray(context.machines) && context.machines.length > 0 ? (
          <details className="text-xs">
            <summary className="cursor-pointer text-muted-foreground">
              Machinery values ({context.machines.length})
            </summary>
            <ul className="mt-1 space-y-0.5">
              {context.machines.map((machine) => (
                <li
                  key={machine.machineId}
                  className="flex flex-wrap justify-between gap-2"
                >
                  <span>{machine.name}</span>
                  <span className="tabular-nums">
                    <MoneyValue cents={machine.resaleValueCents} /> · condition{' '}
                    {Math.round(machine.condition)}%
                  </span>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
        {context.desks?.finance?.liquidation === undefined ? null : (
          <div className="space-y-1 text-xs">
            <h3 className={HEADING}>Forced-sale basis</h3>
            <p className={MUTED}>
              Holding NAV is what the farm is worth if it keeps operating;
              forced NAV is what a liquidation realises. The haircut is the
              difference between the two bases.
            </p>
            <p className={MUTED}>
              Holding{' '}
              <MoneyValue
                cents={context.desks.finance.liquidation.holdingTotalCents}
              />{' '}
              · forced{' '}
              <MoneyValue
                cents={context.desks.finance.liquidation.forcedTotalCents}
              />{' '}
              · haircut{' '}
              <MoneyValue
                cents={context.desks.finance.liquidation.haircutCents}
              />
            </p>
            <ul className="space-y-0.5">
              {context.desks.finance.liquidation.buckets.map((bucket) => (
                <li
                  key={bucket.bucket}
                  className="flex justify-between gap-2"
                >
                  <span>{titleCase(bucket.bucket)}</span>
                  <span className="tabular-nums">
                    <MoneyValue cents={bucket.holdingCents} /> →{' '}
                    <MoneyValue cents={bucket.forcedCents} /> (haircut{' '}
                    <MoneyValue cents={bucket.haircutCents} />)
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Panel>

      <Panel title="Year boundary">
        {carryoverRecord === undefined ? (
          <p className={`text-sm ${MUTED}`}>
            No carryover is reported yet. Carryover is the year-over-year delta
            published at the first crop-year boundary (day 366); paused or
            overdue orders belong under Obligations, not here.
          </p>
        ) : (
          <>
            {carryoverGroupList.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>
                Carryover is reported, but it has no readable rows.
              </p>
            ) : (
              <div className="space-y-2">
                {carryoverGroupList.map((group) => (
                  <section
                    key={group.kind}
                    aria-label={`Carryover ${group.kind}`}
                  >
                    <h3 className={HEADING}>{titleCase(group.kind)}</h3>
                    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
                      {group.rows.map((row, index) => (
                        <div key={`${row.label}-${index}`} className="contents">
                          <dt className={MUTED}>{row.label}</dt>
                          <dd className="text-right tabular-nums">
                            {typeof row.value === 'number' &&
                            row.kind === 'money' ? (
                              <MoneyValue cents={row.value} />
                            ) : (
                              row.value
                            )}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                ))}
              </div>
            )}
            <div>
              <h3 className={HEADING}>Opening change</h3>
              {carryoverReport.lines.length === 0 ? (
                <p className={`text-xs ${MUTED}`}>
                  Opening and closing balances are not both reported, so no
                  delta is shown.
                </p>
              ) : (
                <table className="w-full text-xs tabular-nums">
                  <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                    Closing and opening as reported; delta is opening minus
                    closing.
                  </caption>
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-1 font-medium">
                        Line
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Closing
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Opening
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Delta
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {carryoverReport.lines.map((line) => (
                      <tr
                        key={line.label}
                        className="border-b border-border/50"
                      >
                        <th scope="row" className="py-1 text-left font-normal">
                          {line.label}
                        </th>
                        <td className="py-1 text-right">
                          {line.closingCents === undefined
                            ? NOT_REPORTED
                            : money(line.closingCents)}
                        </td>
                        <td className="py-1 text-right">
                          {line.openingCents === undefined
                            ? NOT_REPORTED
                            : money(line.openingCents)}
                        </td>
                        <td className="py-1 text-right">
                          {line.deltaCents === undefined ? (
                            <span className={MUTED}>no delta</span>
                          ) : (
                            `${line.deltaCents > 0 ? '+' : line.deltaCents < 0 ? '−' : ''}${money(Math.abs(line.deltaCents))}`
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <p className={`mt-1 text-[11px] ${MUTED}`}>
                {carryoverReport.note}
              </p>
            </div>
          </>
        )}
      </Panel>

      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Portfolio">
          <Input
            aria-label="Search finance records"
            placeholder="Search loans, policies, contracts…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {grouped.size === 0 ? (
            <p className={`py-4 text-sm ${MUTED}`}>No finance records match.</p>
          ) : (
            <div className="max-h-80 space-y-3 overflow-auto pr-1">
              {[...grouped.entries()].map(([kind, entries]) => (
                <section key={kind} aria-label={titleCase(kind)}>
                  <h3 className={HEADING}>
                    {titleCase(kind)} ({entries.length})
                  </h3>
                  <ul className="space-y-0.5">
                    {entries.map((record) => {
                      const active =
                        selected?.kind === record.kind &&
                        selected.id === record.id;
                      return (
                        <li key={`${record.kind}:${record.id}`}>
                          <button
                            type="button"
                            aria-pressed={active}
                            onClick={() => setSelected(record)}
                            className={`flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted ${active ? 'bg-muted' : ''}`}
                          >
                            <span title={record.id}>
                              {record.label ?? titleCase(record.kind)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Selected record">
          {selected === undefined ? (
            <p className={`text-sm ${MUTED}`}>
              Select a finance record to inspect its terms, live status, and
              receipt.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{selected.kind}</Badge>
                <span className="text-sm" title={selected.id}>
                  {selected.label ?? titleCase(selected.kind)}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  className="ml-auto"
                  aria-label={`Copy id ${selected.id}`}
                  onClick={() =>
                    void navigator.clipboard?.writeText(selected.id)
                  }
                >
                  Copy id
                </Button>
              </div>
              <MetricList title="Fields" entries={fields} />
              <MetricList title="Live status" entries={live} />
              {selectedLoan === undefined ? null : (
                <section
                  aria-label={`Loan detail ${selectedLoan.id}`}
                  className="rounded border px-2 py-1.5"
                >
                  <MetricList title="Loan detail" entries={loanDetail} />
                </section>
              )}
              {selectedPolicy === undefined ? null : (
                <section
                  aria-label={`Policy detail ${selectedPolicy.id}`}
                  className="rounded border px-2 py-1.5"
                >
                  <MetricList title="Policy detail" entries={policyTerms} />
                </section>
              )}
              {rows.length === 0 ? null : (
                <Receipt
                  title={`${titleCase(selected.kind)} receipt`}
                  subtitle={selected.id}
                  rows={rows}
                  footer={
                    <span className={MUTED}>
                      ~ = estimate · plain = settled
                    </span>
                  }
                />
              )}
            </>
          )}
        </Panel>

        <Panel title="Payable wall">
          {payableItemList.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No payables reported inside the engine obligation window.
            </p>
          ) : (
            <>
              <div className="mb-1 flex flex-wrap items-baseline gap-2 text-xs">
                <span>
                  Due in {String(payablesRecord['horizonDays'] ?? 30)} days:{' '}
                  <MoneyValue cents={num(payablesRecord['totalCents']) ?? 0} />
                </span>
                <span className={MUTED}>
                  Payables only — receivables and scheduled income are not
                  netted.
                </span>
                {typeof payablesRecord['cashCents'] === 'number' ? (
                  <span className={MUTED}>
                    Cash on hand:{' '}
                    <MoneyValue cents={payablesRecord['cashCents']} />
                  </span>
                ) : null}
                {typeof payablesRecord['shortfallCents'] === 'number' &&
                payablesRecord['shortfallCents'] > 0 ? (
                  <span className="text-warning" role="status">
                    Shortfall{' '}
                    <MoneyValue cents={payablesRecord['shortfallCents']} />
                  </span>
                ) : null}
                {payablesRecord['truncated'] === true ? (
                  <span className={MUTED}>
                    showing {payableItemList.length} of{' '}
                    {String(payablesRecord['totalItems'] ?? '?')}
                  </span>
                ) : null}
              </div>
              <ul
                aria-label="Payable wall"
                className="max-h-56 space-y-0.5 overflow-auto text-xs"
              >
                {payableItemList.map((entry) => {
                  const daysUntil = num(entry['daysUntil']);
                  const overdueDays = num(entry['overdueDays']) ?? 0;
                  const severity = String(entry['severity'] ?? 'low');
                  return (
                    <li
                      key={String(entry['id'])}
                      className="flex flex-wrap items-baseline gap-2"
                    >
                      <Badge
                        variant={
                          severity === 'overdue'
                            ? 'destructive'
                            : severity === 'high'
                              ? 'secondary'
                              : 'outline'
                        }
                      >
                        {daysUntil === undefined
                          ? 'undated'
                          : entry['overdue'] === true
                            ? `${overdueDays} day${overdueDays === 1 ? '' : 's'} late`
                            : `in ${daysUntil} day${daysUntil === 1 ? '' : 's'}`}
                      </Badge>
                      <span>
                        {String(entry['label'] ?? entry['kind'] ?? 'payable')}
                      </span>
                      <span className="tabular-nums">
                        <MoneyValue cents={num(entry['amountCents']) ?? 0} />
                      </span>
                      {typeof entry['dueDay'] === 'number' ? (
                        <span className={`tabular-nums ${MUTED}`}>
                          due Y{String(entry['dueYearIndex'] ?? 0)} day{' '}
                          {entry['dueDay']}
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </Panel>

        <Panel title="Obligations">
          {lender?.reviewWindow === undefined ? null : (
            <p className={`mb-1 text-xs ${MUTED}`}>
              Operating line review window day{' '}
              {lender.reviewWindow.openDay}-
              {lender.reviewWindow.closeDay}
              {lender.reviewWindow.open ? ' (open now)' : ''} · line due day{' '}
              {lender.reviewWindow.operatingLineDueDay}.
            </p>
          )}
          {obligations.some(
            (entry) =>
              entry.daysUntil !== undefined &&
              entry.daysUntil >= 0 &&
              entry.daysUntil <= 10,
          ) ? (
            <p className="mb-1 text-xs text-warning" role="status">
              {
                obligations.filter(
                  (entry) =>
                    entry.daysUntil !== undefined &&
                    entry.daysUntil >= 0 &&
                    entry.daysUntil <= 10,
                ).length
              }{' '}
              obligation(s) due within 10 days
            </p>
          ) : null}
          {obligations.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No deadlines reported. An obligation appears here once a loan, tax
              or policy date comes inside its notice window.
            </p>
          ) : (
            <div
              aria-label="Upcoming obligations"
              className="max-h-56 space-y-1 overflow-auto text-xs"
            >
              {OBLIGATION_GROUPS.map((group) => {
                const rows = obligations.filter(
                  (entry) => entry.severity === group.id,
                );
                if (rows.length === 0) return null;
                return (
                  <section
                    key={group.id}
                    aria-label={`Obligations ${group.label}`}
                  >
                    <h4 className={HEADING}>
                      {group.label} ({rows.length})
                    </h4>
                    <ul className="space-y-0.5">
                      {rows.map((entry) => (
                        <li
                          key={entry.id}
                          className="flex flex-wrap items-baseline gap-2"
                        >
                          <Badge
                            variant={
                              entry.severity === 'overdue' ||
                              entry.severity === 'critical'
                                ? 'destructive'
                                : entry.severity === 'soon'
                                  ? 'secondary'
                                  : 'outline'
                            }
                          >
                            {entry.daysUntil === undefined
                              ? 'undated'
                              : entry.daysUntil < 0
                                ? `${-entry.daysUntil} day${-entry.daysUntil === 1 ? '' : 's'} late`
                                : `in ${entry.daysUntil} day${entry.daysUntil === 1 ? '' : 's'}`}
                          </Badge>
                          <span>{titleCase(entry.kind)}</span>
                          {entry.amountCents === undefined ||
                          entry.amountCents <= 0 ? null : (
                            <span className="tabular-nums">
                              {money(entry.amountCents)}
                            </span>
                          )}
                          {entry.dueDay === undefined ? (
                            <span className={MUTED}>
                              due date not published
                            </span>
                          ) : (
                            <span className={`tabular-nums ${MUTED}`}>
                              due Y{entry.dueYearIndex ?? 0} day {entry.dueDay}
                            </span>
                          )}
                          {entry.actionId === undefined ? (
                            entry.enablingTool === undefined ? null : (
                              <span className="rounded border px-1.5 py-0.5 text-[10px]">
                                {toolLabel(entry.enablingTool)}
                              </span>
                            )
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              className="ml-auto min-h-11"
                              disabled={!entry.actionAvailable}
                              onClick={() => {
                                if (entry.actionId !== undefined) {
                                  onOpenAction(entry.actionId);
                                }
                              }}
                            >
                              {entry.actionLabel}
                            </Button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
        </Panel>

        <Panel title="Quick actions">
          {quickActions.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No finance actions available right now.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {quickActions.map((action) => (
                <Button
                  key={action.id}
                  size="sm"
                  variant="outline"
                  disabled={!action.available}
                  title={action.reason ?? action.description}
                  onClick={() =>
                    onOpenAction(action.id, prefillFor(action, selected))
                  }
                >
                  {action.label}
                </Button>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Finance calendar">
        {calendar.length === 0 ? (
          <p className={`text-sm ${MUTED}`}>
            No upcoming loan payments, policy expiry or capital calls reported.
          </p>
        ) : (
          <>
            <CalendarStrip label="Finance calendar" days={calendar} />
            <p className={`mt-1 text-[11px] ${MUTED}`}>
              Markers show loan payments, policy expiry and capital calls on or
              after day {currentDay}.
            </p>
          </>
        )}
      </Panel>

      <Panel title="Loans">
        {loans.length === 0 ? (
          <p className={`text-sm ${MUTED}`}>No loan records reported.</p>
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-xs tabular-nums">
              <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                Terms as reported; “not reported” cells are absent from the
                record.
              </caption>
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="py-1 font-medium">
                    Loan
                  </th>
                  <th scope="col" className="py-1 font-medium">
                    Kind
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Principal
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Rate
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Payment
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Due day
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Remaining
                  </th>
                </tr>
              </thead>
              <tbody>
                {loans.map((row) => (
                  <tr
                    key={`${row.kind}:${row.id}`}
                    className="border-b border-border/50"
                  >
                    <th scope="row" className="py-1 text-left font-normal">
                      <button
                        type="button"
                        title={row.id}
                        onClick={() => selectRecord(row.kind, row.id)}
                        className="text-left underline-offset-2 hover:underline"
                      >
                        {row.label ?? titleCase(row.kind)}
                      </button>
                    </th>
                    <td className="py-1">{row.kind}</td>
                    <td className="py-1 text-right">
                      {row.principalCents === undefined
                        ? NOT_REPORTED
                        : money(row.principalCents)}
                    </td>
                    <td className="py-1 text-right">
                      {row.ratePct === undefined
                        ? NOT_REPORTED
                        : `${row.ratePct}%`}
                    </td>
                    <td className="py-1 text-right">
                      {row.paymentCents === undefined
                        ? NOT_REPORTED
                        : money(row.paymentCents)}
                    </td>
                    <td className="py-1 text-right">
                      {row.dueDay === undefined ? NOT_REPORTED : row.dueDay}
                    </td>
                    <td className="py-1 text-right">
                      {row.remainingCents === undefined
                        ? NOT_REPORTED
                        : money(row.remainingCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {loanAmortisation.length === 0 ? null : (
          <ul className="mt-1 space-y-0.5 text-[11px] text-muted-foreground">
            {loanAmortisation.map((row) => (
              <li key={row.id}>
                {row.label}: next payment estimate {money(row.paymentCents)} ={' '}
                {money(row.interestCents)} interest +{' '}
                {money(row.principalCents)} principal (monthly interest derived
                from the reported rate and balance; not the engine schedule).
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {brokerPositions === undefined ? null : (
        <Panel title="Broker obligation">
          <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
            <dt className={MUTED}>Open margin calls</dt>
            <dd className="text-right tabular-nums">{brokerOpenMarginCalls}</dd>
            <dt className={MUTED}>Owed to broker</dt>
            <dd className="text-right tabular-nums">
              {money(brokerMarginCallCents)}
            </dd>
          </dl>
          <p className={`mt-1 text-[11px] ${MUTED}`}>
            Margin call shortfall across open futures positions, from the
            published position book; never a cash balance.
          </p>
        </Panel>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Collateral">
          {liens.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No collateral or lien records reported.
            </p>
          ) : (
            <div className="overflow-auto">
              <table className="w-full text-xs tabular-nums">
                <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                  Value as reported; ratio is lien ÷ value (derived).
                </caption>
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-1 font-medium">
                      Asset
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Value
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Lien
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Ratio
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {liens.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-border/50 align-top"
                    >
                      <th
                        scope="row"
                        className="py-1 text-left font-normal"
                        title={row.id}
                      >
                        {row.label ?? 'Lien record'}
                      </th>
                      <td className="py-1 text-right">
                        {row.valueCents === undefined
                          ? NOT_REPORTED
                          : money(row.valueCents)}
                      </td>
                      <td className="py-1 text-right">
                        {row.lienCents === undefined
                          ? NOT_REPORTED
                          : money(row.lienCents)}
                      </td>
                      <td className="py-1">
                        {row.ratio === undefined ? (
                          <span className={MUTED}>needs value and lien</span>
                        ) : (
                          <div className="min-w-32">
                            <MetricGauge
                              label={`${row.id} lien ratio`}
                              value={Math.round(row.ratio * 100)}
                              tone={
                                row.ratio >= 0.9
                                  ? 'danger'
                                  : row.ratio >= 0.6
                                    ? 'warning'
                                    : 'success'
                              }
                            />
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel title="Covenants">
          {covenants.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>No covenant records reported.</p>
          ) : (
            <div className="overflow-auto">
              <table className="w-full text-xs tabular-nums">
                <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                  Status is derived from the reported test and direction unless
                  the record states one.
                </caption>
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-1 font-medium">
                      Covenant
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Threshold
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Actual
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Status
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Days left
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {covenants.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-border/50 align-top"
                    >
                      <th scope="row" className="py-1 text-left font-normal">
                        <span title={row.id}>
                          {row.metric ?? 'Lender covenant'}
                        </span>
                      </th>
                      <td className="py-1 text-right">
                        {row.threshold === undefined
                          ? NOT_REPORTED
                          : row.threshold}
                      </td>
                      <td className="py-1 text-right">
                        {row.actual === undefined ? NOT_REPORTED : row.actual}
                      </td>
                      <td className="py-1">
                        <CovenantBadge status={row.status} />
                      </td>
                      <td className="py-1 text-right">
                        <DaysLeft days={row.daysLeft} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Policies">
        {policies.length === 0 ? (
          <p className={`text-sm ${MUTED}`}>No policy records reported.</p>
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-xs tabular-nums">
              <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                Policy terms as reported; select a policy to open its detail.
              </caption>
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="py-1 font-medium">
                    Policy
                  </th>
                  <th scope="col" className="py-1 font-medium">
                    Kind
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Coverage
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Premium
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Deductible
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Expires
                  </th>
                  <th scope="col" className="py-1 font-medium">
                    Claim
                  </th>
                </tr>
              </thead>
              <tbody>
                {policies.map((row) => (
                  <tr
                    key={`${row.kind}:${row.id}`}
                    className="border-b border-border/50"
                  >
                    <th scope="row" className="py-1 text-left font-normal">
                      <button
                        type="button"
                        title={row.id}
                        onClick={() => selectRecord(row.kind, row.id)}
                        className="text-left underline-offset-2 hover:underline"
                      >
                        {row.label ?? titleCase(row.kind)}
                      </button>
                    </th>
                    <td className="py-1">{row.kind}</td>
                    <td className="py-1 text-right">
                      {row.coverageCents === undefined
                        ? NOT_REPORTED
                        : money(row.coverageCents)}
                    </td>
                    <td className="py-1 text-right">
                      {row.premiumCents === undefined
                        ? NOT_REPORTED
                        : money(row.premiumCents)}
                    </td>
                    <td className="py-1 text-right">
                      {row.deductibleCents === undefined
                        ? NOT_REPORTED
                        : money(row.deductibleCents)}
                    </td>
                    <td className="py-1 text-right">
                      {row.expiresDay === undefined
                        ? NOT_REPORTED
                        : `day ${row.expiresDay}`}
                    </td>
                    <td className="py-1">
                      {row.claimStatus === undefined ? (
                        NOT_REPORTED
                      ) : (
                        <Badge variant="outline">{row.claimStatus}</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {selectedPolicy === undefined || selected === undefined ? null : (
          <section
            aria-label={`Policy detail drawer ${selectedPolicy.id}`}
            className="mt-2 rounded border px-2 py-1.5"
          >
            <div className="flex flex-wrap items-center gap-2">
              <h3 className={HEADING}>Policy detail · {selectedPolicy.id}</h3>
              <Badge variant="outline">{selectedPolicy.kind}</Badge>
              <Button
                size="sm"
                variant="outline"
                className="ml-auto"
                onClick={() => setSelected(undefined)}
              >
                Close
              </Button>
            </div>
            {policyDrawer.length === 0 ? (
              <p className={`text-xs ${MUTED}`}>No policy terms reported.</p>
            ) : (
              <MetricList title="Policy terms" entries={policyDrawer} />
            )}
          </section>
        )}
      </Panel>

      {insurancePolicies.length === 0 ? null : (
        <Panel title="Crop insurance guarantees">
          <p className="text-[11px] text-muted-foreground">
            Guarantee per acre = APH × coverage level × projected price, as the
            engine computes it. {insurance?.coveringPolicies ?? 0} of{' '}
            {insurancePolicies.length} policies cover today.
          </p>
          <div className="overflow-auto">
            <table className="w-full text-xs tabular-nums">
              <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                Published policy terms and the engine guarantee; the desk never
                re-prices a policy.
              </caption>
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="py-1 font-medium">
                    Policy
                  </th>
                  <th scope="col" className="py-1 font-medium">
                    Status
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Level
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Acres
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    APH
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Price
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Guarantee
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Premium
                  </th>
                  <th scope="col" className="py-1 font-medium">
                    Deadlines
                  </th>
                </tr>
              </thead>
              <tbody>
                {insurancePolicies.map((policy) => (
                  <tr
                    key={policy.policyId}
                    className="border-b border-border/50"
                  >
                    <th scope="row" className="py-1 text-left font-normal">
                      <span title={policy.policyId}>
                        {titleCase(policy.cropId ?? policy.policyId)}
                      </span>
                      {policy.unitStructure === 'enterprise' ? (
                        <Badge variant="outline" className="ml-1">
                          enterprise
                        </Badge>
                      ) : null}
                    </th>
                    <td className="py-1">
                      <Badge
                        variant={policy.covering ? 'secondary' : 'outline'}
                      >
                        {policy.status === 'cancelled'
                          ? 'cancelled'
                          : policy.covering
                            ? 'covering'
                            : 'outside cover'}
                      </Badge>
                    </td>
                    <td className="py-1 text-right">
                      {Math.round(policy.coverageLevel * 100)}%
                    </td>
                    <td className="py-1 text-right">{policy.insuredAcres}</td>
                    <td className="py-1 text-right">
                      {policy.aph}
                      {policy.aphHistoryYears === undefined ? null : (
                        <span className={`block text-[10px] ${MUTED}`}>
                          {policy.aphHistoryYears} yr average
                          {policy.aphHistoryMinimumYears === undefined
                            ? ''
                            : ` · min ${policy.aphHistoryMinimumYears}${
                                policy.aphHistoryMaximumYears === undefined
                                  ? ''
                                  : `, max ${policy.aphHistoryMaximumYears}`
                              } (short history filled with the replacement yield)`}
                        </span>
                      )}
                    </td>
                    <td className="py-1 text-right">
                      {money(policy.projectedPriceCents)}
                    </td>
                    <td className="py-1 text-right">
                      {money(policy.guaranteeCents)}
                      <span className={MUTED}>
                        {' '}
                        · {money(policy.guaranteeCentsPerAcre)}/ac
                      </span>
                    </td>
                    <td className="py-1 text-right">
                      {money(policy.premiumCents)}
                      <span className={MUTED}>
                        {' '}
                        · {policy.subsidyPct}% subsidised
                      </span>
                    </td>
                    <td className="py-1">
                      close d{policy.salesClosingDay} · report d
                      {policy.acreageReportDay} · premium d
                      {policy.premiumDueDay}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {insurance?.premiumTable === undefined ||
          insurance.premiumTable.length === 0 ? null : (
            <div className="mt-2 overflow-auto">
              <h4 className={HEADING}>RMA producer premium (¢/ac)</h4>
              <table className="w-full text-xs tabular-nums">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-1 font-medium">
                      Crop
                    </th>
                    {[
                      ...new Set(
                        insurance.premiumTable.map((row) => row.coverageLevel),
                      ),
                    ]
                      .sort((left, right) => left - right)
                      .map((level) => (
                        <th
                          key={level}
                          scope="col"
                          className="py-1 text-right font-medium"
                        >
                          {level}%
                        </th>
                      ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    ...new Set(insurance.premiumTable.map((row) => row.cropId)),
                  ].map((cropId) => (
                    <tr key={cropId} className="border-b border-border/50">
                      <th scope="row" className="py-0.5 text-left font-normal">
                        {titleCase(cropId)}
                      </th>
                      {[
                        ...new Set(
                          insurance.premiumTable
                            ?.filter((row) => row.cropId === cropId)
                            .map((row) => row.coverageLevel) ?? [],
                        ),
                      ]
                        .sort((left, right) => left - right)
                        .map((level) => {
                          const match = insurance.premiumTable?.find(
                            (row) =>
                              row.cropId === cropId &&
                              row.coverageLevel === level,
                          );
                          return (
                            <td key={level} className="py-0.5 text-right">
                              {match === undefined
                                ? NOT_REPORTED
                                : money(match.premiumCentsPerAcre)}
                            </td>
                          );
                        })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {insurancePolicies.some(
            (policy) =>
              policy.claimReportedDay !== undefined ||
              policy.claimNoticeMet !== undefined ||
              policy.claimDocumentsComplete !== undefined,
          ) ? (
            <ul className="mt-1 space-y-0.5 text-[11px]">
              {insurancePolicies
                .filter(
                  (policy) =>
                    policy.claimReportedDay !== undefined ||
                    policy.claimNoticeMet !== undefined ||
                    policy.claimDocumentsComplete !== undefined,
                )
                .map((policy) => (
                  <li key={`claim-${policy.policyId}`}>
                    {titleCase(policy.cropId ?? policy.policyId)} claim:
                    reported day {policy.claimReportedDay ?? 'not reported'} ·
                    notice{' '}
                    {policy.claimNoticeMet === undefined
                      ? 'not reported'
                      : policy.claimNoticeMet
                        ? 'met'
                        : 'late'}{' '}
                    · documents{' '}
                    {policy.claimDocumentsComplete === undefined
                      ? 'not reported'
                      : policy.claimDocumentsComplete
                        ? 'complete'
                        : 'incomplete'}
                    {policy.adjusterHoldUntilDay === undefined
                      ? ''
                      : ` · adjuster hold to day ${policy.adjusterHoldUntilDay}`}
                  </li>
                ))}
            </ul>
          ) : null}
          {insurance?.appealPolicy === undefined ? null : (
            <p className={`mt-1 text-[11px] ${MUTED}`}>
              Appeal window: {insurance.appealPolicy.windowDays} days from{' '}
              {insurance.appealPolicy.windowStarts} · restores{' '}
              {insurance.appealPolicy.restores.length === 0
                ? 'nothing'
                : insurance.appealPolicy.restores.join(', ')}{' '}
              · does not restore{' '}
              {insurance.appealPolicy.doesNotRestore.length === 0
                ? 'nothing'
                : insurance.appealPolicy.doesNotRestore.join(', ')}{' '}
              · requires{' '}
              {insurance.appealPolicy.requires.length === 0
                ? 'nothing'
                : insurance.appealPolicy.requires.join(', ')}{' '}
              · paid as {insurance.appealPolicy.paysAs}.
            </p>
          )}
          {insurance?.preventedPlantingEvents === undefined ||
          insurance.preventedPlantingEvents.length === 0 ? null : (
            <p className={`text-[11px] ${MUTED}`}>
              Prevented-planting events:{' '}
              {insurance.preventedPlantingEvents.join(', ')}.
            </p>
          )}
          {insurance?.preventedPlantingFactors === undefined ||
          insurance.preventedPlantingFactors.length === 0 ? null : (
            <p className={`text-[11px] ${MUTED}`}>
              Prevented-planting pays a share of the guarantee:{' '}
              {insurance.preventedPlantingFactors
                .map(
                  (row) =>
                    `${titleCase(row.cropId)} ${Math.round(row.factor * 100)}%`,
                )
                .join(' · ')}
              .
            </p>
          )}
          {insurance?.adjusterHoldDays === undefined ? null : (
            <p className={`text-[11px] ${MUTED}`}>
              Adjuster hold after a reported loss: {insurance.adjusterHoldDays}{' '}
              days.
            </p>
          )}
        </Panel>
      )}
    </div>
  );
}
