import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { MetricGauge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { postharvestDesk, valueAddedDesk } from '@/game/desk-views';
import { asRecord } from '@/game/format.ts';
import {
  agingLadder,
  capacityPlan,
  compareStrip,
  FLORIST_GRADE_LADDER,
  gradeLadder,
  lineAccepts,
  processingInputs,
} from '@/game/processing-plan';
import { liveMetricsFor } from '@/game/record-context';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';
import { FloristBench } from './florist-bench';
import { ProcessingBatchWizard } from './processing-batch-wizard';

// @lat: [[web-client#Web client#Components#Processing desk]]
const PROCESSING_KIND =
  /lot|batch|line|processing|product|finished|output|shelf|cheese|butter|canning|freez|curing/i;
const PROCESSING_TOOL =
  /process|packag|grad|milk|slaughter|value|batch|line|cheese|butter|canning|freez|curing|postharvest/i;
const DONE = /finished|output|product|cheese|butter|canning|freez|curing/i;
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';
const INACTIVE = /^(no|none|false|clear|released|0)$/i;

type Fact = string | number | boolean;
type FactMap = Readonly<Record<string, Fact>>;
type Entry = { readonly label: string; readonly value: Fact };

const copyId = (id: string) => void navigator.clipboard?.writeText(id);

/** An engine id in player words; keep the raw id in a title for support. */
function plainId(id: string): string {
  return id
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[_.:/-]+/)
    .filter((part) => part.length > 0)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

function formatValue(key: string, value: Fact): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents$/i.test(key)) return money(value);
  if (/pct|percent|moisture/i.test(key)) return `${value}%`;
  if (/temp/i.test(key)) return `${value} °C`;
  if (/shelf|day/i.test(key)) return `${value} days`;
  if (/kg$/i.test(key)) return `${value} kg`;
  return String(value);
}

function factValue(facts: FactMap, keys: readonly string[]) {
  return keys.map((key) => facts[key]).find((value) => value !== undefined);
}

const activeFlag = (value: Fact | undefined): boolean =>
  value === true ||
  (typeof value === 'number' && value > 0) ||
  (typeof value === 'string' && value.length > 0 && !INACTIVE.test(value));

const isHeld = (facts: FactMap) =>
  Object.entries(facts).some(
    ([key, value]) => /hold|withdraw|quarantin/i.test(key) && activeFlag(value),
  );

function factsFor(
  record: EntityRecordView | undefined,
  context: DeskProps['context'],
): FactMap {
  if (record === undefined) return {};
  const facts: Record<string, Fact> = {};
  for (const m of liveMetricsFor(record, context)) facts[m.label] = m.value;
  for (const [k, v] of Object.entries(record.fields ?? {})) facts[k] ??= v;
  return facts;
}

function prefillFor(
  action: DeskProps['actions'][number],
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const key = action.propertyKeys.find((entry) =>
    [`${base}_id`, `${base}Id`, 'lot_id', 'batch_id', 'line_id'].includes(
      entry,
    ),
  );
  return key === undefined ? {} : { [key]: record.id };
}

