import { type ReactNode, useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import {
  DateWindow,
  type LedgerRow,
  LedgerTable,
  StatusCard,
  Timeline,
  type TimelineItem,
  type Tone,
} from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord, formatMoney, formatQuantity } from '@/game/format.ts';
import {
  certificationAudit,
  navDelta,
  programFinancials,
  programTimeline,
  spotCheckStatus,
} from '@/game/program-plan';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';
import { ProgramApplicationWizard } from './program-application-wizard';

// @lat: [[web-client#Web client#Components#Programs desk]]
const PROGRAM_KIND =
  /program|application|certif|lease|easement|policy|audit|chain|ecosystem/i;
const PROGRAM_TOOL =
  /program|certif|compliance|application|audit|verif|lease|easement|conservation/i;

/** An engine id in player words; keep the raw id in a title for support. */
function plainId(id: string): string {
  return id
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[_.:/-]+/)
    .filter((part) => part.length > 0)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

function formatValue(key: string, value: string | number | boolean): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  const basis = /estimat|project|forecast|advisory/i.test(key)
    ? 'estimated'
    : 'measured';
  const honest = key.endsWith('Cents')
    ? formatMoney(value, basis)
    : formatQuantity(value, undefined, basis);
  return honest.basis === 'estimated' ? `${honest.text} (est.)` : honest.text;
}

