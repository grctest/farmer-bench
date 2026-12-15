import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type {
  CertificationLedgerRow,
  CoverageGap,
  CoverageGapReason,
  CrewHierarchyLevel,
  DelegationPolicyRow,
  PayrollBoard,
  PayrollDeadline,
  PayrollHold,
  TaskQueueRow,
  WorkerRosterRow,
} from '@/game/crew-plan';
import {
  absenceHints,
  certificationLedger,
  coverageGaps,
  crewHierarchy,
  DAY_RING_TICK_HOURS,
  type DayRing,
  DELEGATION_LANE_LABELS,
  DELEGATION_LANES,
  dayRing,
  delegationLanes,
  delegationPolicies,
  onboardingNote,
  payrollBoard,
  payrollDeadline,
  payrollHold,
  taskQueue,
  thresholdMeaning,
  trainingProgress,
  workerReadiness,
  workerRoster,
} from '@/game/crew-plan';
import {
  customHireDesk,
  type LabourDeskView,
  labourDesk,
} from '@/game/desk-views';
import { asRecord } from '@/game/format.ts';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';
import { WorkerTaskWizard } from './worker-task-wizard';

// @lat: [[operator-dashboard#Web client#Components#People desk]]
const PEOPLE_KIND = /worker|assignment|audit|delegation|duty|labour|labor/i;
const PEOPLE_TOOL =
  /worker|workforce|hire|train|labor|labour|delegat|task|foreman|payroll|duty/i;
const DUTY_KIND = /^(taskAssignment|delegation|standingDuty)$/i;
const DUTY_TOOL = /assign|delegat|task|duty|review|foreman/i;
const STATUS_FIELD =
  /status|state|assignee|worker|priority|due|progress|phase|shift|interval|task|herd|field/i;
const MAX_ACTIONS = 16;
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';
const ROW = 'text-right tabular-nums';

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.length > 0 ? value : undefined;
const num = (value: unknown, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

function crewFrom(raw: unknown, index: number) {
  const worker = asRecord(raw);
  const role = text(worker['role']) ?? 'worker';
  const id =
    text(worker['workerId']) ??
    text(worker['worker_id']) ??
    text(worker['id']) ??
    `worker-${index + 1}`;
  const certifications = Array.isArray(worker['certifications'])
    ? worker['certifications'].filter(
        (entry): entry is string => typeof entry === 'string',
      )
    : [];
  return {
    id,
    name: text(worker['name']) ?? `${titleCase(role)} (${id})`,
    role,
    skill: num(worker['skill']),
    wageCents: num(worker['wageCentsPerHour'] ?? worker['hourlyWageCents']),
    fatigue: num(worker['fatigue']),
    morale: typeof worker['morale'] === 'number' ? worker['morale'] : undefined,
    certifications,
    timeOffDays:
      typeof worker['timeOffDays'] === 'number'
        ? worker['timeOffDays']
        : undefined,
    injured: worker['injured'] === true || worker['injury'] !== undefined,
    ill: worker['ill'] === true || worker['illness'] !== undefined,
    readiness: workerReadiness(worker),
    ring: dayRing(worker),
  };
}

type CrewMember = ReturnType<typeof crewFrom>;

function formatValue(key: string, value: string | number | boolean): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'number')
    return /cents/i.test(key) ? money(value) : String(value);
  return value;
}

function prefillFor(
  action: GameActionView,
  id: string | undefined,
  kind: string,
): Record<string, unknown> {
  if (id === undefined) return {};
  const base = kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const key = action.propertyKeys.find((entry) =>
    [`${base}_id`, `${base}Id`, 'worker_id', 'workerId'].includes(entry),
  );
  return key === undefined ? {} : { [key]: id };
}

function recordMatches(record: EntityRecordView, needle: string): boolean {
  if (needle === '') return true;
  return [
    record.id,
    record.kind,
    record.label ?? '',
    record.detail ?? '',
    ...Object.values(record.fields ?? {}).map((value) => String(value)),
  ]
    .join(' ')
    .toLowerCase()
    .includes(needle);
}

function pickActions(
  actions: readonly GameActionView[],
  pattern: RegExp,
  limit: number,
): GameActionView[] {
  return actions
    .filter((action) =>
      pattern.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, limit);
}

function workerVerbs(
  actions: readonly GameActionView[],
): readonly GameActionView[] {
  const picked: GameActionView[] = [];
  for (const verb of ['train', 'assign', 'review']) {
    const match = pickActions(actions, new RegExp(verb, 'i'), 1)[0];
    if (match !== undefined && !picked.some((entry) => entry.id === match.id))
      picked.push(match);
  }
  return picked;
}

