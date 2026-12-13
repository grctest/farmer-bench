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
  PayrollBoard,
} from '@/game/crew-plan';
import {
  absenceHints,
  certificationLedger,
  coverageGaps,
  crewHierarchy,
  onboardingNote,
  payrollBoard,
  taskQueue,
  trainingProgress,
  workerRoster,
} from '@/game/crew-plan';
import { asRecord } from '@/game/format.ts';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';
import { WorkerTaskWizard } from './worker-task-wizard';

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
        <span>skill {worker.skill.toFixed(2)}</span>
        <span>{money(worker.wageCents)}/hr</span>
      </div>
      <div className="flex flex-wrap gap-1 tabular-nums">
        <Badge variant="outline">
          Fatigue {Math.round(worker.fatigue)}/100
        </Badge>
        {worker.morale === undefined ? null : (
          <Badge variant="outline">
            Morale {Math.round(worker.morale)}/100
          </Badge>
        )}
      </div>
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

function PayrollBoardCard({ board }: { board: PayrollBoard }) {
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
            <p className="text-xs text-muted-foreground">
              {board.headcount} worker{board.headcount === 1 ? '' : 's'} ·
              hourly rates only; hours and weekly cost are not projected.
            </p>
            <div className="overflow-auto">
              <table className="w-full text-xs tabular-nums">
                <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                  Hourly wage per worker. Hours are not projected.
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
                      <td className={ROW}>{money(row.wageCentsPerHour)}/hr</td>
                    </tr>
                  ))}
                </tbody>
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
  const ledger = certificationLedger(context.workers);
  const crewById = new Map(crew.map((member) => [member.id, member]));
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
        <StatChip label="Employed" value={crew.length} />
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

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Coverage gaps</CardTitle>
          </CardHeader>
          <CardContent>
            <CoverageGapList gaps={gaps} />
          </CardContent>
        </Card>
        <PayrollBoardCard board={payroll} />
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
                        {member.skill === undefined
                          ? '—'
                          : member.skill.toFixed(2)}
                      </td>
                      <td className={ROW}>
                        {money(member.wageCentsPerHour)}/hr
                      </td>
                      <td className={ROW}>{member.fatigue}</td>
                      <td className="py-1">
                        {member.flags.length === 0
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
        <Card>
          <CardHeader>
            <CardTitle>Task queue</CardTitle>
          </CardHeader>
          <CardContent>
            {queue.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No task or duty records yet.
              </p>
            ) : (
              <div className="max-h-80 overflow-auto">
                <table className="w-full text-xs tabular-nums">
                  <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                    Tasks, duties, assignments and delegations
                  </caption>
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-1 font-medium">
                        Task
                      </th>
                      <th scope="col" className="py-1 font-medium">
                        Kind
                      </th>
                      <th scope="col" className="py-1 font-medium">
                        Status
                      </th>
                      <th scope="col" className="py-1 font-medium">
                        Worker
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Due
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Days left
                      </th>
                      <th scope="col" className="py-1 font-medium">
                        Priority
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {queue.map((task) => (
                      <tr
                        key={`${task.kind}:${task.id}`}
                        className="border-b border-border/50"
                      >
                        <th
                          scope="row"
                          className="py-1 text-left font-mono font-normal"
                        >
                          {task.id}
                        </th>
                        <td className="py-1">{titleCase(task.kind)}</td>
                        <td className="py-1">{task.status ?? '—'}</td>
                        <td className="py-1 font-mono">
                          {task.workerId ?? '—'}
                        </td>
                        <td className={ROW}>{task.dueDay ?? '—'}</td>
                        <td className={ROW}>{task.daysLeft ?? '—'}</td>
                        <td className="py-1">{task.priority ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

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