function prefillFor(
  action: DeskProps['actions'][number],
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const candidates = [`${base}_id`, `${base}Id`, 'application_id', 'lease_id'];
  const key = action.propertyKeys.find((entry) => candidates.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function StatChip({ label, value }: { label: string; value: number }) {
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
  entries,
}: {
  entries: readonly { label: string; value: string | number | boolean }[];
}) {
  if (entries.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {entries.map((entry) => (
        <div key={entry.label} className="contents">
          <dt className="text-muted-foreground">{titleCase(entry.label)}</dt>
          <dd className="text-right tabular-nums">
            {formatValue(entry.label, entry.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const MUTED = 'text-muted-foreground';

function EmptyNote({ children }: { children: ReactNode }) {
  return <p className={`text-xs ${MUTED}`}>{children}</p>;
}

function dayTone(daysLeft: number | undefined): Tone {
  if (daysLeft === undefined) return 'info';
  if (daysLeft <= 0) return 'danger';
  if (daysLeft <= 14) return 'warning';
  return 'info';
}

function timelineTone(entry: {
  daysLeft?: number;
  consequence?: string;
}): Tone {
  if (entry.consequence !== undefined) return 'warning';
  return dayTone(entry.daysLeft);
}

function FinancialsSection({
  financials,
}: {
  financials: ReturnType<typeof programFinancials>;
}) {
  const rows: LedgerRow[] = financials.map((row) => {
    const note =
      row.estimate === true
        ? 'Estimate · limit − payment'
        : row.cents === undefined
          ? row.value
          : row.sourceKey === undefined
            ? undefined
            : `from ${row.sourceKey}`;
    return {
      label: row.label,
      ...(row.cents === undefined
        ? {}
        : /^clawback|repay/i.test(row.label)
          ? { debitCents: Math.abs(row.cents) }
          : /^payment|^premium/i.test(row.label)
            ? { creditCents: row.cents }
            : { balanceCents: row.cents }),
      ...(note === undefined ? {} : { note }),
    };
  });
  return (
    <StatusCard
      title="Financials"
      status={
        financials.some((row) => row.estimate === true)
          ? 'has estimate'
          : undefined
      }
      tone="info"
      hint="Only amounts this record reports are shown; remaining is an estimate."
    >
      {rows.length === 0 ? (
        <EmptyNote>
          No payment, AGI, limit, premium or clawback reported.
        </EmptyNote>
      ) : (
        <LedgerTable rows={rows} emptyLabel="No financial rows." />
      )}
    </StatusCard>
  );
}

function TimelineSection({
  entries,
  currentDay,
}: {
  entries: ReturnType<typeof programTimeline>;
  currentDay: number;
}) {
  const atFor = (entry: (typeof entries)[number]): string | undefined => {
    if (entry.daysLeft !== undefined) {
      return entry.daysLeft < 0
        ? `${Math.abs(entry.daysLeft)} days ago`
        : `${entry.daysLeft} days left`;
    }
    return entry.day === undefined ? undefined : `day ${entry.day}`;
  };
  const items: TimelineItem[] = entries.map((entry, index) => {
    const at = atFor(entry);
    return {
      id: `${entry.label}-${index}`,
      title: entry.label,
      ...(at === undefined ? {} : { at }),
      ...(entry.consequence === undefined ? {} : { detail: entry.consequence }),
      tone: timelineTone(entry),
    };
  });
  const window = entries.find((entry) => entry.day !== undefined);
  return (
    <StatusCard
      title="Timeline"
      status={window === undefined ? undefined : `day ${window.day}`}
      tone={dayTone(window?.daysLeft)}
      hint="Deadline, end-day, spot-check and audit dates with any named consequence."
    >
      {entries.length === 0 ? (
        <EmptyNote>
          No deadline, end day, spot-check or audit day reported.
        </EmptyNote>
      ) : (
        <>
          {window?.day === undefined ? null : (
            <DateWindow
              label={window.label}
              startDay={Math.min(currentDay, window.day)}
              endDay={Math.max(currentDay, window.day)}
              currentDay={currentDay}
            />
          )}
          <Timeline items={items} emptyLabel="No dated entries." />
        </>
      )}
    </StatusCard>
  );
}

function SpotCheckSection({
  spot,
}: {
  spot: ReturnType<typeof spotCheckStatus>;
}) {
  const empty =
    spot.dueDay === undefined &&
    spot.daysLeft === undefined &&
    spot.passed === undefined &&
    spot.failed === undefined &&
    spot.note === undefined &&
    spot.tolerance === undefined &&
    spot.variance === undefined;
  const status =
    spot.failed === true
      ? 'failed'
      : spot.passed === true
        ? 'passed'
        : undefined;
  return (
    <StatusCard
      title="Spot check"
      status={status}
      tone={
        spot.failed === true
          ? 'danger'
          : spot.passed === true
            ? 'success'
            : 'muted'
      }
      hint="Acreage spot checks compare reported acres with on-the-ground evidence."
    >
      {empty ? (
        <EmptyNote>No spot-check day, result or note reported.</EmptyNote>
      ) : (
        <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
          {spot.dueDay === undefined ? null : (
            <div className="contents">
              <dt className={MUTED}>Due day</dt>
              <dd className="text-right tabular-nums">{spot.dueDay}</dd>
            </div>
          )}
          {spot.daysLeft === undefined ? null : (
            <div className="contents">
              <dt className={MUTED}>Days left</dt>
              <dd className="text-right tabular-nums">{spot.daysLeft}</dd>
            </div>
          )}
          {spot.note === undefined ? null : (
            <div className="contents">
              <dt className={MUTED}>Note</dt>
              <dd className="text-right">{spot.note}</dd>
            </div>
          )}
          {spot.tolerance === undefined ? null : (
            <div className="contents">
              <dt className={MUTED}>Tolerance</dt>
              <dd className="text-right tabular-nums">{spot.tolerance}</dd>
            </div>
          )}
          {spot.variance === undefined ? null : (
            <div className="contents">
              <dt className={MUTED}>Variance</dt>
              <dd
                className={`text-right tabular-nums ${
                  spot.tolerance !== undefined &&
                  Math.abs(spot.variance) > Math.abs(spot.tolerance)
                    ? 'text-destructive'
                    : ''
                }`}
              >
                {spot.variance}
              </dd>
            </div>
          )}
        </dl>
      )}
    </StatusCard>
  );
}

function AuditSection({
  audit,
}: {
  audit: ReturnType<typeof certificationAudit>;
}) {
  const complete = audit.recordsComplete;
  return (
    <StatusCard
      title="Certification audit"
      status={
        audit.status ??
        (complete === undefined
          ? undefined
          : complete
            ? 'records complete'
            : 'records missing')
      }
      tone={
        complete === false
          ? 'warning'
          : complete === true
            ? 'success'
            : audit.status === undefined
              ? 'muted'
              : 'info'
      }
      hint="Audit readiness comes from the record's own counts; missing records is expected minus filed."
    >
      {audit.status === undefined &&
      audit.recordsComplete === undefined &&
      audit.expectedRecords === undefined &&
      audit.missingRecords === undefined &&
      audit.premiumPct === undefined &&
      audit.feeCentsPerAcre === undefined &&
      audit.auditDueDay === undefined &&
      audit.daysLeft === undefined ? (
        <EmptyNote>No audit status, records or premium reported.</EmptyNote>
      ) : (
        <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
          {audit.status === undefined ? null : (
            <div className="contents">
              <dt className={MUTED}>Status</dt>
              <dd className="text-right">{audit.status}</dd>
            </div>
          )}
          {audit.recordsComplete === undefined ? null : (
            <div className="contents">
              <dt className={MUTED}>Records complete</dt>
              <dd className="text-right">
                {audit.recordsComplete ? 'yes' : 'no'}
              </dd>
            </div>
          )}
          {audit.expectedRecords === undefined ? null : (
            <div className="contents">
              <dt className={MUTED}>Expected records</dt>
              <dd className="text-right tabular-nums">
                {audit.expectedRecords}
              </dd>
            </div>
          )}
          {audit.missingRecords === undefined ? null : (
            <div className="contents">
              <dt className={MUTED}>Missing records</dt>
              <dd className="text-right tabular-nums">
                {audit.missingRecords}
              </dd>
            </div>
          )}
          {audit.premiumPct === undefined ? null : (
            <div className="contents">
              <dt className={MUTED}>Premium</dt>
              <dd className="text-right tabular-nums">{audit.premiumPct}%</dd>
            </div>
          )}
          {audit.feeCentsPerAcre === undefined ? null : (
            <div className="contents">
              <dt className={MUTED}>Fee per acre</dt>
              <dd className="text-right tabular-nums">
                {money(audit.feeCentsPerAcre)}
              </dd>
            </div>
          )}
          {audit.auditDueDay === undefined ? null : (
            <div className="contents">
              <dt className={MUTED}>Audit due day</dt>
              <dd className="text-right tabular-nums">{audit.auditDueDay}</dd>
            </div>
          )}
          {audit.daysLeft === undefined ? null : (
            <div className="contents">
              <dt className={MUTED}>Days left</dt>
              <dd className="text-right tabular-nums">{audit.daysLeft}</dd>
            </div>
          )}
        </dl>
      )}
    </StatusCard>
  );
}

function NavDeltaSection({ delta }: { delta: ReturnType<typeof navDelta> }) {
  const empty =
    delta.beforeCents === undefined &&
    delta.afterCents === undefined &&
    delta.deltaCents === undefined;
  return (
    <StatusCard
      title="NAV delta"
      status={delta.deltaCents === undefined ? undefined : 'estimate'}
      tone={
        delta.deltaCents === undefined
          ? 'muted'
          : delta.deltaCents < 0
            ? 'danger'
            : 'success'
      }
      hint="Delta is after − before when both are reported."
    >
      {empty ? (
        <EmptyNote>No NAV before, after or delta reported.</EmptyNote>
      ) : (
        <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
          {delta.beforeCents === undefined ? null : (
            <div className="contents">
              <dt className={MUTED}>Before</dt>
              <dd className="text-right tabular-nums">
                {money(delta.beforeCents)}
              </dd>
            </div>
          )}
          {delta.afterCents === undefined ? null : (
            <div className="contents">
              <dt className={MUTED}>After</dt>
              <dd className="text-right tabular-nums">
                {money(delta.afterCents)}
              </dd>
            </div>
          )}
          {delta.deltaCents === undefined ? null : (
            <div className="contents">
              <dt className={MUTED}>Delta</dt>
              <dd className="text-right tabular-nums">
                {money(delta.deltaCents)}
              </dd>
            </div>
          )}
        </dl>
      )}
    </StatusCard>
  );
}

/** CRP contract terms read straight from the program record. */
function CrpContractCard({ record }: { record: EntityRecordView }) {
  const fields = record.fields ?? {};
  const isCrp =
    /crp/i.test(record.kind) ||
    Object.keys(fields).some((key) => /crp/i.test(key));
  if (!isCrp) return null;
  const rows = Object.entries(fields)
    .filter(([key]) =>
      /crp|contract|payment|practice|acres|expire|term|year/i.test(key),
    )
    .slice(0, 12);
  if (rows.length === 0) return null;
  return (
    <StatusCard title="CRP contract">
      <dl className="space-y-0.5 text-xs">
        {rows.map(([key, value]) => (
          <div key={key} className="flex flex-wrap justify-between gap-2">
            <dt className={MUTED}>
              {titleCase(
                key
                  .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
                  .replaceAll('_', ' '),
              )}
            </dt>
            <dd className="tabular-nums">
              {typeof value === 'number' && /cents/i.test(key)
                ? money(value)
                : String(value)}
            </dd>
          </div>
        ))}
      </dl>
    </StatusCard>
  );
}

/** Financials, timeline, spot-check, audit and NAV sections for one record. */
export function ProgramRecordSections({
  record,
  currentDay,
}: {
  record: EntityRecordView;
  currentDay: number;
}) {
  const fields = record.fields;
  const financials = programFinancials(fields);
  const timeline = programTimeline(record);
  const spot = spotCheckStatus(fields);
  const audit = certificationAudit(record);
  const delta = navDelta(fields);
  return (
    <div className="space-y-2">
      <CrpContractCard record={record} />
      <FinancialsSection financials={financials} />
      <TimelineSection entries={timeline} currentDay={currentDay} />
      <SpotCheckSection spot={spot} />
      <AuditSection audit={audit} />
      <NavDeltaSection delta={delta} />
    </div>
  );
}

export function ProgramsDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();
  const [wizardOpen, setWizardOpen] = useState(false);
  const [timelineFilter, setTimelineFilter] = useState('');

  const programRecords = context.records.filter((record) =>
    PROGRAM_KIND.test(record.kind),
  );
  const applications = programRecords.filter((r) =>
    /application/i.test(r.kind),
  ).length;
  const certifications = programRecords.filter((r) =>
    /certif/i.test(r.kind),
  ).length;
  const leases = programRecords.filter((r) =>
    /lease|easement/i.test(r.kind),
  ).length;
  const openDeadlines = context.deadlines.length;
  const biodiversityProgram = context.desks?.catalogues?.ecosystemPrograms?.find(
    (program) => program.kind === 'biodiversity',
  );
  const biodiversityRecords = (context.desks?.sales?.ecosystem?.records ?? [])
    .filter((record) => record.terms.kind === 'biodiversity');
  const verifiedBiodiversity = biodiversityRecords.filter(
    (record) => record.status === 'verified',
  ).length;
  const biodiversityAcres = biodiversityRecords.reduce(
    (sum, record) => sum + record.terms.acres,
    0,
  );
  const biodiversityAction =
    biodiversityProgram === undefined
      ? undefined
      : actions.find(
          (action) =>
            action.toolName === biodiversityProgram.enablingTool &&
            action.available,
        );
  const fsaCrops = context.desks?.fsa?.crops ?? [];
  const fsaSignupOpen = context.desks?.fsa?.signupWindowOpen === true;
  const rawHints: unknown = context.desks?.sales?.programHints;
  const programHints = (Array.isArray(rawHints) ? rawHints : [])
    .map((entry) => asRecord(entry))
    .flatMap((record) =>
      typeof record['id'] === 'string'
        ? [
            {
              id: record['id'],
              ...(typeof record['enablingTool'] === 'string'
                ? { enablingTool: record['enablingTool'] }
                : {}),
            },
          ]
        : [],
    );

  const needle = query.trim().toLowerCase();
  const shown = programRecords.filter(
    (record) =>
      needle === '' ||
      record.id.toLowerCase().includes(needle) ||
      record.kind.toLowerCase().includes(needle) ||
      (record.label ?? '').toLowerCase().includes(needle),
  );
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of shown) {
    const list = grouped.get(record.kind) ?? [];
    list.push(record);
    grouped.set(record.kind, list);
  }
  const timelineEntries = programRecords
    .flatMap((record) =>
      programTimeline(record).flatMap((entry) =>
        entry.day === undefined
          ? []
          : [
              {
                ...entry,
                recordId: record.id,
                recordLabel: record.label ?? record.id,
              },
            ],
      ),
    )
    .sort((left, right) => (left.day ?? 0) - (right.day ?? 0));
  const filteredTimeline =
    timelineFilter === ''
      ? timelineEntries
      : timelineEntries.filter((entry) => entry.recordId === timelineFilter);

  const fields = Object.entries(selected?.fields ?? {}) as [
    string,
    string | number | boolean,
  ][];
  const liveMetrics: RecordMetric[] =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const relatedDeadlines =
    selected === undefined
      ? []
      : context.deadlines.filter((deadline) => {
          const record = asRecord(deadline);
          const ids = [
            ...(Array.isArray(record['affectedIds'])
              ? record['affectedIds']
              : []),
            record['id'],
            record['kind'],
          ].map((entry) => String(entry ?? '').toLowerCase());
          return (
            ids.includes(selected.id.toLowerCase()) ||
            ids.includes(selected.kind.toLowerCase())
          );
        });

  const quickActions = actions
    .filter((action) =>
      PROGRAM_TOOL.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 14);

  return (
    <div className="space-y-4">
      {wizardOpen ? (
        <ProgramApplicationWizard
          context={context}
          actions={actions}
          onOpenAction={onOpenAction}
          onClose={() => setWizardOpen(false)}
        />
      ) : (
        <div>
          <Button size="sm" onClick={() => setWizardOpen(true)}>
            Guided application
          </Button>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <StatChip label="Applications" value={applications} />
        <StatChip label="Certifications" value={certifications} />
        <StatChip label="Leases / easements" value={leases} />
        <StatChip label="Open deadlines" value={openDeadlines} />
      </div>

      {biodiversityProgram === undefined ? null : (
        <Card>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-2">
              {biodiversityProgram.name}
              <Badge variant="outline">{titleCase(biodiversityProgram.kind)}</Badge>
              <span className={`text-[11px] font-normal ${MUTED}`}>
                {titleCase(biodiversityProgram.practice.replaceAll('_', ' '))}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-xs">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-medium tabular-nums">
                {biodiversityRecords.length} record
                {biodiversityRecords.length === 1 ? '' : 's'}
              </span>
              <span className={MUTED}>
                {biodiversityAcres} acres enrolled · {verifiedBiodiversity}{' '}
                verified
              </span>
            </p>
            {biodiversityRecords.some(
              (record) => record.measurementAdvisory === true,
            ) ? (
              <p className="text-warning">
                Advisory measurement: no fresh imagery backs at least one
                record, so the verification carries added uncertainty.
              </p>
            ) : null}
            <p className={MUTED}>
              {biodiversityProgram.creditRatePerAcreYear}{' '}
              {biodiversityProgram.creditUnit} per acre-year ·{' '}
              {money(biodiversityProgram.creditPriceCents)} per{' '}
              {biodiversityProgram.creditUnit} · registry{' '}
              {money(biodiversityProgram.registryFeeCentsPerAcre)}/acre ·{' '}
              {biodiversityProgram.contractYears}-year contract
            </p>
            <p className={MUTED}>
              Eligible crops:{' '}
              {biodiversityProgram.eligibleCropIds
                .map((cropId) => titleCase(cropId))
                .join(', ')}
            </p>
            {biodiversityAction === undefined ? null : (
              <div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onOpenAction(biodiversityAction.id)}
                >
                  {biodiversityAction.label}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {fsaCrops.length === 0 ? null : (
        <Card>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-2">
              FSA base and acreage evidence
              <Badge variant={fsaSignupOpen ? 'secondary' : 'outline'}>
                {fsaSignupOpen ? 'Signup open' : 'Signup closed'}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {fsaCrops.map((row) => (
              <div key={row.crop} className="space-y-1 rounded border p-2">
                <p className="flex flex-wrap items-baseline gap-2">
                  <span className="font-medium">{titleCase(row.crop)}</span>
                  <Badge variant="outline">
                    {row.election ?? 'No election'}
                  </Badge>
                  <span className={MUTED}>
                    {row.enrolled ? 'Enrolled' : 'Not enrolled'} ·{' '}
                    {row.eligible ? 'eligible' : 'not eligible'}
                  </span>
                  <span className={MUTED}>
                    APH <span className="tabular-nums">{row.aphYield}</span>{' '}
                    bu/ac
                  </span>
                </p>
                <p>
                  Base <span className="tabular-nums">{row.baseAcres}</span> ac
                  → planted{' '}
                  <span className="tabular-nums">{row.plantedAcres}</span> ac
                  <span className={`text-[10px] ${MUTED}`}>
                    {' '}
                    ({row.plantedSource.replaceAll('_', ' ')})
                  </span>
                </p>
                <progress
                  className="h-2 w-full"
                  aria-label={`${row.crop} planted against base acres`}
                  max={Math.max(1, row.baseAcres)}
                  value={Math.min(row.plantedAcres, Math.max(1, row.baseAcres))}
                />
                {row.filedAcres === null ? (
                  <p className="text-destructive">No acreage report filed</p>
                ) : (
                  <>
                    <p>
                      Filed <span className="tabular-nums">{row.filedAcres}</span>{' '}
                      ac against planted{' '}
                      <span className="tabular-nums">{row.plantedAcres}</span>{' '}
                      ac
                    </p>
                    <progress
                      className="h-2 w-full"
                      aria-label={`${row.crop} filed against planted acres`}
                      max={Math.max(1, row.plantedAcres)}
                      value={Math.min(
                        row.filedAcres,
                        Math.max(1, row.plantedAcres),
                      )}
                    />
                  </>
                )}
                <p className={MUTED}>
                  Payment <span className="tabular-nums">{money(row.paymentCents)}</span>
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {programHints.length === 0 ? null : (
        <Card>
          <CardContent className="space-y-1 pt-3">
            <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Applications on file
            </h3>
            <ul className="space-y-0.5 text-xs">
              {programHints.map((hint) => {
                const action =
                  hint.enablingTool === undefined
                    ? undefined
                    : actions.find(
                        (candidate) =>
                          candidate.toolName === hint.enablingTool &&
                          candidate.available,
                      );
                return (
                  <li
                    key={hint.id}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <span title={hint.id}>{plainId(hint.id)}</span>
                    <span className={`text-[10px] ${MUTED}`}>{hint.id}</span>
                    {action !== undefined ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onOpenAction(action.id)}
                      >
                        {action.label}
                      </Button>
                    ) : hint.enablingTool === undefined ? null : (
                      <span className="text-muted-foreground">
                        Next: {hint.enablingTool}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Evidence timeline</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          <select
            aria-label="Timeline program filter"
            className="rounded border bg-background px-2 py-1"
            value={timelineFilter}
            onChange={(event) => setTimelineFilter(event.target.value)}
          >
            <option value="">All programs</option>
            {programRecords.map((record) => (
              <option key={record.id} value={record.id}>
                {record.label ?? record.id}
              </option>
            ))}
          </select>
          {filteredTimeline.length === 0 ? (
            <p className={MUTED}>No dated entries.</p>
          ) : (
            <ul className="space-y-0.5">
              {filteredTimeline.map((entry, index) => (
                <li key={`${entry.recordId}-${entry.label}-${index}`}>
                  <span className="tabular-nums">day {entry.day}</span> ·{' '}
                  {entry.recordLabel} · {entry.label}
                  {entry.consequence === undefined
                    ? ''
                    : ` · ${entry.consequence}`}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Program records</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Input
              aria-label="Search program records"
              placeholder="Search programs, certs, leases…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                {needle === ''
                  ? 'No programme records yet. Apply with a guided application, then file the dated practice records here so the programme stays audit-ready.'
                  : 'No program records match.'}
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto">
                {[...grouped.entries()].map(([kind, entries]) => (
                  <div key={kind}>
                    <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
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
                              className={`flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted ${
                                active ? 'bg-muted' : ''
                              }`}
                            >
                              <span title={record.id}>
                                {record.label ?? plainId(record.id)}
                              </span>
                              <span className={`text-[10px] ${MUTED}`}>
                                {record.id}
                              </span>
                              {Object.entries(record.fields ?? {})
                                .filter(([key]) =>
                                  /status|acres|payment|practice|count|deadline|program/i.test(
                                    key,
                                  ),
                                )
                                .slice(0, 4)
                                .map(([key, value]) => (
                                  <span
                                    key={key}
                                    className="rounded border px-1 text-[10px] text-muted-foreground"
                                  >
                                    {titleCase(key)}: {formatValue(key, value)}
                                  </span>
                                ))}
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
            <CardTitle>Record details</CardTitle>
          </CardHeader>
          <CardContent>
            {selected === undefined ? (
              <p className="text-sm text-muted-foreground">
                Select a program record on the left to see its details.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{selected.kind}</Badge>
                  <span title={selected.id}>
                    {selected.label ?? plainId(selected.id)}
                  </span>
                  <span className={`text-[10px] ${MUTED}`}>{selected.id}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="ml-auto"
                    aria-label={`Copy reference ${selected.id}`}
                    onClick={() => {
                      void navigator.clipboard?.writeText(selected.id);
                    }}
                  >
                    Copy reference
                  </Button>
                </div>
                {selected.detail === undefined ? null : (
                  <p className="text-xs text-muted-foreground">
                    {selected.detail}
                  </p>
                )}
                <FieldList
                  entries={fields.map(([label, value]) => ({ label, value }))}
                />
                {liveMetrics.length === 0 ? null : (
                  <div>
                    <h4 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Live status
                    </h4>
                    <FieldList entries={liveMetrics} />
                  </div>
                )}
                <ProgramRecordSections
                  record={selected}
                  currentDay={context.session.day}
                />
                <div>
                  <h4 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Related deadlines ({relatedDeadlines.length})
                  </h4>
                  {relatedDeadlines.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No linked deadlines.
                    </p>
                  ) : (
                    <ul className="space-y-0.5 text-xs">
                      {relatedDeadlines.map((deadline, index) => {
                        const record = asRecord(deadline);
                        return (
                          <li key={index} className="flex flex-wrap gap-2">
                            <span>
                              {titleCase(String(record['kind'] ?? 'deadline'))}
                            </span>
                            {typeof record['daysUntil'] === 'number' ? (
                              <span className="text-muted-foreground">
                                in {record['daysUntil']}d
                              </span>
                            ) : null}
                            {typeof record['amountCents'] === 'number' ? (
                              <span className="tabular-nums">
                                {formatValue(
                                  'amountCents',
                                  record['amountCents'],
                                )}
                              </span>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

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
                onOpenAction(action.id, prefillFor(action, selected))
              }
            >
              {action.label}
            </Button>
          ))}
          {quickActions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No program actions are available right now.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