function StatChip({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded border px-3 py-1.5">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

const RING_SIZE = 40;
const RING_STROKE = 4;

function DayRingGauge({ ring }: { ring: DayRing }) {
  const radius = (RING_SIZE - RING_STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  const used = ring.usedFraction ?? 0;
  const over = ring.overtimeHours !== undefined && ring.overtimeHours > 0;
  const label =
    ring.limitHours === undefined
      ? `${ring.usedHours} hours today`
      : `${ring.usedHours} of ${ring.limitHours} hours${
          ring.tickFraction === undefined
            ? ''
            : `, ${DAY_RING_TICK_HOURS}-hour tick`
        }`;
  return (
    <div className="flex items-center gap-1.5">
      <svg
        width={RING_SIZE}
        height={RING_SIZE}
        viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
        role="img"
        aria-label={`Day ring: ${label}`}
        className="shrink-0"
      >
        <circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={radius}
          fill="none"
          strokeWidth={RING_STROKE}
          className="stroke-muted"
        />
        <circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={radius}
          fill="none"
          strokeWidth={RING_STROKE}
          strokeLinecap="round"
          strokeDasharray={`${used * circumference} ${circumference}`}
          transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
          className={over ? 'stroke-destructive' : 'stroke-primary'}
        />
        {ring.tickFraction === undefined ? null : (
          <line
            x1={RING_SIZE / 2}
            y1={RING_STROKE / 2}
            x2={RING_SIZE / 2}
            y2={RING_STROKE * 2}
            strokeWidth={1.5}
            className="stroke-foreground"
            transform={`rotate(${ring.tickFraction * 360} ${RING_SIZE / 2} ${RING_SIZE / 2})`}
          />
        )}
        <text
          x="50%"
          y="52%"
          textAnchor="middle"
          dominantBaseline="middle"
          className="fill-current text-[9px] tabular-nums"
        >
          {ring.usedHours}
          {ring.limitHours === undefined ? '' : `/${ring.limitHours}`}
        </text>
      </svg>
      <span className="text-[11px] text-muted-foreground">
        {ring.limitHours === undefined
          ? `${ring.usedHours} h today`
          : `${ring.usedHours} / ${ring.limitHours} h`}
        {ring.budgetHours === undefined
          ? ''
          : ` · sustainable ${ring.budgetHours} h`}
      </span>
    </div>
  );
}

function FieldList({
  title,
  entries,
  empty,
}: {
  title?: string;
  entries: readonly RecordMetric[];
  empty?: string;
}) {
  if (entries.length === 0 && title === undefined) return null;
  return (
    <div>
      {title === undefined ? null : <h4 className={HEADING}>{title}</h4>}
      {entries.length === 0 ? (
        <p className="text-xs text-muted-foreground">{empty}</p>
      ) : (
        <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
          {entries.map((entry) => (
            <div key={entry.label} className="contents">
              <dt className="text-muted-foreground">
                {titleCase(entry.label.replace(/([a-z])([A-Z])/g, '$1 $2'))}
              </dt>
              <dd className={ROW}>{formatValue(entry.label, entry.value)}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

function WorkerCard({
  worker,
  actions,
  onOpenAction,
}: {
  worker: CrewMember;
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const foreman = /foreman/i.test(worker.role);
  const timeOff =
    worker.timeOffDays !== undefined && worker.timeOffDays > 0
      ? worker.timeOffDays
      : undefined;
  const statused = worker.injured || worker.ill || timeOff !== undefined;
  return (
    <article
      aria-label={`${worker.name} crew card`}
      className={`space-y-1.5 rounded-lg border p-2 text-xs ${foreman ? 'border-primary bg-primary/5' : 'bg-background'}`}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-medium">{worker.name}</span>
        {worker.readiness.owner ? (
          <Badge variant="secondary">Owner · unpaid</Badge>
        ) : null}
        {foreman ? <Badge variant="secondary">Foreman</Badge> : null}
        {worker.injured ? <Badge variant="destructive">Injured</Badge> : null}
        {worker.ill ? <Badge variant="destructive">Ill</Badge> : null}
        {timeOff === undefined ? null : (
          <Badge variant="outline">Off {timeOff}d</Badge>
        )}
        {statused ? null : <Badge variant="outline">Active</Badge>}
      </div>
      <p className="font-mono text-[11px] text-muted-foreground">{worker.id}</p>
      <div className="flex flex-wrap gap-x-3 tabular-nums text-muted-foreground">
        <span>{titleCase(worker.role)}</span>
        {worker.readiness.specialty === undefined ||
        worker.readiness.specialty === null ? null : (
          <span>specialty {worker.readiness.specialty}</span>
        )}
        {worker.readiness.owner ? (
          <span>0¢/hr · owner's own labour is unpaid</span>
        ) : (
          <>
            <span>skill {worker.skill.toFixed(2)}</span>
            <span>{money(worker.wageCents)}/hr</span>
          </>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 tabular-nums">
        <Badge variant="outline">
          Fatigue {Math.round(worker.fatigue)}/100 ·{' '}
          {worker.readiness.fatigueBand}
        </Badge>
        {worker.ring === undefined ? null : <DayRingGauge ring={worker.ring} />}
      </div>
      <div className="flex flex-wrap gap-1 tabular-nums">
        {worker.readiness.overtimeHours === undefined ||
        worker.readiness.overtimeHours <= 0 ? null : (
          <Badge variant="destructive">
            Overtime {worker.readiness.overtimeHours} h · unpaid for the owner
          </Badge>
        )}
        {worker.readiness.spanLimit === undefined ? null : (
          <Badge variant="outline">
            Span {worker.readiness.spanUsed ?? 0} / {worker.readiness.spanLimit}
          </Badge>
        )}
        {worker.readiness.noShowProb === undefined ? null : (
          <Badge variant="outline">
            No-show {Math.round(worker.readiness.noShowProb * 100)}%
          </Badge>
        )}
        {worker.morale === undefined ? null : (
          <Badge variant="outline">
            Morale {Math.round(worker.morale)}/100
          </Badge>
        )}
      </div>
      {worker.readiness.qualifiedOperations.length === 0 ? null : (
        <p className="text-[11px] text-muted-foreground">
          Qualified: {worker.readiness.qualifiedOperations.join(', ')}
        </p>
      )}
      {worker.readiness.certAttempts === undefined &&
      worker.readiness.nextAttemptDay === undefined ? null : (
        <p className="text-[11px] text-muted-foreground">
          Certification: {worker.readiness.certAttempts ?? 0} exam attempt
          {worker.readiness.certAttempts === 1 ? '' : 's'}
          {worker.readiness.nextAttemptDay === undefined ||
          worker.readiness.nextAttemptDay === null
            ? ''
            : ` · retry day ${worker.readiness.nextAttemptDay}`}
          {worker.readiness.spendLimitCents === undefined
            ? ''
            : ` · spend limit ${money(worker.readiness.spendLimitCents)}`}
        </p>
      )}
      {worker.readiness.stockChoresQualified.length === 0 &&
      worker.readiness.parlorQualified !== true ? null : (
        <p className="text-[11px] text-muted-foreground">
          {worker.readiness.stockChoresQualified.length === 0
            ? ''
            : `Can bind: ${worker.readiness.stockChoresQualified.join(', ')}`}
          {worker.readiness.stockChoresQualified.length > 0 &&
          worker.readiness.parlorQualified === true
            ? ' · '
            : ''}
          {worker.readiness.parlorQualified === true
            ? 'parlour milking qualified'
            : ''}
          {worker.readiness.specialtyNote === undefined
            ? ''
            : ` · ${worker.readiness.specialtyNote}`}
        </p>
      )}
      {worker.readiness.blockedCapabilities.length === 0 ? null : (
        <p className="text-[11px] text-destructive">
          Blocked: {worker.readiness.blockedCapabilities.join(', ')}
          {worker.readiness.alternatives.length === 0
            ? ''
            : ` · try ${worker.readiness.alternatives.join(', ')}`}
        </p>
      )}
      {worker.readiness.dutyCount === undefined ? null : (
        <p className="text-[11px] text-muted-foreground">
          Duties {worker.readiness.dutyCount}
          {worker.readiness.overdueDutyIds.length === 0
            ? ''
            : ` · overdue ${worker.readiness.overdueDutyIds.join(', ')}`}
        </p>
      )}
      {worker.readiness.payrollOverdueDays === undefined &&
      worker.readiness.rampDaysRemaining === undefined &&
      worker.readiness.nightExposureCount === undefined &&
      worker.readiness.cdlExemptMiles === undefined ? null : (
        <p className="text-[11px] text-muted-foreground">
          {worker.readiness.payrollOverdueDays === undefined
            ? ''
            : `Payroll overdue ${worker.readiness.payrollOverdueDays}d`}
          {worker.readiness.rampDaysRemaining === undefined
            ? ''
            : `${worker.readiness.payrollOverdueDays === undefined ? '' : ' · '}Ramping ${worker.readiness.rampDaysRemaining}d`}
          {worker.readiness.nightExposureCount === undefined
            ? ''
            : `${worker.readiness.payrollOverdueDays === undefined && worker.readiness.rampDaysRemaining === undefined ? '' : ' · '}Night work ${worker.readiness.nightExposureCount}`}
          {worker.readiness.cdlExemptMiles === undefined
            ? ''
            : `${worker.readiness.payrollOverdueDays === undefined && worker.readiness.rampDaysRemaining === undefined && worker.readiness.nightExposureCount === undefined ? '' : ' · '}CDL-exempt within ${worker.readiness.cdlExemptMiles} mi`}
        </p>
      )}
      {worker.readiness.payAccruedCents === undefined ? null : (
        <p className="text-[11px] text-muted-foreground">
          Pay accrued {money(worker.readiness.payAccruedCents)}
          {worker.readiness.withheldPayCents === undefined ||
          worker.readiness.withheldPayCents === 0
            ? ''
            : ` · withheld ${money(worker.readiness.withheldPayCents)}`}
        </p>
      )}
      {worker.certifications.length === 0 ? null : (
        <div className="flex flex-wrap gap-1">
          {worker.certifications.slice(0, 3).map((cert) => (
            <Badge key={cert} variant="outline">
              {cert}
            </Badge>
          ))}
          {worker.certifications.length > 3 ? (
            <Badge variant="outline">+{worker.certifications.length - 3}</Badge>
          ) : null}
        </div>
      )}
      {actions.length === 0 ? null : (
        <div className="flex flex-wrap gap-1">
          {actions.map((action) => (
            <Button
              key={action.id}
              size="xs"
              variant="outline"
              disabled={!action.available}
              title={action.reason ?? action.description}
              aria-label={`${action.label} for ${worker.name}`}
              onClick={() =>
                onOpenAction(action.id, prefillFor(action, worker.id, 'worker'))
              }
            >
              {action.label}
            </Button>
          ))}
        </div>
      )}
    </article>
  );
}

const GAP_RESPONSE: Readonly<Record<CoverageGapReason, string>> = {
  injured: 'reassign the task',
  ill: 'reassign the task',
  'time-off': 'reassign the task',
  fatigued: 'rest the worker',
  'low-morale': 'check in with the worker',
};

function gapTone(
  reason: CoverageGapReason,
): 'destructive' | 'secondary' | 'outline' {
  if (reason === 'injured' || reason === 'ill') return 'destructive';
  if (reason === 'fatigued' || reason === 'low-morale') return 'secondary';
  return 'outline';
}

function CrewHierarchyCard({
  levels,
  members,
  actions,
  onOpenAction,
}: {
  levels: readonly CrewHierarchyLevel[];
  members: ReadonlyMap<string, CrewMember>;
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const populated = levels.filter((level) => level.workers.length > 0);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Crew hierarchy</CardTitle>
      </CardHeader>
      <CardContent>
        {populated.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No workers are employed yet.
          </p>
        ) : (
          <>
            <p className="pb-2 text-[10px] uppercase tracking-wide text-muted-foreground">
              Owner → Manager → Foreman → Specialist → Crew
            </p>
            <ol className="space-y-3" aria-label="Crew hierarchy by level">
              {populated.map((level) => (
                <li key={level.level}>
                  <h3 className={HEADING}>
                    {titleCase(level.level)} ({level.workers.length})
                  </h3>
                  <ul className="space-y-1.5 border-l pl-3">
                    {level.workers.map((worker) => {
                      const member = members.get(worker.workerId);
                      if (member === undefined) return null;
                      return (
                        <li key={`${level.level}:${worker.workerId}`}>
                          <WorkerCard
                            worker={member}
                            actions={actions}
                            onOpenAction={onOpenAction}
                          />
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ol>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function DelegationPolicyCard({
  policies,
  actions,
  onOpenAction,
}: {
  readonly policies: readonly DelegationPolicyRow[];
  readonly actions: readonly GameActionView[];
  readonly onOpenAction: DeskProps['onOpenAction'];
}) {
  const policyAction = actions.find(
    (action) => action.toolName === 'set_autonomy_policy',
  );
  const spendAction = actions.find(
    (action) => action.toolName === 'manage_workforce',
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle>Delegation policy</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {policies.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No foreman holds a policy yet. Hire and promote a foreman, then set
            how much of their work may pass without your review.
          </p>
        ) : (
          policies.map((policy) => (
            <section
              key={policy.managerId}
              aria-label={`Autonomy policy for ${policy.managerId}`}
              className="space-y-1 rounded border p-2 text-xs"
            >
              <div className="flex flex-wrap items-baseline gap-1.5">
                <span className="font-mono">{policy.managerId}</span>
                {policy.reviewThreshold === undefined ? (
                  <Badge variant="outline">No threshold set</Badge>
                ) : (
                  <Badge variant="outline">
                    threshold {policy.reviewThreshold.toFixed(2)} ·{' '}
                    {thresholdMeaning(policy.reviewThreshold)}
                  </Badge>
                )}
                <Badge variant={policy.autoVerify ? 'secondary' : 'outline'}>
                  {policy.autoVerify
                    ? 'Auto-verify on'
                    : 'Auto-verify off'}
                </Badge>
                <span className="ml-auto tabular-nums text-muted-foreground">
                  Spend authority{' '}
                  {policy.spendLimitCents === undefined
                    ? 'unlimited'
                    : money(policy.spendLimitCents)}
                </span>
              </div>
              <p className="tabular-nums text-muted-foreground">
                {policy.pendingCritical === 0
                  ? 'No overdue critical work waits for tonight.'
                  : `Tonight: ${policy.pendingCritical} overdue critical task${
                      policy.pendingCritical === 1 ? '' : 's'
                    } → ${policy.projectedAutoVerified} auto-verified, ${policy.projectedFailsClosed} fail closed.`}
                {policy.pendingCritical === 0
                  ? ''
                  : ' Projection only; the Night pass makes the real call.'}
              </p>
              <p className="tabular-nums text-muted-foreground">
                Outcomes so far: {policy.outcomes.autoVerified} auto-verified ·{' '}
                {policy.outcomes.reviewedOk} reviewed ok ·{' '}
                {policy.outcomes.reviewedBad} reviewed bad
              </p>
              {policy.autoVerifiedTaskIds.length === 0 ? null : (
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-muted-foreground">
                    Auto-verified by policy:
                  </span>
                  {policy.autoVerifiedTaskIds.map((id) => (
                    <Badge key={id} variant="outline" className="font-mono">
                      {id}
                    </Badge>
                  ))}
                </div>
              )}
            </section>
          ))
        )}
        <div className="flex flex-wrap gap-1.5">
          {policyAction === undefined ? null : (
            <Button
              size="sm"
              variant="outline"
              disabled={!policyAction.available}
              title={policyAction.reason ?? policyAction.description}
              onClick={() => onOpenAction(policyAction.id)}
            >
              Set autonomy policy
            </Button>
          )}
          {spendAction === undefined ? null : (
            <Button
              size="sm"
              variant="outline"
              disabled={!spendAction.available}
              title={spendAction.reason ?? spendAction.description}
              onClick={() => onOpenAction(spendAction.id)}
            >
              Manage spend limits
            </Button>
          )}
        </div>
        <p className="text-[10px] text-muted-foreground">
          The threshold is a review floor, not a quality score: work scoring at
          or above it may be auto-verified at Night. Auto-verified tasks are
          still listed above and can be sample-reviewed from the delegation
          board.
        </p>
      </CardContent>
    </Card>
  );
}

function CoverageGapList({ gaps }: { gaps: readonly CoverageGap[] }) {
  if (gaps.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No coverage gaps: nobody is injured, ill, on time off, fatigued or low
        on morale.
      </p>
    );
  }
  return (
    <ul className="space-y-1 text-xs">
      {gaps.map((gap) => (
        <li
          key={`${gap.workerId}:${gap.reason}`}
          className="flex flex-wrap items-baseline gap-2 rounded border p-1.5 tabular-nums"
        >
          <Badge variant={gapTone(gap.reason)}>{titleCase(gap.reason)}</Badge>
          <span className="font-medium">{gap.name}</span>
          <span className="font-mono text-[10px] text-muted-foreground">
            {gap.workerId}
          </span>
          <span className="text-muted-foreground">{gap.detail}</span>
          <span className="ml-auto">Suggested: {GAP_RESPONSE[gap.reason]}</span>
        </li>
      ))}
    </ul>
  );
}

function OwnerDayCard({
  owner,
  ownerOrders,
  actions,
  onOpenAction,
}: {
  owner: CrewMember | undefined;
  ownerOrders: readonly string[];
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const statusAction = actions.find(
    (action) => action.toolName === 'get_owner_status',
  );
  const ring = owner?.ring;
  const used = ring?.usedHours ?? 0;
  const cap = ring?.limitHours;
  const budget = ring?.budgetHours;
  const left = cap === undefined ? undefined : Math.max(0, cap - used);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Owner's day</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-xs">
        <div className="flex flex-wrap items-center gap-2 tabular-nums">
          <span className="font-medium">
            {cap === undefined
              ? `${used} owner hours used`
              : `${used} of ${cap} owner hours used`}
          </span>
          {left === undefined ? null : (
            <span className={MUTED}>{left} left today</span>
          )}
          {budget === undefined ? null : (
            <Badge variant="outline">
              {budget} h sustainable · {cap ?? '?'} h hard limit
            </Badge>
          )}
          {owner === undefined ? null : (
            <Badge variant="outline">
              Workload {owner.readiness.fatigueBand}
            </Badge>
          )}
          {statusAction === undefined ? null : (
            <Button
              size="sm"
              variant="outline"
              className="ml-auto"
              disabled={!statusAction.available}
              title={statusAction.reason ?? statusAction.description}
              onClick={() => onOpenAction(statusAction.id)}
            >
              {statusAction.label}
            </Button>
          )}
        </div>
        {ring === undefined ? (
          <p className={MUTED}>
            Owner hours are not published in this view yet.
          </p>
        ) : (
          <>
            {owner === undefined ? null : <DayRingGauge ring={ring} />}
            <p className={`text-[10px] ${MUTED}`}>
              Off-farm wages, custom work and farm chores all draw from this one
              owner-hour budget. Text equivalent: used {used}
              {left === undefined ? '' : `, left ${left}`}
              {cap === undefined ? '' : `, of ${cap}`}.
            </p>
          </>
        )}
        {ownerOrders.length === 0 ? null : (
          <div>
            <h4 className={HEADING}>Owner-bound orders</h4>
            <ul className="space-y-0.5">
              {ownerOrders.map((order) => (
                <li key={order} className="font-mono text-[11px]">
                  {order}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function SideIncomeCard({
  context,
  actions,
  onOpenAction,
}: {
  context: DeskProps['context'];
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const customHire = customHireDesk(context);
  const offers = customHire?.offers ?? [];
  const openTool = (tool: string, prefill: Record<string, unknown> = {}) => {
    const action =
      actions.find((entry) => entry.toolName === tool) ??
      actions.find((entry) => entry.toolName.startsWith(tool));
    if (action !== undefined) onOpenAction(action.id, prefill);
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Side income</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-xs">
        <div className="flex flex-wrap items-baseline gap-2 tabular-nums">
          {customHire === undefined ? (
            <span className={MUTED}>No cap published yet.</span>
          ) : (
            <>
              <span>Buyer standing {customHire.buyerStanding}</span>
              <span className={MUTED}>
                {customHire.capCents === null
                  ? 'season cap not published'
                  : `season cap left ${money(customHire.capCents)}`}
              </span>
            </>
          )}
        </div>
        {offers.length === 0 ? (
          <p className={MUTED}>
            No off-farm hours today. Your owner hours are all in the farm.
          </p>
        ) : (
          <ul className="space-y-1">
            {offers.map((offer) => (
              <li
                key={offer.offerId}
                className="flex flex-wrap items-baseline gap-2 rounded border border-border/50 p-1.5"
              >
                <span className="font-mono">{offer.offerId}</span>
                {offer.licenceRequired ? (
                  <Badge variant="secondary">licence required</Badge>
                ) : null}
                <span className="tabular-nums">{money(offer.rateCents)}</span>
                <span className={MUTED}>{offer.units} units</span>
                <Button
                  size="sm"
                  variant="outline"
                  className="ml-auto h-6"
                  onClick={() =>
                    openTool(offer.enablingTool, { offerId: offer.offerId })
                  }
                >
                  Record the job
                </Button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap gap-1.5">
          <Button
            size="sm"
            variant="outline"
            className="h-6"
            onClick={() => openTool('quote_custom_job')}
          >
            Quote a custom job
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-6"
            onClick={() => openTool('record_ancillary_income')}
          >
            Take a wage shift
          </Button>
          {customHire === undefined ? null : (
            <Button
              size="sm"
              variant="outline"
              className="h-6"
              onClick={() => openTool(customHire.enablingTool)}
            >
              Post an offer
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function EmployerObligationsCard({
  labour,
  actions,
  onOpenAction,
}: {
  labour: LabourDeskView;
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const statusAction = actions.find(
    (action) => action.toolName === labour.enablingTool,
  );
  const reserveAction = actions.find(
    (action) => action.toolName === labour.reserveEnablingTool,
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle>Employer obligations</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={
              labour.assessedPenaltyCents > 0 ? 'destructive' : 'outline'
            }
          >
            Penalties {money(labour.assessedPenaltyCents)}
          </Badge>
          <span className={MUTED}>
            {labour.penaltyNoticeCount} penalty notice
            {labour.penaltyNoticeCount === 1 ? '' : 's'}
          </span>
          {labour.lastPenaltyNight === undefined ? (
            <span className={MUTED}>last penalty night not recorded</span>
          ) : (
            <span className={`tabular-nums ${MUTED}`}>
              last Y{labour.lastPenaltyNight.yearIndex} day{' '}
              {labour.lastPenaltyNight.day}
            </span>
          )}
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
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="font-medium">Unfiled markers</span>
          {labour.unfiledMarkers.length === 0 ? (
            <span className={MUTED}>none</span>
          ) : (
            <span className="tabular-nums">
              {labour.unfiledMarkers
                .map((marker) => marker.replace(/^labour_filing_unfiled:/, ''))
                .join(' · ')}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="font-medium">Labour reserve</span>
          <span className="tabular-nums">
            bond {money(labour.reserveBondCents)} · on call {labour.onCallHead}
          </span>
          <Badge variant="outline">
            {labour.reserveConfigured ? 'configured' : 'not configured'}
          </Badge>
          {labour.reserveLastDraw === undefined ? null : (
            <span className={`tabular-nums ${MUTED}`}>
              last draw Y{labour.reserveLastDraw.yearIndex} day{' '}
              {labour.reserveLastDraw.day}
            </span>
          )}
          {reserveAction === undefined ? null : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onOpenAction(reserveAction.id)}
            >
              {reserveAction.label}
            </Button>
          )}
        </div>
        <p className={MUTED}>
          Posted penalties and reserve as of day {labour.freshAsOfDay}. The
          engine owns the penalty math; this card only reads it.
        </p>
      </CardContent>
    </Card>
  );
}

function PayrollBoardCard({
  board,
  deadline,
  hold,
  payAction,
  onOpenAction,
}: {
  board: PayrollBoard;
  deadline: PayrollDeadline | undefined;
  hold: PayrollHold;
  payAction: GameActionView | undefined;
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const dueTone =
    deadline === undefined
      ? 'outline'
      : deadline.dueInDays < 0 || hold.overdueDays > 0
        ? 'destructive'
        : deadline.dueInDays <= 3
          ? 'secondary'
          : 'outline';
  return (
    <Card>
      <CardHeader>
        <CardTitle>Payroll board</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {board.rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">No workers to pay.</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {deadline === undefined ? (
                <Badge variant="outline">Payroll due date not published</Badge>
              ) : (
                <Badge variant={dueTone}>
                  {deadline.dueInDays < 0
                    ? `Payroll ${-deadline.dueInDays}d late`
                    : `Payroll due in ${deadline.dueInDays}d`}
                </Badge>
              )}
              {deadline === undefined || deadline.amountCents <= 0 ? null : (
                <span className="tabular-nums">
                  Wages due {money(deadline.amountCents)}
                </span>
              )}
              {hold.withheldCents > 0 ? (
                <span className="tabular-nums text-muted-foreground">
                  Withheld {money(hold.withheldCents)}
                </span>
              ) : null}
              {hold.overdueDays > 0 ? (
                <span className="text-destructive tabular-nums">
                  {hold.overdueDays}d overdue
                </span>
              ) : null}
              {payAction === undefined ? null : (
                <Button
                  size="sm"
                  variant="outline"
                  className="ml-auto"
                  onClick={() => onOpenAction(payAction.id)}
                >
                  Pay payroll
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {board.headcount} worker{board.headcount === 1 ? '' : 's'} ·
              hourly rate, hours today and accrued pay as published. No weekly
              cost is derived.
            </p>
            <div className="overflow-auto">
              <table className="w-full text-xs tabular-nums">
                <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                  Per-worker payroll detail. A dash means the engine did not
                  publish that value.
                </caption>
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-1 font-medium">
                      Worker
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Role
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Rate / hour
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Hours today
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Overtime
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Accrued
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Withheld
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {board.rows.map((row) => (
                    <tr
                      key={row.workerId}
                      className="border-b border-border/50"
                    >
                      <th scope="row" className="py-1 text-left font-normal">
                        <span className="block font-medium">{row.name}</span>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {row.workerId}
                        </span>
                      </th>
                      <td className="py-1">{titleCase(row.role)}</td>
                      <td className={ROW}>
                        {row.owner && row.wageCentsPerHour === 0
                          ? "0¢ - owner's own labour is unpaid"
                          : `${money(row.wageCentsPerHour)}/hr`}
                      </td>
                      <td className={ROW}>{row.hoursToday ?? '–'}</td>
                      <td className={ROW}>
                        {row.overtimeHours === undefined ||
                        row.overtimeHours <= 0
                          ? '–'
                          : row.owner
                            ? `${row.overtimeHours} h unpaid`
                            : `${row.overtimeHours} h`}
                      </td>
                      <td className={ROW}>
                        {row.payAccruedCents === undefined
                          ? '–'
                          : money(row.payAccruedCents)}
                      </td>
                      <td className={ROW}>
                        {row.withheldPayCents === undefined ||
                        row.withheldPayCents === 0
                          ? '–'
                          : money(row.withheldPayCents)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                {hold.accruedCents > 0 || hold.withheldCents > 0 ? (
                  <tfoot>
                    <tr className="text-muted-foreground">
                      <th
                        scope="row"
                        colSpan={5}
                        className="py-1 text-left font-normal"
                      >
                        Totals
                      </th>
                      <td className={ROW}>{money(hold.accruedCents)}</td>
                      <td className={ROW}>{money(hold.withheldCents)}</td>
                    </tr>
                  </tfoot>
                ) : null}
              </table>
            </div>
            <p className="text-xs text-muted-foreground">
              Roles:{' '}
              {board.roleCounts
                .map((entry) => `${titleCase(entry.role)} ${entry.count}`)
                .join(' · ')}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function CertificationLedgerCard({
  rows,
}: {
  rows: readonly CertificationLedgerRow[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Certification ledger</CardTitle>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No certifications on file.
          </p>
        ) : (
          <ul className="space-y-1 text-xs">
            {rows.map((row) => (
              <li
                key={row.workerId}
                className="flex flex-wrap items-baseline gap-1.5 rounded border p-1.5"
              >
                <span className="font-medium">{row.name}</span>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {row.workerId}
                </span>
                {row.certifications.map((cert) => (
                  <Badge key={cert} variant="outline">
                    {cert}
                  </Badge>
                ))}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function DutyRow({
  record,
  actions,
  onOpenAction,
}: {
  record: EntityRecordView;
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const statuses = Object.entries(record.fields ?? {})
    .filter(([key]) => STATUS_FIELD.test(key))
    .slice(0, 6);
  return (
    <li className="space-y-1 rounded border p-2 text-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="outline">{record.kind}</Badge>
        <span className="font-mono">{record.id}</span>
        {record.label === undefined ? null : (
          <span className="text-muted-foreground">{record.label}</span>
        )}
      </div>
      {statuses.length === 0 ? null : (
        <div className="flex flex-wrap gap-x-3 text-muted-foreground">
          {statuses.map(([key, value]) => (
            <span key={key}>
              {titleCase(key)}: {formatValue(key, value)}
            </span>
          ))}
        </div>
      )}
      {actions.length === 0 ? null : (
        <div className="flex flex-wrap gap-1">
          {actions.map((action) => (
            <Button
              key={action.id}
              size="xs"
              variant="outline"
              disabled={!action.available}
              title={action.reason ?? action.description}
              aria-label={`${action.label} for ${record.id}`}
              onClick={() =>
                onOpenAction(
                  action.id,
                  prefillFor(action, record.id, record.kind),
                )
              }
            >
              {action.label}
            </Button>
          ))}
        </div>
      )}
    </li>
  );
}

function DelegationBoard({
  rows,
  available,
  verify,
  backlog,
  onOpenAction,
}: {
  readonly rows: readonly TaskQueueRow[];
  readonly available: readonly WorkerRosterRow[];
  readonly verify?: GameActionView;
  readonly backlog?: {
    readonly criticalUnreviewed: number;
    readonly taskIds: readonly string[];
  };
  readonly onOpenAction: DeskProps['onOpenAction'];
}) {
  const lanes = delegationLanes(rows);
  const taskKey = verify?.propertyKeys.find((key) => /task/i.test(key));
  const outcomeKey = verify?.propertyKeys.find((key) => /outcome/i.test(key));
  const openVerify = (row: TaskQueueRow, outcome: 'ok' | 'bad'): void => {
    if (verify === undefined) return;
    onOpenAction(verify.id, {
      ...(taskKey === undefined ? {} : { [taskKey]: row.id }),
      ...(outcomeKey === undefined ? {} : { [outcomeKey]: outcome }),
    });
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Delegation board</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {backlog === undefined ? null : (
          <div className="flex flex-wrap items-center gap-2 rounded border border-destructive/50 bg-destructive/5 p-1.5 text-xs">
            <Badge variant="destructive">
              {backlog.criticalUnreviewed} critical unreviewed
            </Badge>
            {backlog.taskIds.map((id) => (
              <span key={id} className="font-mono">
                {id}
              </span>
            ))}
            <span className="text-muted-foreground">
              Review these first; critical work waits for a manager.
            </span>
          </div>
        )}
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {DELEGATION_LANES.map((lane) => (
            <section
              key={lane}
              aria-label={`${DELEGATION_LANE_LABELS[lane]} lane`}
              className="rounded border p-1.5"
            >
              <h3 className={HEADING}>
                {DELEGATION_LANE_LABELS[lane]} ({lanes[lane].length})
              </h3>
              {lanes[lane].length === 0 ? (
                <p className="text-[11px] text-muted-foreground">Empty.</p>
              ) : (
                <ul className="space-y-1">
                  {lanes[lane].map((row) => (
                    <li
                      key={row.id}
                      className="rounded border border-dashed p-1 text-[11px]"
                    >
                      <div className="flex flex-wrap items-baseline gap-1.5">
                        <span className="font-mono">{row.id}</span>
                        <Badge variant="outline">{titleCase(row.kind)}</Badge>
                        {row.status === undefined ? null : (
                          <span className="text-muted-foreground">
                            {row.status}
                          </span>
                        )}
                        {row.workerId === undefined ? null : (
                          <span className="font-mono">{row.workerId}</span>
                        )}
                      </div>
                      {row.label === undefined ? null : (
                        <p className="text-muted-foreground">{row.label}</p>
                      )}
                      <p className="text-muted-foreground">
                        {row.progressHours === undefined
                          ? 'progress not published'
                          : `${row.progressHours}${
                              row.requiredHours === undefined
                                ? ''
                                : ` / ${row.requiredHours}`
                            } h`}
                        {row.attendance === undefined
                          ? ''
                          : ` · attendance ${row.attendance}`}
                        {row.workQuality === undefined
                          ? ''
                          : ` · quality ${row.workQuality}`}
                        {row.reviewState === undefined
                          ? ''
                          : ` · review ${row.reviewState}`}
                        {row.dueDay === undefined
                          ? ''
                          : ` · due day ${row.dueDay}`}
                      </p>
                      {lane === 'in-review' && verify !== undefined ? (
                        <div className="mt-1 flex gap-1">
                          <Button
                            size="xs"
                            variant="outline"
                            disabled={!verify.available}
                            title={verify.reason ?? verify.description}
                            onClick={() => openVerify(row, 'ok')}
                          >
                            Approve
                          </Button>
                          <Button
                            size="xs"
                            variant="destructive"
                            disabled={!verify.available}
                            title={verify.reason ?? verify.description}
                            onClick={() => openVerify(row, 'bad')}
                          >
                            Reject
                          </Button>
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
        <div>
          <h3 className={HEADING}>Available hands</h3>
          {available.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No hand is available: everyone is injured, ill, on leave or out of
              hours.
            </p>
          ) : (
            <ul className="flex flex-wrap gap-1.5 text-xs">
              {available.map((member) => (
                <li key={member.id} className="rounded border px-2 py-1">
                  <span className="font-medium">{member.name}</span>{' '}
                  <span className="text-muted-foreground">
                    {member.role ?? member.id} · {member.fatigue} fatigue
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="text-[10px] text-muted-foreground">
          Approve/reject opens the verify action with this task; the engine
          still applies the reviewer and autonomy gates.
        </p>
      </CardContent>
    </Card>
  );
}

export function PeopleDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView>();
  const [wizardOpen, setWizardOpen] = useState(false);
  const crew = context.workers.map(crewFrom);
  const roster = workerRoster(context.workers);
  const queue = taskQueue(context.records);
  const hints = absenceHints(roster, queue);
  const workerFacts = new Map<string, Record<string, unknown>>();
  for (const record of context.records) {
    if (!/worker/i.test(record.kind)) continue;
    workerFacts.set(record.id, record.fields ?? {});
  }
  const readiness = asRecord(context.desks?.readiness);
  const readinessCrew = Array.isArray(readiness['crew'])
    ? readiness['crew']
    : [];
  const readinessById = new Map<string, Record<string, unknown>>();
  for (const entry of readinessCrew) {
    const record = asRecord(entry);
    const id = text(record['workerId']);
    if (id !== undefined) readinessById.set(id, record);
  }
  const onboarding = context.workers.map((raw) => {
    const record = asRecord(raw);
    const id = text(record['workerId']);
    const facts = id === undefined ? undefined : workerFacts.get(id);
    return onboardingNote(
      facts === undefined ? record : { ...record, ...facts },
      context.session.day,
      context.session.yearIndex,
    );
  });
  const trainingRows = roster.flatMap((member, index) => {
    const raw = asRecord(context.workers[index]);
    const readinessEntry = readinessById.get(member.id);
    const progress = trainingProgress(
      readinessEntry === undefined ? raw : { ...raw, ...readinessEntry },
    );
    return progress === undefined ? [] : [{ member, progress }];
  });
  const hourlyPayroll = crew.reduce(
    (total, member) => total + member.wageCents,
    0,
  );
  const unwell = crew.filter((member) => member.injured || member.ill).length;
  const certified = crew.filter(
    (member) => member.certifications.length > 0,
  ).length;
  const hierarchy = crewHierarchy(context.workers);
  const gaps = coverageGaps(context.workers);
  const payroll = payrollBoard(context.workers);
  const labour = labourDesk(context);
  const payrollDue = payrollDeadline(context.deadlines);
  const payrollHeld = payrollHold(readinessCrew);
  const delegationPolicyRows = delegationPolicies(readiness);
  const payPayroll = actions.find(
    (action) => action.toolName === 'pay_payroll' && action.available,
  );
  const ledger = certificationLedger(context.workers);
  const crewById = new Map(crew.map((member) => [member.id, member]));
  const ownerMember = crew.find((member) => member.readiness.owner);
  const ownerOrders = context.workOrders
    .filter(
      (order) =>
        ownerMember !== undefined && order.operatorId === ownerMember.id,
    )
    .slice(0, 6)
    .map((order) => `${order.id} · ${order.operation} · ${order.status}`);
  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of context.records) {
    if (PEOPLE_KIND.test(record.kind) && recordMatches(record, needle))
      grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }
  const duties = context.records.filter((record) =>
    DUTY_KIND.test(record.kind),
  );
  const dutyActions = pickActions(actions, DUTY_TOOL, 2);
  const perWorkerActions = workerVerbs(actions);
  const quickActions = pickActions(actions, PEOPLE_TOOL, MAX_ACTIONS);
  const liveMetrics =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const copyId = (id: string): void => {
    void navigator.clipboard?.writeText(id);
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <StatChip
          label="Employed"
          value={crew.filter((member) => !member.readiness.owner).length}
        />
        <StatChip label="Hourly payroll" value={money(hourlyPayroll)} />
        <StatChip label="Injured / ill" value={unwell} />
        <StatChip label="Certified" value={certified} />
      </div>

      {wizardOpen ? (
        <WorkerTaskWizard
          context={context}
          actions={actions}
          onOpenAction={onOpenAction}
          onClose={() => setWizardOpen(false)}
        />
      ) : (
        <div>
          <Button size="sm" onClick={() => setWizardOpen(true)}>
            Guided task
          </Button>
        </div>
      )}

      <CrewHierarchyCard
        levels={hierarchy}
        members={crewById}
        actions={perWorkerActions}
        onOpenAction={onOpenAction}
      />

      <DelegationPolicyCard
        policies={delegationPolicyRows}
        actions={actions}
        onOpenAction={onOpenAction}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <OwnerDayCard
          owner={ownerMember}
          ownerOrders={ownerOrders}
          actions={actions}
          onOpenAction={onOpenAction}
        />
        <SideIncomeCard
          context={context}
          actions={actions}
          onOpenAction={onOpenAction}
        />
      </div>

      {labour === undefined ? null : (
        <EmployerObligationsCard
          labour={labour}
          actions={actions}
          onOpenAction={onOpenAction}
        />
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Coverage gaps</CardTitle>
          </CardHeader>
          <CardContent>
            <CoverageGapList gaps={gaps} />
          </CardContent>
        </Card>
        <PayrollBoardCard
          board={payroll}
          deadline={payrollDue}
          hold={payrollHeld}
          payAction={payPayroll}
          onOpenAction={onOpenAction}
        />
      </div>

      <CertificationLedgerCard rows={ledger} />

      <Card>
        <CardHeader>
          <CardTitle>Crew roster</CardTitle>
        </CardHeader>
        <CardContent>
          {roster.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No workers are employed yet.
            </p>
          ) : (
            <div className="overflow-auto">
              <table className="w-full text-xs tabular-nums">
                <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                  Employed crew, availability flags and onboarding notes
                </caption>
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-1 font-medium">
                      Worker
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Role
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Skill
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Wage
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Fatigue
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Flags
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Onboarding
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {roster.map((member, index) => (
                    <tr key={member.id} className="border-b border-border/50">
                      <th scope="row" className="py-1 text-left font-normal">
                        <span className="block font-medium">{member.name}</span>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {member.id}
                        </span>
                      </th>
                      <td className="py-1">
                        {member.role === undefined
                          ? '—'
                          : titleCase(member.role)}
                      </td>
                      <td className={ROW}>
                        {member.skill === undefined ||
                        /owner/i.test(member.role ?? '')
                          ? '—'
                          : member.skill.toFixed(2)}
                      </td>
                      <td className={ROW}>
                        {/owner/i.test(member.role ?? '')
                          ? '0¢ - unpaid'
                          : `${money(member.wageCentsPerHour)}/hr`}
                      </td>
                      <td className={ROW}>{member.fatigue}</td>
                      <td className="py-1">
                        {/owner/i.test(member.role ?? '')
                          ? 'Owner'
                          : member.flags.length === 0
                            ? 'Active'
                            : member.flags.join(', ')}
                      </td>
                      <td className="py-1 text-muted-foreground">
                        {onboarding[index] ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {roster.every((member) => /owner/i.test(member.role ?? '')) ? (
            <p className="text-xs text-muted-foreground">
              Only the owner is on the crew. Hire a hand before delegating work.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Crew records</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Input
                aria-label="Search worker, assignment, and duty records"
                placeholder="Search workers, tasks, duties…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {grouped.size === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No people records match.
                </p>
              ) : (
                <div className="max-h-96 space-y-3 overflow-auto">
                  {[...grouped.entries()].map(([kind, entries]) => (
                    <div key={kind}>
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
                                  <span className="text-muted-foreground">
                                    {record.label}
                                  </span>
                                )}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tasks &amp; duties</CardTitle>
            </CardHeader>
            <CardContent>
              {duties.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No task or duty records yet.
                </p>
              ) : (
                <ul className="max-h-80 space-y-2 overflow-auto">
                  {duties.map((record) => (
                    <DutyRow
                      key={`${record.kind}:${record.id}`}
                      record={record}
                      actions={dutyActions}
                      onOpenAction={onOpenAction}
                    />
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Record details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {selected === undefined ? (
                <p className="text-sm text-muted-foreground">
                  Select a worker, assignment, or duty on the left to see its
                  details.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{selected.kind}</Badge>
                    <span className="font-mono text-sm">{selected.id}</span>
                    <Button
                      size="sm"
                      variant="outline"
                      className="ml-auto"
                      aria-label={`Copy id ${selected.id}`}
                      onClick={() => copyId(selected.id)}
                    >
                      Copy id
                    </Button>
                  </div>
                  {selected.label === undefined ? null : (
                    <p className="text-sm">{selected.label}</p>
                  )}
                  {selected.detail === undefined ? null : (
                    <p className="text-xs text-muted-foreground">
                      {selected.detail}
                    </p>
                  )}
                  <FieldList
                    entries={Object.entries(selected.fields ?? {}).map(
                      ([label, value]) => ({ label, value }),
                    )}
                  />
                  {liveMetrics.length === 0 ? null : (
                    <FieldList title="Live status" entries={liveMetrics} />
                  )}
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick actions</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-1.5">
              {quickActions.map((action) => (
                <Button
                  key={action.id}
                  size="sm"
                  variant="outline"
                  disabled={!action.available}
                  title={action.reason ?? action.description}
                  onClick={() =>
                    onOpenAction(
                      action.id,
                      prefillFor(action, selected?.id, selected?.kind ?? ''),
                    )
                  }
                >
                  {action.label}
                </Button>
              ))}
              {quickActions.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No workforce actions are available right now.
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <DelegationBoard
          rows={queue}
          available={roster.filter((member) => member.flags.length === 0)}
          verify={actions.find((action) => action.toolName === 'verify_task')}
          backlog={context.reviewBacklog}
          onOpenAction={onOpenAction}
        />

        <Card>
          <CardHeader>
            <CardTitle>Reassignment hints</CardTitle>
          </CardHeader>
          <CardContent>
            {hints.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No injured, ill, or on-leave worker has open tasks.
              </p>
            ) : (
              <ul className="space-y-1 text-xs">
                {hints.map((hint) => (
                  <li
                    key={`${hint.workerId}:${hint.taskId}`}
                    className="flex flex-wrap items-baseline gap-2 rounded border p-1.5"
                  >
                    <Badge variant="destructive">{hint.reason}</Badge>
                    <span className="font-medium">{hint.workerName}</span>
                    <span className="text-muted-foreground">reassign</span>
                    <span className="font-mono">{hint.taskId}</span>
                    <span className="text-muted-foreground">
                      {titleCase(hint.kind)}
                    </span>
                    {hint.dueDay === undefined ? null : (
                      <span>due day {hint.dueDay}</span>
                    )}
                    {hint.daysLeft === undefined ? null : (
                      <span>{hint.daysLeft}d left</span>
                    )}
                    {hint.priority === undefined ? null : (
                      <Badge variant="outline">{hint.priority}</Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Training &amp; exams</CardTitle>
          </CardHeader>
          <CardContent>
            {trainingRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No certifications or exam records yet.
              </p>
            ) : (
              <ul className="space-y-1 text-xs">
                {trainingRows.map(({ member, progress }) => (
                  <li
                    key={member.id}
                    className="flex flex-wrap items-baseline gap-1.5 rounded border p-1.5"
                  >
                    <span className="font-medium">{member.name}</span>
                    {progress.certifications.map((cert) => (
                      <Badge key={cert} variant="outline">
                        {cert}
                      </Badge>
                    ))}
                    {progress.certAttempts === undefined ? null : (
                      <span className="text-muted-foreground">
                        exam attempts {progress.certAttempts}
                      </span>
                    )}
                    {progress.nextAttemptDay === undefined ? null : (
                      <span className="text-muted-foreground">
                        retry day {progress.nextAttemptDay}
                        {progress.nextAttemptYearIndex === undefined
                          ? ''
                          : ` · Y${progress.nextAttemptYearIndex + 1}`}
                      </span>
                    )}
                    {progress.trainingDays === undefined ? null : (
                      <span className="text-muted-foreground">
                        training days {progress.trainingDays}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
