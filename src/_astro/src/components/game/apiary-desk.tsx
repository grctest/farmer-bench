import { type ReactNode, useState } from 'react';
import { isDefined } from 'remeda';
import { match } from 'ts-pattern';
import type { EntityRecordView } from '@/api/types.ts';
import {
  DateWindow,
  MetricGauge,
  StatStrip,
} from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  type ApiaryHive,
  apiaryHives,
  apiarySummary,
  bloomWindows,
  fieldBloomRows,
  foragePct,
  forageWeather,
  hiveNeedRank,
  hiveNeeds,
  hiveTone,
  nextBloomWindow,
  pollinationRows,
  ticksToDays,
  winterRiskTone,
} from '@/game/apiary-plan';
import type { GameActionView } from '@/game/types';
import { titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

// @lat: [[web-client#Web client#Components#Apiary desk]]
type ApiaryTab = 'hives' | 'bloom' | 'forage' | 'pollination' | 'siting';

const TABS: readonly { id: ApiaryTab; label: string }[] = [
  { id: 'hives', label: 'Hives' },
  { id: 'bloom', label: 'Bloom' },
  { id: 'forage', label: 'Forage' },
  { id: 'pollination', label: 'Pollination' },
  { id: 'siting', label: 'Siting' },
];

const APIARY_TOOL =
  /bee|apiary|hive|pollinat|honey|colony|swarm|queen|varroa|mite/i;
const COLONY_RECORD = /colony|apiary|hive|bee/i;
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';

const TONE_CHIP: Record<string, string> = {
  success: 'bg-success/15 text-foreground',
  info: 'bg-chart-3/15 text-foreground',
  warning: 'bg-warning/20 text-foreground',
  danger: 'bg-destructive/15 text-destructive',
  muted: 'bg-muted text-muted-foreground',
};

function Chip({
  tone = 'muted',
  children,
}: {
  tone?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
        TONE_CHIP[tone] ?? TONE_CHIP.muted
      }`}
    >
      {children}
    </span>
  );
}

function FactGrid({
  rows,
}: {
  rows: readonly { label: string; value: string }[];
}) {
  if (rows.length === 0) {
    return <p className={`text-xs ${MUTED}`}>No details published.</p>;
  }
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs sm:grid-cols-3">
      {rows.map((row) => (
        <div key={row.label} className="contents">
          <dt className={MUTED}>{row.label}</dt>
          <dd className="tabular-nums">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function hiveFacts(hive: ApiaryHive): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  const add = (label: string, value: string | undefined): void => {
    if (value !== undefined) rows.push({ label, value });
  };
  add(
    'Health',
    hive.healthPct === undefined ? undefined : `${hive.healthPct}%`,
  );
  add(
    'Population',
    hive.population === undefined ? undefined : String(hive.population),
  );
  add('Honey', hive.honeyKg === undefined ? undefined : `${hive.honeyKg} kg`);
  add(
    'Mites',
    hive.miteLevel === undefined
      ? undefined
      : hive.varroaSeasonFactor === undefined
        ? String(hive.miteLevel)
        : `${hive.miteLevel} · season ×${hive.varroaSeasonFactor}`,
  );
  add('Queen', hive.queenStatus);
  add(
    'Feed lasts',
    hive.feedEtaTicks === undefined
      ? undefined
      : `${ticksToDays(hive.feedEtaTicks)} days`,
  );
  add(
    'Syrup reserve',
    hive.syrupReserveKg === undefined ? undefined : `${hive.syrupReserveKg} kg`,
  );
  add(
    'Winter feed deficit',
    hive.winterFeedDeficitKg === undefined
      ? undefined
      : `${hive.winterFeedDeficitKg} kg`,
  );
  add(
    'Winter risk',
    hive.winterRisk === undefined ? undefined : titleCase(hive.winterRisk),
  );
  add(
    'Water',
    hive.waterL === undefined
      ? undefined
      : `${hive.waterL} L${hive.waterStressed ? ' · stressed' : ''}`,
  );
  add(
    'Stored grade',
    hive.storedGrade === undefined
      ? undefined
      : hive.storageLossPct === undefined
        ? hive.storedGrade
        : `${hive.storedGrade} · ${hive.storageLossPct}% loss`,
  );
  add(
    'Honey store',
    hive.storageTempC === undefined && hive.storageHumidityPct === undefined
      ? undefined
      : [
          hive.storageTempC === undefined
            ? undefined
            : `${hive.storageTempC} °C`,
          hive.storageHumidityPct === undefined
            ? undefined
            : `${hive.storageHumidityPct}% RH`,
        ]
          .filter(isDefined)
          .join(' · '),
  );
  add('Placement', hive.placement);
  add('Buyer standing', hive.buyerStanding);
  add(
    'Smoke taint',
    hive.smokeTaintPct === undefined ? undefined : `${hive.smokeTaintPct}%`,
  );
  add(
    'Siting hazard',
    hive.sitingHazardFactor === undefined
      ? undefined
      : `×${hive.sitingHazardFactor}`,
  );
  add(
    'Drift exposure',
    hive.driftExposureFactor === undefined
      ? undefined
      : `×${hive.driftExposureFactor}`,
  );
  add(
    'Bloom overlap',
    hive.bloomOverlapDays === undefined
      ? undefined
      : `${hive.bloomOverlapDays} days`,
  );
  add('Delivery basis', hive.deliveryBasis);
  add('Settlement risk', hive.settlementRisk);
  add('Taint grade', hive.taintGrade ?? undefined);
  return rows;
}

function HiveCard({
  hive,
  selected,
  onSelect,
}: {
  hive: ApiaryHive;
  selected: boolean;
  onSelect: () => void;
}) {
  const needs = hiveNeeds(hive);
  const tone = hiveTone(hive);
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`rounded-lg border p-2 text-left text-xs hover:bg-muted ${
        selected ? 'border-foreground bg-muted/60' : ''
      }`}
    >
      <div className="flex flex-wrap items-center gap-1">
        <span className="font-mono font-semibold">{hive.colonyId}</span>
        {hive.inBloom ? <Chip tone="success">in bloom</Chip> : null}
        {hive.winterRisk === undefined ? null : (
          <Chip tone={winterRiskTone(hive.winterRisk)}>
            winter {hive.winterRisk}
          </Chip>
        )}
        {hive.splitReady ? <Chip tone="info">split ready</Chip> : null}
        <span className="ml-auto">
          <Chip tone={tone}>
            {match(tone)
              .with('success', () => 'steady')
              .with('danger', () => 'act now')
              .with('warning', () => 'watch')
              .otherwise(() => 'note')}
          </Chip>
        </span>
      </div>
      <div className={`mt-1 flex flex-wrap gap-x-2 gap-y-0.5 ${MUTED}`}>
        {hive.healthPct === undefined ? null : (
          <span>health {hive.healthPct}%</span>
        )}
        {hive.population === undefined ? null : (
          <span>pop {hive.population}</span>
        )}
        {hive.honeyKg === undefined ? null : <span>{hive.honeyKg} kg</span>}
        {hive.forageIndex === undefined ? null : (
          <span>forage {foragePct(hive)}%</span>
        )}
        {hive.queenStatus === undefined ? null : (
          <span>queen {hive.queenStatus}</span>
        )}
      </div>
      {needs.length === 0 ? null : (
        <div className="mt-1 flex flex-wrap gap-1">
          {needs.slice(0, 3).map((need) => (
            <Chip key={need.id} tone={need.tone}>
              {need.label}
            </Chip>
          ))}
          {needs.length > 3 ? (
            <span className={`text-[10px] ${MUTED}`}>+{needs.length - 3}</span>
          ) : null}
        </div>
      )}
    </button>
  );
}

function actionLabel(action: GameActionView): string {
  return action.available ? action.label : `${action.label} (unavailable)`;
}

function QuickActions({
  actions,
  colonyId,
  open,
}: {
  actions: readonly GameActionView[];
  colonyId?: string;
  open: DeskProps['onOpenAction'];
}) {
  if (actions.length === 0) {
    return (
      <p className={`text-xs ${MUTED}`}>No apiary actions are available.</p>
    );
  }
  return (
    <div className="flex flex-wrap gap-1">
      {actions.map((action) => {
        const key = action.propertyKeys.find((entry) =>
          /^(colony|hive|apiary)_?id$/i.test(entry),
        );
        const prefill =
          colonyId === undefined || key === undefined
            ? {}
            : { [key]: colonyId };
        return (
          <Button
            key={action.id}
            size="sm"
            variant="outline"
            disabled={!action.available}
            title={action.reason ?? action.description}
            onClick={() => open(action.id, prefill, colonyId)}
          >
            {actionLabel(action)}
          </Button>
        );
      })}
    </div>
  );
}

function HiveDetail({
  hive,
  actions,
  open,
}: {
  hive: ApiaryHive;
  actions: readonly GameActionView[];
  open: DeskProps['onOpenAction'];
}) {
  const needs = hiveNeeds(hive);
  return (
    <Card>
      <CardContent className="space-y-2">
        <CardTitle className="font-mono text-sm">
          Hive {hive.colonyId}
        </CardTitle>
        <FactGrid rows={hiveFacts(hive)} />
        {needs.length === 0 ? (
          <p className={`text-xs ${MUTED}`}>
            No open needs reported for this colony.
          </p>
        ) : (
          <div>
            <h4 className={HEADING}>Needs</h4>
            <ul className="space-y-0.5 text-xs">
              {needs.map((need) => (
                <li key={need.id} className="flex items-center gap-2">
                  <Chip tone={need.tone}>{need.tone}</Chip>
                  <span>{need.label}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {hive.splitBlockers.length === 0 ? null : (
          <div>
            <h4 className={HEADING}>Split blockers</h4>
            <ul className={`list-disc pl-4 text-xs ${MUTED}`}>
              {hive.splitBlockers.map((blocker) => (
                <li key={blocker}>{blocker}</li>
              ))}
            </ul>
          </div>
        )}
        <QuickActions actions={actions} colonyId={hive.colonyId} open={open} />
      </CardContent>
    </Card>
  );
}

function HivesTab({
  hives,
  actions,
  open,
}: {
  hives: readonly ApiaryHive[];
  actions: readonly GameActionView[];
  open: DeskProps['onOpenAction'];
}) {
  const [sortBy, setSortBy] = useState<'attention' | 'honey'>('attention');
  const [selectedId, setSelectedId] = useState<string>();
  const sorted = [...hives].sort((left, right) =>
    sortBy === 'attention'
      ? hiveNeedRank(right) - hiveNeedRank(left) ||
        (right.honeyKg ?? 0) - (left.honeyKg ?? 0) ||
        left.colonyId.localeCompare(right.colonyId)
      : (right.honeyKg ?? 0) - (left.honeyKg ?? 0) ||
        left.colonyId.localeCompare(right.colonyId),
  );
  const selected = hives.find((hive) => hive.colonyId === selectedId);
  if (hives.length === 0) {
    return (
      <Card>
        <CardContent className="space-y-2">
          <p className="text-sm">
            No hives yet. Place a hive near bloom to start a forage record.
          </p>
          <QuickActions actions={actions} open={open} />
        </CardContent>
      </Card>
    );
  }
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          aria-pressed={sortBy === 'attention'}
          onClick={() =>
            setSortBy((value) =>
              value === 'attention' ? 'honey' : 'attention',
            )
          }
        >
          Sort: {sortBy === 'attention' ? 'needs attention' : 'honey'}
        </Button>
        <span className={`text-xs ${MUTED}`}>
          {hives.length} hives · cards are engine readings, not projections
          {hives.length >= 40 ? ' · showing the first 40 (projection cap)' : ''}
        </span>
      </div>
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {sorted.map((hive) => (
          <HiveCard
            key={hive.colonyId}
            hive={hive}
            selected={hive.colonyId === selectedId}
            onSelect={() =>
              setSelectedId((current) =>
                current === hive.colonyId ? undefined : hive.colonyId,
              )
            }
          />
        ))}
      </div>
      {selected === undefined ? null : (
        <HiveDetail hive={selected} actions={actions} open={open} />
      )}
    </div>
  );
}

function BloomTab({
  hives,
  context,
}: {
  hives: readonly ApiaryHive[];
  context: DeskProps['context'];
}) {
  const today = context.session.day;
  const windows = bloomWindows(hives);
  const fields = fieldBloomRows(context);
  const next = nextBloomWindow(windows, today);
  const blackouts = fields.filter(
    (row) =>
      row.cutBlackoutUntilDay !== null && row.cutBlackoutUntilDay >= today,
  );
  return (
    <div className="space-y-3">
      {blackouts.length === 0 ? null : (
        <div
          role="alert"
          className="rounded-lg border border-warning/50 bg-warning/10 p-3 text-xs"
        >
          <p className="font-medium">
            Mown forage: nectar is blacked out on {blackouts.length} field
            {blackouts.length === 1 ? '' : 's'}.
          </p>
          <ul className="mt-1 space-y-0.5">
            {blackouts.map((row) => (
              <li key={row.fieldId}>
                {row.fieldId}
                {row.cropId === undefined ? '' : ` · ${row.cropId}`}: until day{' '}
                {row.cutBlackoutUntilDay}
                {row.blackoutDaysLeft === undefined
                  ? ''
                  : ` (${row.blackoutDaysLeft} days left)`}
              </li>
            ))}
          </ul>
        </div>
      )}
      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Bloom calendar</CardTitle>
          {windows.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No bloom calendar is published yet.
            </p>
          ) : (
            <>
              <div className="grid gap-2 md:grid-cols-2">
                {windows.map((window, index) => (
                  <DateWindow
                    key={`${window.startDay}-${window.endDay}`}
                    label={`Bloom window ${index + 1}`}
                    startDay={window.startDay}
                    endDay={window.endDay}
                    currentDay={today}
                    closedLabel="past bloom"
                  />
                ))}
              </div>
              <p className={`text-xs ${MUTED}`}>
                Windows are the engine bloom calendar; edges are estimates, not
                measured dates.
              </p>
              {next === undefined ? null : (
                <p className="text-xs">
                  Next window opens day {next.startDay} (
                  {Math.max(0, next.startDay - today)} days).
                </p>
              )}
            </>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Field nectar</CardTitle>
          {fields.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No field nectar window is published.
            </p>
          ) : (
            <ul className="space-y-1 text-xs">
              {fields.map((row) => (
                <li
                  key={row.fieldId}
                  className="flex flex-wrap items-baseline gap-2 border-b pb-0.5 last:border-b-0"
                >
                  <span className="font-mono">{row.fieldId}</span>
                  {row.cropId === undefined ? null : (
                    <span className={MUTED}>{row.cropId}</span>
                  )}
                  <Chip tone={row.bloomActive ? 'success' : 'muted'}>
                    {row.bloomActive ? 'blooming' : 'no bloom'}
                  </Chip>
                  {row.cutBlackoutUntilDay === null ? null : (
                    <Chip tone="warning">
                      cut blackout to day {row.cutBlackoutUntilDay}
                    </Chip>
                  )}
                  {row.basis === undefined ? null : (
                    <span className={`ml-auto ${MUTED}`}>{row.basis}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Hive placement</CardTitle>
          <ul className="space-y-0.5 text-xs">
            {hives.map((hive) => (
              <li key={hive.colonyId} className="flex flex-wrap gap-2">
                <span className="font-mono">{hive.colonyId}</span>
                <span className={MUTED}>{hive.placement ?? 'not placed'}</span>
                {hive.inBloom ? (
                  <Chip tone="success">in bloom</Chip>
                ) : (
                  <Chip tone="muted">outside window</Chip>
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

function ForageTab({
  hives,
  context,
}: {
  hives: readonly ApiaryHive[];
  context: DeskProps['context'];
}) {
  const weather = forageWeather(context);
  const weatherRows = [
    {
      label: 'Max temp',
      value: weather.tMaxC === undefined ? undefined : `${weather.tMaxC} °C`,
    },
    {
      label: 'Min temp',
      value: weather.tMinC === undefined ? undefined : `${weather.tMinC} °C`,
    },
    {
      label: 'Wind',
      value: weather.windMs === undefined ? undefined : `${weather.windMs} m/s`,
    },
    {
      label: 'Rain',
      value:
        weather.precipMm === undefined ? undefined : `${weather.precipMm} mm`,
    },
    {
      label: 'Humidity',
      value:
        weather.relativeHumidityPct === undefined
          ? undefined
          : `${weather.relativeHumidityPct}%`,
    },
    {
      label: 'Smoke index',
      value:
        weather.smokeIndex === undefined
          ? undefined
          : String(weather.smokeIndex),
    },
  ].flatMap((row) =>
    row.value === undefined ? [] : [{ label: row.label, value: row.value }],
  );
  return (
    <div className="space-y-3">
      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Weather inputs today</CardTitle>
          <FactGrid rows={weatherRows} />
          <p className={`text-xs ${MUTED}`}>
            These are the settled day values the engine forage index reads.
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Engine forage index</CardTitle>
          {hives.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>No hives yet.</p>
          ) : (
            hives.map((hive) => {
              const pct = foragePct(hive);
              return pct === undefined ? (
                <p key={hive.colonyId} className={`text-xs ${MUTED}`}>
                  {hive.colonyId}: forage index unavailable.
                </p>
              ) : (
                <MetricGauge
                  key={hive.colonyId}
                  label={`${hive.colonyId} · ${
                    hive.inBloom ? 'blooming' : 'no bloom'
                  }`}
                  value={pct}
                  tone={
                    pct >= 60 ? 'success' : pct >= 30 ? 'warning' : 'danger'
                  }
                />
              );
            })
          )}
          <p className={`text-xs ${MUTED}`}>
            The index is the engine value over temperature, wind, rain, bloom,
            smoke and drought. Per-gate breakdowns are not published.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function PollinationTab({
  hives,
  context,
  actions,
  open,
}: {
  hives: readonly ApiaryHive[];
  context: DeskProps['context'];
  actions: readonly GameActionView[];
  open: DeskProps['onOpenAction'];
}) {
  const rows = pollinationRows(hives);
  const contracts = context.records.filter((record) =>
    /contract|pollinat|apiary/i.test(`${record.kind} ${record.id}`),
  );
  return (
    <div className="space-y-3">
      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Pollination overlap</CardTitle>
          {rows.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No pollination overlap is published. Weather risk stays
              unavailable until the engine publishes a factor.
            </p>
          ) : (
            <ul className="space-y-1 text-xs">
              {rows.map((row) => (
                <li key={row.colonyId} className="flex flex-wrap gap-2">
                  <span className="font-mono">{row.colonyId}</span>
                  {row.bloomOverlapDays === undefined ? null : (
                    <span>overlap {row.bloomOverlapDays} days</span>
                  )}
                  {row.deliveryBasis === undefined ? null : (
                    <span className={MUTED}>{row.deliveryBasis}</span>
                  )}
                  <Chip
                    tone={
                      row.settlementRisk === undefined ? 'muted' : 'warning'
                    }
                  >
                    {row.settlementRisk === undefined
                      ? 'weather risk unavailable'
                      : `settlement risk ${row.settlementRisk}`}
                  </Chip>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Contracts</CardTitle>
          {contracts.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No pollination contract records.
            </p>
          ) : (
            <ul className="space-y-0.5 text-xs">
              {contracts.slice(0, 12).map((record) => (
                <li key={`${record.kind}:${record.id}`} className="flex gap-2">
                  <span className="font-mono">{record.id}</span>
                  <span className={MUTED}>{record.label ?? record.kind}</span>
                </li>
              ))}
            </ul>
          )}
          <QuickActions actions={actions} open={open} />
        </CardContent>
      </Card>
    </div>
  );
}

function SitingTab({
  hives,
  actions,
  open,
}: {
  hives: readonly ApiaryHive[];
  actions: readonly GameActionView[];
  open: DeskProps['onOpenAction'];
}) {
  return (
    <div className="space-y-2">
      {hives.length === 0 ? (
        <Card>
          <CardContent className="space-y-2">
            <p className="text-sm">
              No hives to site yet. Place a hive near water and away from spray
              routes.
            </p>
            <QuickActions actions={actions} open={open} />
          </CardContent>
        </Card>
      ) : (
        hives.map((hive) => (
          <Card key={hive.colonyId}>
            <CardContent className="space-y-1">
              <CardTitle className="flex flex-wrap items-center gap-2 font-mono text-sm">
                {hive.colonyId}
                <Chip tone="muted">{hive.placement ?? 'unplaced'}</Chip>
                {hive.waterStressed ? (
                  <Chip tone="warning">water stressed</Chip>
                ) : null}
              </CardTitle>
              <FactGrid
                rows={[
                  {
                    label: 'Siting hazard',
                    value:
                      hive.sitingHazardFactor === undefined
                        ? 'not published'
                        : `×${hive.sitingHazardFactor}`,
                  },
                  {
                    label: 'Drift exposure',
                    value:
                      hive.driftExposureFactor === undefined
                        ? 'not published'
                        : `×${hive.driftExposureFactor}`,
                  },
                  {
                    label: 'Nearest target',
                    value:
                      hive.drift?.nearestTargetDistanceKm === undefined ||
                      hive.drift?.nearestTargetDistanceKm === null
                        ? 'none in range'
                        : `${hive.drift.nearestTargetDistanceKm} km`,
                  },
                  {
                    label: 'Water',
                    value:
                      hive.waterL === undefined
                        ? 'not published'
                        : `${hive.waterL} L`,
                  },
                ]}
              />
              {hive.drift?.basis === undefined ? (
                <p className={`text-xs ${MUTED}`}>
                  Drift geometry is not published for this hive.
                </p>
              ) : (
                <p className={`text-xs ${MUTED}`}>{hive.drift.basis}</p>
              )}
              <QuickActions
                actions={actions.filter((action) =>
                  /place|move|repos|site/i.test(
                    `${action.toolName} ${action.label}`,
                  ),
                )}
                colonyId={hive.colonyId}
                open={open}
              />
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}

function colonyRecords(context: DeskProps['context']): EntityRecordView[] {
  return context.records.filter((record) =>
    COLONY_RECORD.test(`${record.kind} ${record.id}`),
  );
}

export function ApiaryDesk({
  context,
  actions,
  onOpenAction: open,
}: DeskProps) {
  const [tab, setTab] = useState<ApiaryTab>('hives');
  const [query, setQuery] = useState('');
  const hives = apiaryHives(context);
  const summary = apiarySummary(hives);
  const records = colonyRecords(context);
  const needle = query.trim().toLowerCase();
  const matchingHives =
    needle === ''
      ? hives
      : hives.filter((hive) =>
          `${hive.colonyId} ${hive.placement ?? ''} ${hive.queenStatus ?? ''}`
            .toLowerCase()
            .includes(needle),
        );
  const apiaryActions = actions
    .filter((action) =>
      APIARY_TOOL.test(
        `${action.toolName} ${action.description} ${action.label}`,
      ),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 10);

  return (
    <section aria-label="Apiary desk" className="space-y-3">
      <header className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-lg font-semibold">Apiary desk</h2>
        <Badge variant="secondary">Hives: {summary.hives}</Badge>
        <Badge variant="secondary">In bloom: {summary.inBloom}</Badge>
        <Badge variant="secondary">Honey: {summary.honeyKg} kg</Badge>
        {summary.forageMeanPct === undefined ? null : (
          <Badge variant="secondary">Forage: {summary.forageMeanPct}%</Badge>
        )}
        {summary.needsAttention === 0 ? null : (
          <Badge variant="destructive">
            Needs attention: {summary.needsAttention}
          </Badge>
        )}
      </header>

      <StatStrip
        items={[
          { label: 'Hives', value: summary.hives },
          { label: 'In bloom', value: summary.inBloom },
          { label: 'Honey (kg)', value: summary.honeyKg },
          { label: 'Withdrawals', value: summary.withdrawals },
          { label: 'Water stressed', value: summary.waterStressed },
          { label: 'Winter high risk', value: summary.winterHighRisk },
        ]}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label="Search hives"
          placeholder="Search hives…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="max-w-xs"
        />
        <span className={`text-xs ${MUTED}`}>
          {records.length} colony records
        </span>
        <QuickActions actions={apiaryActions.slice(0, 3)} open={open} />
      </div>

      <div
        role="tablist"
        aria-label="Apiary sections"
        className="flex flex-wrap gap-1"
      >
        {TABS.map((entry) => (
          <button
            key={entry.id}
            id={`apiary-tab-${entry.id}`}
            type="button"
            role="tab"
            aria-selected={tab === entry.id}
            aria-controls={`apiary-panel-${entry.id}`}
            onClick={() => setTab(entry.id)}
            className={`rounded border px-2 py-1 text-xs ${
              tab === entry.id
                ? 'bg-foreground text-background'
                : 'hover:bg-muted'
            }`}
          >
            {entry.label}
          </button>
        ))}
      </div>

      <div
        id={`apiary-panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`apiary-tab-${tab}`}
        className="space-y-2"
      >
        {tab === 'hives' ? (
          <HivesTab hives={matchingHives} actions={apiaryActions} open={open} />
        ) : tab === 'bloom' ? (
          <BloomTab hives={hives} context={context} />
        ) : tab === 'forage' ? (
          <ForageTab hives={hives} context={context} />
        ) : tab === 'pollination' ? (
          <PollinationTab
            hives={hives}
            context={context}
            actions={apiaryActions}
            open={open}
          />
        ) : (
          <SitingTab hives={hives} actions={apiaryActions} open={open} />
        )}
      </div>
    </section>
  );
}
