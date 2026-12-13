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
  borrowingBase,
  type CovenantRow,
  coopCapital,
  covenantRows,
  creditLine,
  financeCalendar,
  collateralRows as financeCollateralRows,
  loanRows,
  navBreakdown,
  policyDetail,
  policyRows,
} from '@/game/finance-plan';
import { asRecord } from '@/game/format.ts';
import { liveMetricsFor } from '@/game/record-context';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types.ts';
import { InsuranceClaimWizard } from './insurance-claim-wizard';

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
  const parts = [titleCase(String(deadline['kind'] ?? 'deadline'))];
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
  const loans = loanRows(context.records);
  const liens = financeCollateralRows(context.records);
  const covenants = covenantRows(context.records, currentDay);
  const policies = policyRows(context.records);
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
  const chips: [string, string][] = [
    ['Cash', money(finance.cashCents)],
    ['Debt', money(finance.debtCents)],
    ['NAV', money(nav)],
    ['Operating line', money(finance.operatingLineCents)],
  ];
  if (nearest !== undefined) {
    chips.push(['Nearest deadline', deadlineLine(nearest)]);
  }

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

      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Borrowing base">
          {borrowing.collateralCents === undefined &&
          borrowing.borrowedCents === undefined &&
          borrowing.headroomCents === undefined &&
          borrowing.lienReleased === undefined &&
          borrowing.lienStatus === undefined ? (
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
      </Panel>

      <Panel title="Year boundary">
        {carryoverRecord === undefined ? (
          <p className={`text-sm ${MUTED}`}>
            No carryover is reported yet; it appears after the first crop-year
            boundary.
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
                            <span className="font-mono">{record.id}</span>
                            {record.label === undefined ? null : (
                              <span className={MUTED}>{record.label}</span>
                            )}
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
                <span className="font-mono text-sm">{selected.id}</span>
                {selected.label === undefined ? null : (
                  <span className={MUTED}>{selected.label}</span>
                )}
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

        <Panel title="Obligations">
          {deadlines.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>No deadlines reported.</p>
          ) : (
            <ul
              aria-label="Upcoming obligations"
              className="max-h-56 space-y-0.5 overflow-auto text-xs"
            >
              {deadlines.map((entry, index) => (
                <li
                  key={`${String(entry.deadline['id'] ?? 'deadline')}-${index}`}
                  className="flex flex-wrap items-baseline gap-2"
                >
                  {entry.days === undefined ? null : (
                    <Badge
                      variant={entry.days <= 7 ? 'destructive' : 'outline'}
                    >
                      {entry.days}d
                    </Badge>
                  )}
                  <span>{deadlineLine(entry)}</span>
                </li>
              ))}
            </ul>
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
                        onClick={() => selectRecord(row.kind, row.id)}
                        className="font-mono underline-offset-2 hover:underline"
                      >
                        {row.id}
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
      </Panel>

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
                        className="py-1 text-left font-mono font-normal"
                      >
                        {row.id}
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
                        <span className="font-mono">{row.id}</span>
                        {row.metric === undefined ? null : (
                          <span className={`block text-[10px] ${MUTED}`}>
                            {row.metric}
                          </span>
                        )}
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
                        onClick={() => selectRecord(row.kind, row.id)}
                        className="font-mono underline-offset-2 hover:underline"
                      >
                        {row.id}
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
    </div>
  );
}