function FieldList({ entries }: { entries: readonly Entry[] }) {
  if (entries.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {entries.map((entry) => (
        <div key={entry.label} className="contents">
          <dt className={MUTED}>{titleCase(entry.label)}</dt>
          <dd className="text-right tabular-nums">
            {formatValue(entry.label, entry.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ProcessingHints({ facts }: { facts: FactMap }) {
  const rows: readonly (readonly [string, Fact | undefined])[] = [
    ['Grade', factValue(facts, ['grade', 'qualityGrade'])],
    ['Shelf life', factValue(facts, ['shelfLifeDays', 'shelfLife'])],
    ['Moisture', factValue(facts, ['moisturePct', 'moisture'])],
    ['Temperature', factValue(facts, ['temperatureC', 'temperature'])],
    ['Output product', factValue(facts, ['outputProductId', 'outputProduct'])],
    ['Line', factValue(facts, ['lineId', 'line'])],
    ['Batch', factValue(facts, ['batchId', 'batch'])],
  ];
  const hints = rows.flatMap(([label, value]) =>
    value === undefined ? [] : [`${label}: ${formatValue(label, value)}.`],
  );
  const flagHint = (label: string, keys: readonly string[]) => {
    const value = factValue(facts, keys);
    if (value === undefined || !activeFlag(value)) return;
    const text =
      value === true
        ? 'release before sale'
        : formatValue(keys[0] ?? '', value);
    hints.push(`${label}: ${text}.`);
  };
  flagHint('On hold', ['holdReason', 'hold', 'onHold', 'held']);
  flagHint('Withdrawal', ['withdrawalDays', 'withdrawalRemainingDays']);
  if (hints.length === 0) {
    hints.push('No processing details recorded for this record.');
  }
  return (
    <div>
      <h4 className={HEADING}>Processing hints</h4>
      <ul className="space-y-0.5 text-xs">
        {hints.map((hint) => (
          <li key={hint}>{hint}</li>
        ))}
      </ul>
    </div>
  );
}

type ValueAddedView = NonNullable<ReturnType<typeof valueAddedDesk>>;
type LineView = ValueAddedView['lines'][number];
type BatchView = ValueAddedView['batches'][number];

const TONE_TEXT: Readonly<Record<string, string>> = {
  danger: 'text-destructive',
  warning: 'text-warning',
  success: 'text-success',
  muted: MUTED,
  info: '',
};

function AgingClock({ batch, label }: { batch: BatchView; label: string }) {
  const rung = agingLadder({
    kind: batch.kind,
    label,
    daysLeft: batch.daysToExpiry,
    ...(batch.outputQuantity === undefined
      ? {}
      : { kgAtRisk: batch.outputQuantity }),
  });
  const pct =
    batch.daysToExpiry === undefined || batch.shelfLifeDays <= 0
      ? 0
      : Math.max(
          0,
          Math.min(
            100,
            Math.round((batch.daysToExpiry / batch.shelfLifeDays) * 100),
          ),
        );
  return (
    <div className="space-y-0.5">
      <MetricGauge
        label={`${label} shelf`}
        value={pct}
        tone={
          rung.tone === 'danger'
            ? 'danger'
            : rung.tone === 'warning'
              ? 'warning'
              : 'success'
        }
      />
      <p className={`text-[11px] ${TONE_TEXT[rung.tone] ?? ''}`}>
        {rung.sentence}
      </p>
    </div>
  );
}

function SalePanel({
  line,
  batch,
  finished,
  context,
  actions,
  onOpenAction,
}: {
  line: LineView;
  batch: BatchView | undefined;
  finished: ValueAddedView['finishedLots'];
  context: DeskProps['context'];
  actions: DeskProps['actions'];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const lot = finished.find((entry) => entry.lotId === batch?.outputLotId);
  const record = context.records.find(
    (entry) => entry.id === batch?.outputLotId,
  );
  const fields = record?.fields ?? {};
  const gate = Object.entries(fields).find(
    ([key, value]) =>
      /lien|hold|withdraw|quarantin/i.test(key) &&
      value !== false &&
      value !== 0 &&
      value !== '' &&
      value !== 'none' &&
      value !== 'released' &&
      value !== 'clear',
  );
  const releaseAction =
    gate === undefined || !/lien/i.test(gate[0])
      ? undefined
      : actions.find((action) => action.toolName === 'release_lien');
  const saleAction = actions.find(
    (action) =>
      /sell/i.test(action.toolName) &&
      action.propertyKeys.some((key) => /lot/i.test(key)),
  );
  const price = lot?.registerPriceCentsPerKg ?? line.salePriceCentsPerKg;
  return (
    <div className="space-y-0.5 rounded border border-border/60 p-1.5">
      <p className="font-medium">Sale (read-only)</p>
      <p className="text-[11px] text-muted-foreground">
        Long hold is a visible choice: aging a finished lot can raise its value
        but risks spoilage past its shelf life.
      </p>
      <p className="tabular-nums">
        {money(price)}/kg
        {lot === undefined
          ? ' · no finished lot on hand'
          : ` · ${lot.quantity} ${lot.unit} · est. ${money(lot.estimatedRevenueCents ?? 0)}`}
      </p>
      {batch?.sourceGrade === undefined &&
      batch?.sourceValueCents === undefined ? null : (
        <p className={`text-[11px] ${MUTED}`}>
          Was
          {batch?.sourceGrade === undefined
            ? ''
            : ` grade ${batch.sourceGrade}`}
          {batch?.sourceValueCents === undefined
            ? ''
            : ` · ${money(batch.sourceValueCents)}`}
          {lot?.grade === undefined ? '' : ` → now grade ${lot.grade}`}
        </p>
      )}
      {lot?.spoiled !== true ? null : (
        <p className="text-destructive">
          Spoiled past its shelf life - the sale keeps a salvage value of{' '}
          {money(lot.salvageValueCents ?? 0)}.
        </p>
      )}
      {gate === undefined ? (
        <p className={MUTED}>No hold or lien reported on this lot.</p>
      ) : (
        <div className="space-y-1">
          <p className="text-destructive">
            Blocked: {titleCase(gate[0])} = {String(gate[1])}. Release it before
            sale.
          </p>
          {releaseAction === undefined ? null : (
            <Button
              size="sm"
              variant="outline"
              disabled={!releaseAction.available}
              title={releaseAction.reason ?? releaseAction.description}
              onClick={() => {
                const key =
                  releaseAction.propertyKeys.find((entry) =>
                    /lot|collateral/i.test(entry),
                  ) ?? 'lot_id';
                onOpenAction(releaseAction.id, {
                  [key]: lot?.lotId ?? batch?.outputLotId,
                });
              }}
            >
              Release the lien
            </Button>
          )}
        </div>
      )}
      {saleAction === undefined || saleAction.available ? null : (
        <p className="text-destructive">
          Sale unavailable now: {saleAction.reason ?? saleAction.description}
        </p>
      )}
      {lot?.estimatedRevenueCents === undefined ? null : (
        <p className={MUTED}>
          Quote is the engine register, read-only. The settlement ticket is the
          final word.
        </p>
      )}
    </div>
  );
}

function LineCard({
  line,
  view,
  context,
  actions,
  onOpenAction,
}: {
  line: LineView;
  view: ValueAddedView;
  context: DeskProps['context'];
  actions: DeskProps['actions'];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const batches = view.batches.filter((batch) => batch.lineId === line.id);
  const oldest = [...batches]
    .filter((batch) => !batch.spoiled)
    .sort(
      (left, right) =>
        (left.daysToExpiry ?? Number.POSITIVE_INFINITY) -
        (right.daysToExpiry ?? Number.POSITIVE_INFINITY),
    )[0];
  const usedPct =
    line.capacityKgPerDay > 0
      ? Math.min(
          100,
          Math.round((line.usedTodayKg / line.capacityKgPerDay) * 100),
        )
      : 0;
  const rawLots = processingInputs(context.records).filter((lot) =>
    lineAccepts(line, lot.productId),
  );
  const nextAction =
    line.remainingKg <= 0
      ? 'Capacity used today - the next batch runs tomorrow'
      : rawLots.length === 0
        ? `No raw ${line.inputProductId} lot - harvest or buy first`
        : `Run a batch on ${rawLots[0]?.id} - ${line.remainingKg} kg capacity left today`;
  return (
    <div className="space-y-1 rounded border p-2 text-xs">
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="font-medium">{line.label}</span>
        <Badge variant="outline">{line.kind}</Badge>
        <span className="ml-auto tabular-nums">
          {line.usedTodayKg} / {line.capacityKgPerDay} kg today
        </span>
      </div>
      <MetricGauge
        label={`${line.label} used`}
        value={Math.round(usedPct)}
        tone={usedPct >= 90 ? 'warning' : 'default'}
      />
      <p className={usedPct < 100 ? 'text-warning' : MUTED}>
        Line used {usedPct}% today
        {usedPct < 100 ? ' - idle capacity costs you' : ''}.
      </p>
      <p className={MUTED}>
        {batches.length} batch{batches.length === 1 ? '' : 'es'} · oldest{' '}
        {oldest === undefined
          ? 'none on the line'
          : oldest.ageDays === undefined
            ? 'age not graded'
            : `${oldest.ageDays} d`}{' '}
        ·{' '}
        {oldest === undefined || oldest.daysToExpiry === undefined
          ? 'shelf date unknown'
          : `${oldest.daysToExpiry} d to expiry`}
      </p>
      {batches.filter((batch) => batch.spoiled).length === 0 ? null : (
        <p className="text-destructive">
          {batches.filter((batch) => batch.spoiled).length} spoiled batch
          {batches.filter((batch) => batch.spoiled).length === 1 ? '' : 'es'} -
          salvage value is shown before the sale.
        </p>
      )}
      {oldest === undefined ? null : (
        <AgingClock batch={oldest} label={line.label} />
      )}
      <p>
        <span className="font-medium">Next best action:</span> {nextAction}
      </p>
      {oldest === undefined ? null : (
        <div className="rounded border border-border/60 p-1.5">
          <p className="font-medium">Lot inspector</p>
          <p className={MUTED}>
            source {oldest.sourceLotId ?? 'not published'} · made on day{' '}
            {oldest.producedDay}, year {oldest.producedYearIndex} · age{' '}
            {oldest.ageDays === undefined
              ? 'not graded'
              : `${oldest.ageDays} d`}{' '}
            · shelf{' '}
            {oldest.shelfLifeDays <= 0
              ? 'date unknown'
              : `${oldest.shelfLifeDays} d`}
          </p>
          <p className="tabular-nums">
            {oldest.outputQuantity ?? oldest.processedKg ?? '?'}{' '}
            {oldest.outputUnit ?? 'kg'} · grade{' '}
            {oldest.outputGrade === undefined
              ? 'not graded'
              : oldest.outputGrade}{' '}
            · booked {money(oldest.outputValueCents)}
          </p>
        </div>
      )}
      <SalePanel
        line={line}
        batch={oldest}
        finished={view.finishedLots}
        context={context}
        actions={actions}
        onOpenAction={onOpenAction}
      />
    </div>
  );
}

function CapacityPlanner({
  lines,
  context,
}: {
  lines: ValueAddedView['lines'];
  context: DeskProps['context'];
}) {
  if (lines.length === 0) return null;
  const plan = capacityPlan({
    lines,
    lots: processingInputs(context.records),
  });
  return (
    <Card>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-baseline gap-1.5">
          <CardTitle className="mr-auto">Line capacity planner</CardTitle>
          <Badge variant="secondary">Planned {plan.totalPlannedKg} kg</Badge>
          <Badge variant={plan.spareKg > 0 ? 'outline' : 'secondary'}>
            Spare {plan.spareKg} kg
          </Badge>
        </div>
        <ul className="space-y-1 text-xs">
          {plan.assignments.map((entry) => (
            <li key={entry.lineId} className="rounded border p-1.5">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-medium">{entry.label}</span>
                <Badge variant="outline">{entry.kind}</Badge>
                <span className="ml-auto tabular-nums">
                  {entry.plannedKg} / {entry.remainingKg} kg planned
                </span>
              </div>
              {entry.lots.length === 0 ? (
                <p className={MUTED}>
                  {entry.remainingKg === 0
                    ? 'No capacity left today.'
                    : 'No compatible lot - capacity stays idle.'}
                </p>
              ) : (
                <p className="tabular-nums">
                  {entry.lots
                    .map((lot) => `${plainId(lot.lotId)} ${lot.kg} kg`)
                    .join(' · ')}
                </p>
              )}
            </li>
          ))}
        </ul>
        {plan.leftovers.length === 0 ? null : (
          <div className="text-xs">
            <h4 className={HEADING}>Waiting</h4>
            <ul className="space-y-0.5">
              {plan.leftovers.map((lot, index) => (
                <li key={`${lot.lotId}-${index}`}>
                  <span title={lot.lotId}>{plainId(lot.lotId)}</span>{' '}
                  <span className="tabular-nums">{lot.kg} kg</span> -{' '}
                  <span className={MUTED}>{lot.reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-[11px] text-muted-foreground">
          A plan, not a booking: the engine caps each batch at the line's
          remaining capacity.
        </p>
      </CardContent>
    </Card>
  );
}

function PackhouseCard({
  context,
  valueAdded,
  actions,
  onOpenAction,
}: {
  context: DeskProps['context'];
  valueAdded: ValueAddedView | undefined;
  actions: DeskProps['actions'];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const packhouse = postharvestDesk(context);
  if (packhouse === undefined) {
    return (
      <Card>
        <CardContent className="space-y-1">
          <CardTitle>Packhouse</CardTitle>
          <p className={`text-sm ${MUTED}`}>
            No packhouse lines are installed - build a wash/pack, cooler or
            grader line to grade harvest lots.
          </p>
        </CardContent>
      </Card>
    );
  }
  const bottleneck = packhouse.lines.find((line) => line.remainingKg <= 0);
  return (
    <Card>
      <CardContent className="space-y-2">
        <CardTitle>Packhouse</CardTitle>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="secondary">
            Packhouse lines: {packhouse.lineCount} of {packhouse.maxLines}
          </Badge>
          <Badge variant="secondary">
            Processing lines: {valueAdded?.lineCount ?? 0} of{' '}
            {valueAdded?.maxLines ?? 0}
          </Badge>
          <Badge variant="secondary">
            Processed today: {packhouse.processedKgToday} kg
          </Badge>
        </div>
        <p className={`text-xs ${MUTED}`}>
          Harvest -&gt; Wash/Pack -&gt; Cool -&gt; Grade (
          {packhouse.gradedLots.length}) -&gt; Sell
        </p>
        <p className={`text-[11px] ${MUTED}`}>
          Only the graded stage is projected per lot; harvest, cooling and sale
          lots are not published in this slice.
        </p>
        <ul className="space-y-0.5 text-xs">
          {packhouse.lines.map((line) => (
            <li key={line.id} className="flex flex-wrap items-baseline gap-2">
              <span className="font-medium">{titleCase(line.kind)}</span>
              <span
                className="text-[10px] text-muted-foreground"
                title={line.id}
              >
                {plainId(line.id)}
              </span>
              <span className="tabular-nums">
                {line.capacityKgPerDay - line.remainingKg} /{' '}
                {line.capacityKgPerDay} kg today
              </span>
              {line.remainingKg <= 0 ? (
                <Badge variant="destructive">full today</Badge>
              ) : (
                <span className={MUTED}>{line.remainingKg} kg left</span>
              )}
            </li>
          ))}
        </ul>
        {bottleneck === undefined ? null : (
          <p className="text-xs text-warning">
            Bottleneck today: {titleCase(bottleneck.kind)} at 100% - queue,
            build another, or retire a line.
          </p>
        )}
        <p className="text-xs">
          <span className="font-medium">Cooling preserves grade</span> - it does
          not upgrade it.
        </p>
        {packhouse.gradedLots.length === 0 ? (
          <p className={`text-sm ${MUTED}`}>
            No graded lots in the cooler. Run a harvest lot through the
            packhouse to stamp a grade and a dated shelf life.
          </p>
        ) : (
          <ul className="space-y-1">
            {packhouse.gradedLots.map((lot) => {
              const daysLeft = lot.shelfLifeDays - lot.ageDays;
              const expired = lot.spoiled || daysLeft <= 0;
              const rung = agingLadder({
                kind: 'postharvest',
                label: 'graded lot',
                daysLeft: Math.max(0, daysLeft),
                ...(lot.quantity === undefined
                  ? {}
                  : { kgAtRisk: lot.quantity }),
              });
              return (
                <li
                  key={lot.lotId}
                  className={`rounded border p-1.5 text-xs ${
                    expired ? 'border-destructive/50' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span title={lot.lotId}>{plainId(lot.lotId)}</span>
                    <Badge variant="outline">{lot.grade ?? 'ungraded'}</Badge>
                    <span className="tabular-nums">
                      {Math.max(0, daysLeft)} of {lot.shelfLifeDays} days left
                    </span>
                    {lot.quantity === undefined ? null : (
                      <span className="ml-auto tabular-nums">
                        {lot.quantity} {lot.unit ?? ''} ·{' '}
                        {money(lot.valueCents)}
                      </span>
                    )}
                  </div>
                  <p className={`text-[11px] ${MUTED}`}>
                    This is the graded shelf life, not a processing window.
                  </p>
                  {(() => {
                    const ladder = gradeLadder(
                      lot.grade,
                      /^florist_/.test(lot.grade ?? '')
                        ? FLORIST_GRADE_LADDER
                        : undefined,
                      lot.preProcessingGrade,
                    );
                    return (
                      <p className="text-[11px]">
                        {ladder.rungs.map((step, index) => (
                          <span key={step.label}>
                            {index === 0 ? '' : ' - '}
                            <span
                              className={
                                step.state === 'current'
                                  ? 'font-semibold'
                                  : MUTED
                              }
                            >
                              {step.state === 'current'
                                ? `[${step.label}]`
                                : step.label}
                            </span>
                          </span>
                        ))}
                        {ladder.rungs.every(
                          (step) => step.state === 'unmarked',
                        ) ? (
                          <span className={MUTED}> · {ladder.sentence}</span>
                        ) : null}
                      </p>
                    );
                  })()}
                  {expired ? null : (
                    <p className={`text-[11px] ${MUTED}`}>
                      Next valid step:{' '}
                      {actions.find(
                        (entry) => entry.toolName === lot.enablingTool,
                      )?.label ?? titleCase(lot.enablingTool)}
                    </p>
                  )}
                  {expired ||
                  (rung.band !== 'amber' && rung.band !== 'red') ? null : (
                    <p
                      className={`text-[11px] ${
                        rung.tone === 'danger'
                          ? 'text-destructive'
                          : 'text-warning'
                      }`}
                    >
                      {rung.sentence}
                    </p>
                  )}
                  {expired ? (
                    <div className="mt-1 space-y-1">
                      <p className="text-destructive">
                        The {lot.shelfLifeDays}-day postharvest window closed -
                        the lot can no longer be cooled or graded.
                      </p>
                      {(() => {
                        const action = actions.find(
                          (entry) => entry.toolName === lot.enablingTool,
                        );
                        if (action === undefined) {
                          return (
                            <p className={MUTED}>
                              {titleCase(lot.enablingTool)} is not offered in
                              this session.
                            </p>
                          );
                        }
                        const key =
                          action.propertyKeys.find((entry) =>
                            /lot(_id|Id)?$/.test(entry),
                          ) ?? 'lot_id';
                        return (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!action.available}
                            title={action.reason ?? action.description}
                            onClick={() =>
                              onOpenAction(action.id, { [key]: lot.lotId })
                            }
                          >
                            {lot.spoiled ? 'Dispose' : 'Sell for salvage'}
                          </Button>
                        );
                      })()}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
        <p className={`text-[11px] ${MUTED}`}>
          Grade ladders: packhouse cull - C - B - A - premium; florist cull - C
          - B - A. The ladder marks the current grade - the grade before
          processing is not published, so no was/now pair is shown.
        </p>
      </CardContent>
    </Card>
  );
}

export function ProcessingDesk(props: DeskProps) {
  const { context, actions, onOpenAction: open } = props;
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView>();
  const [wizardOpen, setWizardOpen] = useState(false);
  const records = context.records.filter((r) => PROCESSING_KIND.test(r.kind));
  const inventoryValueCents = context.inventory.reduce<number>((total, raw) => {
    const value = asRecord(raw)['valueCents'];
    return total + (typeof value === 'number' ? value : 0);
  }, 0);
  const finishedLots = records.filter((r) => DONE.test(r.kind)).length;
  const heldLots = records.filter((r) => isHeld(factsFor(r, context))).length;
  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of records) {
    const hay = `${record.kind} ${record.id} ${record.label ?? ''}`;
    if (needle !== '' && !hay.toLowerCase().includes(needle)) continue;
    grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }
  const fieldEntries = Object.entries(selected?.fields ?? {}).map(
    ([label, value]) => ({ label, value }),
  );
  const liveMetrics = selected ? liveMetricsFor(selected, context) : [];
  const facts = factsFor(selected, context);
  const quickActions = actions
    .filter((action) =>
      PROCESSING_TOOL.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 14);
  const valueAdded = valueAddedDesk(context);
  const rawLots = processingInputs(context.records);
  const compareLot = [...rawLots]
    .filter((lot) => lot.quantity !== undefined && lot.quantity > 0)
    .sort((left, right) => (right.quantity ?? 0) - (left.quantity ?? 0))[0];
  const compare =
    compareLot === undefined
      ? []
      : compareStrip(
          compareLot.quantity,
          compareLot.productId,
          valueAdded?.lineCatalog ?? [],
        );

  return (
    <div className="space-y-4">
      {wizardOpen ? (
        <ProcessingBatchWizard
          context={context}
          actions={actions}
          onOpenAction={open}
          onClose={() => setWizardOpen(false)}
        />
      ) : (
        <div>
          <Button size="sm" onClick={() => setWizardOpen(true)}>
            Guided batch
          </Button>
        </div>
      )}

      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Processing lines</CardTitle>
          {valueAdded === undefined ? (
            <p className={`text-sm ${MUTED}`}>
              Line cards are awaiting the value-added projection from the
              server. The records below are still readable.
            </p>
          ) : valueAdded.lines.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No processing lines built - build one from the quick actions
              below, then batches can choose it here.
            </p>
          ) : (
            <div className="grid gap-2 md:grid-cols-2">
              {valueAdded.lines.map((line) => (
                <LineCard
                  key={line.id}
                  line={line}
                  view={valueAdded}
                  context={context}
                  actions={actions}
                  onOpenAction={open}
                />
              ))}
            </div>
          )}
          {compare.length <= 1 ? null : (
            <div className="rounded border border-border/60 p-1.5 text-xs">
              <p className="font-medium">
                Which earns more for{' '}
                {compareLot === undefined ? 'this lot' : plainId(compareLot.id)}
                ?
              </p>
              <ul className="space-y-0.5">
                {compare.map((row) => (
                  <li key={row.kind} className="flex flex-wrap gap-2">
                    <span>{row.label}</span>
                    <span className="tabular-nums">
                      {Math.round(row.outputKg * 100) / 100} kg ·{' '}
                      {money(row.priceCentsPerKg)}/kg · {row.shelfLifeDays} d
                    </span>
                    <span className="ml-auto tabular-nums">
                      {money(row.grossCents)} (estimate)
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {valueAdded === undefined ||
          valueAdded.batches.length === 0 ? null : (
            <div className="border-t pt-2">
              <h4 className="text-xs font-medium">
                Batch queue · {valueAdded.batchesInFlight} in flight ·{' '}
                {valueAdded.spoiledBatches} spoiled
              </h4>
              <ul className="space-y-0.5 text-xs">
                {valueAdded.batches.map((batch) => (
                  <li
                    key={batch.id}
                    className="flex flex-wrap items-baseline gap-2"
                  >
                    <span className="font-mono">{plainId(batch.id)}</span>
                    <span>{titleCase(batch.kind)}</span>
                    <span className="tabular-nums">
                      {batch.outputQuantity ?? batch.processedKg ?? '?'}{' '}
                      {batch.outputUnit ?? 'kg'}
                    </span>
                    {batch.trimLossKg === undefined ? null : (
                      <span className={`tabular-nums ${MUTED}`}>
                        {batch.inputKg ?? batch.processedKg ?? '?'} kg in ·{' '}
                        {batch.outputKg ?? batch.outputQuantity ?? '?'} kg out
                        · trim {batch.trimLossKg} kg
                      </span>
                    )}
                    {batch.ageDays === undefined ? null : (
                      <span className={`tabular-nums ${MUTED}`}>
                        age {batch.ageDays} d
                      </span>
                    )}
                    {batch.daysToExpiry === undefined ? null : (
                      <span className={`tabular-nums ${MUTED}`}>
                        {batch.daysToExpiry} d left
                      </span>
                    )}
                    {batch.outputGrade === undefined ? null : (
                      <span className={MUTED}>grade {batch.outputGrade}</span>
                    )}
                    {batch.spoiled ? (
                      <Badge variant="destructive">spoiled</Badge>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {valueAdded === undefined ? null : (
        <CapacityPlanner lines={valueAdded.lines} context={context} />
      )}

      <PackhouseCard
        context={context}
        valueAdded={valueAdded}
        actions={actions}
        onOpenAction={open}
      />

      <FloristBench context={context} actions={actions} onOpenAction={open} />

      <div className="flex flex-wrap gap-1.5">
        <Badge variant="secondary">Processing records: {records.length}</Badge>
        <Badge variant="secondary">Finished lots: {finishedLots}</Badge>
        <Badge variant="secondary">
          Inventory value: {money(inventoryValueCents)}
        </Badge>
        <Badge variant={heldLots > 0 ? 'destructive' : 'secondary'}>
          Held / withdrawal: {heldLots}
        </Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Processing records</CardTitle>
            <Input
              aria-label="Search processing records"
              placeholder="Search lots, batches, lines, products…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className={`py-4 text-center text-sm ${MUTED}`}>
                No processing records match.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto">
                {[...grouped.entries()].map(([kind, entries]) => (
                  <div key={kind}>
                    <h3 className={HEADING}>
                      {titleCase(kind)} ({entries.length})
                    </h3>
                    <ul className="space-y-0.5">
                      {entries.map((record) => (
                        <li key={`${record.kind}:${record.id}`}>
                          <button
                            type="button"
                            aria-pressed={record === selected}
                            onClick={() => setSelected(record)}
                            className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                          >
                            <span title={record.id}>
                              {record.label ?? plainId(record.id)}
                            </span>
                            {record.label === undefined ? null : (
                              <span className={MUTED}>
                                {plainId(record.id)}
                              </span>
                            )}
                            {record.fields?.['spoiled'] === true ? (
                              <Badge variant="destructive">spoiled</Badge>
                            ) : null}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3">
            <CardTitle>Record details</CardTitle>
            {selected === undefined ? (
              <p className={`text-sm ${MUTED}`}>
                Select a record on the left to see its details.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{selected.kind}</Badge>
                  <span title={selected.id}>
                    {selected.label ?? plainId(selected.id)}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="ml-auto"
                    aria-label={`Copy reference ${selected.id}`}
                    onClick={() => copyId(selected.id)}
                  >
                    Copy reference
                  </Button>
                </div>
                <FieldList entries={fieldEntries} />
                {liveMetrics.length === 0 ? null : (
                  <div>
                    <h4 className={HEADING}>Live status</h4>
                    <FieldList entries={liveMetrics} />
                  </div>
                )}
                <ProcessingHints facts={facts} />
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Quick actions</CardTitle>
          <div className="flex flex-wrap gap-1.5">
            {quickActions.map((action) => (
              <Button
                key={action.id}
                variant="outline"
                disabled={!action.available}
                title={action.reason ?? action.description}
                onClick={() => open(action.id, prefillFor(action, selected))}
              >
                {action.label}
              </Button>
            ))}
            {quickActions.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>
                No processing actions are available right now.
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
