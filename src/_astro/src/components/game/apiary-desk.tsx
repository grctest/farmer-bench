import { type ReactNode, useRef, useState } from 'react';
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
  apiaryChannel,
  apiaryHives,
  apiarySummary,
  bloomWindows,
  fieldBloomRows,
  forageDecidingGate,
  forageGateRows,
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
import { fieldEntityLabel } from '@/game/entity-label';
import { GLOSSARY } from '@/game/glossary';
import { asRecord } from '@/game/format.ts';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

// @lat: [[web-client#Web client#Components#Apiary desk]]
type ApiaryTab =
  | 'hives'
  | 'bloom'
  | 'forage'
  | 'water'
  | 'pollination'
  | 'siting';

const TABS: readonly { id: ApiaryTab; label: string }[] = [
  { id: 'hives', label: 'Hives' },
  { id: 'bloom', label: 'Bloom' },
  { id: 'forage', label: 'Forage' },
  { id: 'water', label: 'Water' },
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
    hive.healthPct === undefined ? 'not measured' : `${hive.healthPct}%`,
  );
  add(
    'Population',
    hive.population === undefined ? 'not published' : String(hive.population),
  );
  add('Honey', hive.honeyKg === undefined ? undefined : `${hive.honeyKg} kg`);
  add(
    'Mites',
    hive.miteLevel === undefined
      ? 'not inspected'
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
    'Spring survivors',
    hive.springSurvivors === undefined
      ? undefined
      : String(hive.springSurvivors),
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
      : `${hive.storedGrade}${
          hive.storageLossPct === undefined
            ? ''
            : ` · ${hive.storageLossPct}% loss`
        }${
          hive.storageHumidityPct === undefined
            ? ''
            : hive.storageHumidityPct > 65
              ? ` · ${hive.storageHumidityPct}% RH is above the 65% grade line`
              : ` · ${hive.storageHumidityPct}% RH is inside the 65% grade line`
        }`,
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
  add(
    'Pollination role',
    hive.rentedForPollination === undefined
      ? undefined
      : hive.rentedForPollination
        ? `rented out${
            hive.creditedBlockId === undefined || hive.creditedBlockId === null
              ? ''
              : ` to ${hive.creditedBlockId}`
          }`
        : 'on-farm',
  );
  add('Buyer standing', hive.buyerStanding);
  add(
    'Smoke taint',
    hive.smokeTaintPct === undefined ? undefined : `${hive.smokeTaintPct}%`,
  );
  add(
    'Siting hazard',
    hive.sitingHazardFactor === undefined
      ? 'not published'
      : `×${hive.sitingHazardFactor} (estimate)`,
  );
  add(
    'Drift exposure',
    hive.driftExposureFactor === undefined
      ? 'not published'
      : `×${hive.driftExposureFactor} (estimate)`,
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
  if (hive.mite !== undefined) {
    add(
      'Mite growth',
      hive.mite.accumulatedMiteGrowth === undefined
        ? undefined
        : `+${hive.mite.accumulatedMiteGrowth}`,
    );
    add(
      'Threshold day',
      hive.mite.predictedThresholdDay === null
        ? 'not inside the horizon'
        : `day ${hive.mite.predictedThresholdDay}`,
    );
    add('Mite window', hive.mite.treatmentWindowOpen ? 'open' : 'closed');
    add(
      'Mite withdrawal',
      hive.mite.withdrawalUntilTick === null
        ? undefined
        : `${ticksToDays(hive.mite.withdrawalUntilTick)} days`,
    );
  }
  return rows;
}

/**
 * Plain winter story from published values only: risk band, feed shortfall,
 * last spring's survivors and the bloom calendar. Frost dates and a harvest
 * outlook are not published, so the note says that instead of guessing.
 */
function winterNote(hive: ApiaryHive): string {
  const band =
    hive.winterRisk === undefined
      ? 'Winter risk: Not published for this colony.'
      : `Winter risk ${hive.winterRisk}.`;
  const feed =
    hive.winterFeedDeficitKg === undefined
      ? 'Winter feed need is not published.'
      : hive.winterFeedDeficitKg > 0
        ? `${hive.winterFeedDeficitKg} kg of winter feed is still short.`
        : 'The winter feed reserve covers the published deficit.';
  const survivors =
    hive.springSurvivors === undefined
      ? 'Spring survivors are not published.'
      : `${hive.springSurvivors} colony survivor(s) were recorded last spring.`;
  const harvest =
    hive.bloomCalendar.length === 0
      ? 'No bloom calendar is published, so a harvest outlook cannot be drawn.'
      : `Harvest timing is only the bloom calendar (first window opens day ${Math.min(
          ...hive.bloomCalendar.map((window) => window.startDay),
        )}); frost dates are not published.`;
  const exposure =
    hive.winterRisk === 'high'
      ? ' An early bloom that opens before the cold ends is the exposure: high winter risk means the colony is already short of feed or protection.'
      : '';
  return `${band} ${feed} ${survivors} ${harvest}${exposure}`;
}

/**
 * Contract fields the hive block publishes but `ApiaryHive` does not carry.
 * Read from the same raw apiary rows, keyed by colony id; every field is
 * optional because the projection omits what the engine did not publish.
 */
interface ContractReadout {
  readonly contractId?: string;
  readonly status?: string;
  readonly direction?: string;
  readonly feeCentsPerHive?: number;
  readonly settlementCents?: number;
  readonly requiredHives?: number;
  readonly requiredHivesPerAcre?: number;
  readonly contractEndDay?: number;
  readonly coverageShortfall?: number;
  readonly pollinationDelivered?: boolean;
  readonly feeFactor?: number;
}

function contractReadouts(
  context: DeskProps['context'],
): ReadonlyMap<string, ContractReadout> {
  const source = context.desks?.apiary;
  const rows: unknown[] = Array.isArray(source)
    ? source
    : ['hives', 'colonies', 'apiary'].flatMap((key) => {
        const value = asRecord(source)[key];
        return Array.isArray(value) ? value : [];
      });
  const byColony = new Map<string, ContractReadout>();
  for (const raw of rows) {
    const record = asRecord(raw);
    const colonyId = record['colonyId'] ?? record['id'];
    if (typeof colonyId !== 'string') continue;
    const number = (key: string): number | undefined =>
      typeof record[key] === 'number' && Number.isFinite(record[key])
        ? (record[key] as number)
        : undefined;
    const contractId =
      typeof record['contractId'] === 'string'
        ? record['contractId']
        : undefined;
    if (contractId === undefined && number('feeCentsPerHive') === undefined) {
      continue;
    }
    byColony.set(colonyId, {
      ...(contractId === undefined ? {} : { contractId }),
      ...(typeof record['contractStatus'] === 'string'
        ? { status: record['contractStatus'] }
        : {}),
      ...(typeof record['contractDirection'] === 'string'
        ? { direction: record['contractDirection'] }
        : {}),
      ...(number('feeCentsPerHive') === undefined
        ? {}
        : { feeCentsPerHive: number('feeCentsPerHive') }),
      ...(number('settlementCents') === undefined
        ? {}
        : { settlementCents: number('settlementCents') }),
      ...(number('requiredHives') === undefined
        ? {}
        : { requiredHives: number('requiredHives') }),
      ...(number('requiredHivesPerAcre') === undefined
        ? {}
        : { requiredHivesPerAcre: number('requiredHivesPerAcre') }),
      ...(number('contractEndDay') === undefined
        ? {}
        : { contractEndDay: number('contractEndDay') }),
      ...(number('coverageShortfall') === undefined
        ? {}
        : { coverageShortfall: number('coverageShortfall') }),
      ...(typeof record['pollinationDelivered'] === 'boolean'
        ? { pollinationDelivered: record['pollinationDelivered'] }
        : {}),
      ...(number('feeFactor') === undefined
        ? {}
        : { feeFactor: number('feeFactor') }),
    });
  }
  return byColony;
}

/**
 * Pollination contract settlement for one hive. The engine posts a fee per
 * hive and a settlement, so both are shown in dollars; anything the hive
 * block omits is named Not published instead of reading as zero.
 */
function ContractSettlement({
  contract,
}: {
  contract: ContractReadout | undefined;
}) {
  if (contract === undefined) return null;
  const rows: { label: string; value: string }[] = [
    {
      label: 'Contract',
      value: `${contract.status ?? 'status not published'}${
        contract.direction === undefined
          ? ''
          : ` · ${contract.direction === 'rent-in' ? 'hives hired in' : contract.direction === 'internal' ? 'own-field pollination (no fee)' : 'hives rented out'}`
      }`,
    },
    {
      label: 'Fee per hive',
      value:
        contract.feeCentsPerHive === undefined
          ? 'Not published'
          : money(contract.feeCentsPerHive),
    },
    {
      label: 'Settlement earned',
      value:
        contract.settlementCents === undefined
          ? 'Not published - not settled yet'
          : money(contract.settlementCents),
    },
    {
      label: 'Hives required',
      value:
        contract.requiredHives === undefined
          ? 'Not published'
          : String(contract.requiredHives),
    },
    {
      label: 'Hives per acre',
      value:
        contract.requiredHivesPerAcre === undefined
          ? 'Not published'
          : String(contract.requiredHivesPerAcre),
    },
    {
      label: 'Reservation ends',
      value:
        contract.contractEndDay === undefined
          ? 'Not published'
          : `day ${contract.contractEndDay}`,
    },
    {
      label: 'Coverage shortfall',
      value:
        contract.coverageShortfall === undefined
          ? 'Not published'
          : `${contract.coverageShortfall} hive${contract.coverageShortfall === 1 ? '' : 's'}`,
    },
    {
      label: 'Pollination delivered',
      value:
        contract.pollinationDelivered === undefined
          ? 'Not published'
          : contract.pollinationDelivered
            ? 'yes'
            : 'no',
    },
    {
      label: 'Fulfilled colonies',
      value: 'Not published (the hive block omits it)',
    },
  ];
  return (
    <div className="rounded border border-border/50 p-2">
      <h4 className={HEADING}>Pollination contract</h4>
      <FactGrid rows={rows} />
      {contract.feeFactor === undefined ? null : (
        <p className={`text-[11px] ${MUTED}`}>
          Fee factor ×{contract.feeFactor} applied at settlement.
        </p>
      )}
    </div>
  );
}

function HiveCard({
  hive,
  label,
  selected,
  onSelect,
}: {
  hive: ApiaryHive;
  label: string;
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
        <span className="font-semibold" title={hive.colonyId}>
          {label}
        </span>
        {hive.inBloom ? <Chip tone="success">in bloom</Chip> : null}
        {hive.rentedForPollination === true ? (
          <Chip tone="info">rented out</Chip>
        ) : null}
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
            className="min-h-11"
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
  label,
  actions,
  open,
  contracts,
}: {
  hive: ApiaryHive;
  label: string;
  actions: readonly GameActionView[];
  open: DeskProps['onOpenAction'];
  contracts: ReadonlyMap<string, ContractReadout>;
}) {
  const needs = hiveNeeds(hive);
  return (
    <Card>
      <CardContent className="space-y-2">
        <CardTitle className="text-sm">{label}</CardTitle>
        {hive.hold === undefined || hive.hold.holdUntilTick === null ? null : (
          <div
            role="status"
            className="rounded border border-warning/50 bg-warning/10 p-2 text-xs"
          >
            <p className="font-medium">
              Treatment withdrawal · release day{' '}
              {ticksToDays(hive.hold.holdUntilTick)}
            </p>
            <p className={MUTED}>
              {hive.hold.ticksRemaining === null
                ? 'Countdown not published.'
                : `${ticksToDays(hive.hold.ticksRemaining)} days left.`}{' '}
              {hive.mite?.treatmentStartedAtTick === undefined
                ? 'Source treatment is not published.'
                : `Mite treatment started ${ticksToDays(hive.mite.treatmentStartedAtTick)} day(s) ago.`}
            </p>
          </div>
        )}
        <FactGrid rows={hiveFacts(hive)} />
        {hive.storageHumidityPct === undefined &&
        hive.smokeTaintPct === undefined ? null : (
          <div className="space-y-1">
            {hive.storageHumidityPct === undefined ? null : (
              <MetricGauge
                label="Honey-store humidity"
                value={hive.storageHumidityPct}
                max={100}
                unit="%"
                tone={hive.storageHumidityPct > 65 ? 'warning' : 'success'}
              />
            )}
            {hive.smokeTaintPct === undefined ? null : (
              <MetricGauge
                label="Smoke taint"
                value={hive.smokeTaintPct}
                max={100}
                unit="%"
                tone={hive.smokeTaintPct > 20 ? 'danger' : 'success'}
              />
            )}
          </div>
        )}
        <p className={`text-xs ${MUTED}`}>
          {hive.buyerStanding === undefined
            ? 'Buyer standing not published.'
            : `Buyer standing ${hive.buyerStanding}: check the market board for today's best honey bid.`}
        </p>
        <p className={`text-[11px] ${MUTED}`}>{winterNote(hive)}</p>
        <ContractSettlement contract={contracts.get(hive.colonyId)} />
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
        <p className={`text-[11px] ${MUTED}`}>
          Harvest honey is the step that mints a saleable lot; grading and
          extraction only read what is already stored.
        </p>
      </CardContent>
    </Card>
  );
}

function HivesTab({
  hives,
  labelFor,
  actions,
  open,
  contracts,
}: {
  hives: readonly ApiaryHive[];
  labelFor: (colonyId: string) => string;
  actions: readonly GameActionView[];
  open: DeskProps['onOpenAction'];
  contracts: ReadonlyMap<string, ContractReadout>;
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
            No hives yet. Bees are established at the apiary, not bought at
            the livestock shop.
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
          className="min-h-11"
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
      <div className="max-h-[28rem] overflow-y-auto pr-1">
        <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
          {sorted.map((hive) => (
            <HiveCard
              key={hive.colonyId}
              hive={hive}
              label={labelFor(hive.colonyId)}
              selected={hive.colonyId === selectedId}
              onSelect={() =>
                setSelectedId((current) =>
                  current === hive.colonyId ? undefined : hive.colonyId,
                )
              }
            />
          ))}
        </div>
      </div>
      {selected === undefined ? null : (
        <HiveDetail
          hive={selected}
          label={labelFor(selected.colonyId)}
          actions={actions}
          open={open}
          contracts={contracts}
        />
      )}
    </div>
  );
}

/**
 * Which bloom confidence the player is looking at, in the four words the
 * apiary prompt uses: in bloom, projected bloom, calendar estimate and
 * nectar-season estimate. Only published fields decide it.
 */
function bloomConfidence(hive: ApiaryHive, today: number): string {
  const basis = hive.nectarWindow?.basis;
  const basisText = basis === undefined ? '' : ` · ${basis}`;
  if (hive.inBloom) return `Crop in bloom (engine bloom)${basisText}`;
  if (hive.bloomCalendar.some((window) => window.active)) {
    return `In a bloom window but no nectar for this hive (weather or mown forage)${basisText}`;
  }
  const next = [...hive.bloomCalendar]
    .sort((left, right) => left.startDay - right.startDay)
    .find((window) => window.endDay >= today);
  if (next !== undefined) {
    return `Projected bloom from day ${next.startDay} (calendar estimate)${basisText}`;
  }
  return `Nectar-season estimate not published${basisText}`;
}

function BloomTab({
  hives,
  labelFor,
  context,
}: {
  hives: readonly ApiaryHive[];
  labelFor: (colonyId: string) => string;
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
                {fieldEntityLabel({
                  fieldId: row.fieldId,
                  ...(row.cropId === undefined ? {} : { crop: row.cropId }),
                })}
                : until day {row.cutBlackoutUntilDay}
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
                  <span>
                    {fieldEntityLabel({
                      fieldId: row.fieldId,
                      ...(row.cropId === undefined ? {} : { crop: row.cropId }),
                    })}
                  </span>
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
                <span title={hive.colonyId}>{labelFor(hive.colonyId)}</span>
                <span className={MUTED}>{hive.placement ?? 'not placed'}</span>
                {hive.inBloom ? (
                  <Chip tone="success">in bloom</Chip>
                ) : (
                  <Chip tone="muted">outside window</Chip>
                )}
                <span className={`text-[10px] ${MUTED}`}>
                  {bloomConfidence(hive, today)}
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

/** Caution when settled rain lands on open blooms, with the published rain gate. */
export function forageRainCaution(
  gates: { readonly rain: number; readonly grounded: boolean },
  precipMm: number | undefined,
  inBloom: boolean,
): string | undefined {
  if (!inBloom || gates.rain >= 1) return undefined;
  return `Rain on open blooms: rain gate ×${Math.round(gates.rain * 100)}%${
    gates.grounded ? ' — driving rain grounds foragers' : ''
  }${precipMm === undefined ? '' : ` (settled ${precipMm} mm)`}.`;
}

function ForageTab({
  hives,
  labelFor,
  context,
}: {
  hives: readonly ApiaryHive[];
  labelFor: (colonyId: string) => string;
  context: DeskProps['context'];
}) {  const weather = forageWeather(context);
  const gateHive = hives.find((hive) => hive.forageGates !== undefined);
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
          {gateHive?.forageGates === undefined ? null : (
            <p className={`text-xs ${MUTED}`}>
              Flight gate today:{' '}
              {forageDecidingGate(gateHive.forageGates) ?? 'not published'}.
            </p>
          )}
          {gateHive?.forageGates === undefined
            ? null
            : (() => {
                const caution = forageRainCaution(
                  gateHive.forageGates,
                  weather.precipMm,
                  gateHive.inBloom === true,
                );
                return caution === undefined ? null : (
                  <p className="text-xs text-warning">{caution}</p>
                );
              })()}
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
                  {labelFor(hive.colonyId)}: forage index unavailable.
                </p>
              ) : (
                <MetricGauge
                  key={hive.colonyId}
                  label={`${labelFor(hive.colonyId)} · ${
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
            The index is the engine value over temperature, wind, rain, frost,
            bloom, smoke and drought. Per-gate terms below are those engine
            multipliers, not client-side guesses.
          </p>
          <p className="text-xs">{loopHealthSentence(hives)}</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Forage gate breakdown</CardTitle>
          {gateHive?.forageGates === undefined ? (
            <p className={`text-sm ${MUTED}`}>
              No per-gate terms are published for these hives yet.
            </p>
          ) : (
            hives.map((hive) => {
              const gates = hive.forageGates;
              if (gates === undefined) {
                return (
                  <p key={hive.colonyId} className={`text-xs ${MUTED}`}>
                    {labelFor(hive.colonyId)}: per-gate terms not published.
                  </p>
                );
              }
              return (
                <div key={hive.colonyId} className="space-y-1">
                  <p className="text-xs font-medium">
                    {labelFor(hive.colonyId)}
                  </p>
                  <p className={`text-xs ${MUTED}`}>
                    {gates.grounded
                      ? 'Driving rain grounds foragers: the index is zero.'
                      : `Deciding gate: ${
                          forageDecidingGate(gates) ?? 'not published'
                        }.`}
                  </p>
                  <FactGrid
                    rows={forageGateRows(gates).map((row) => ({
                      label: `${row.limiting ? '▾ ' : ''}${row.label}`,
                      value: `×${row.pct}%`,
                    }))}
                  />
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * One sentence naming the starving side of the apiary loop. It reads the
 * published bloom flag, forage index and water stress, and never invents a
 * pollination score: when no colony publishes overlap it says so.
 */
function loopHealthSentence(hives: readonly ApiaryHive[]): string {
  if (hives.length === 0)
    return 'Loop health: no hives yet, so there is no loop to judge.';
  const inBloom = hives.filter((hive) => hive.inBloom).length;
  const stressed = hives.filter((hive) => hive.waterStressed).length;
  const forageValues = hives.flatMap((hive) => {
    const pct = foragePct(hive);
    return pct === undefined ? [] : [pct];
  });
  const meanPct =
    forageValues.length === 0
      ? undefined
      : Math.round(
          forageValues.reduce((total, value) => total + value, 0) /
            forageValues.length,
        );
  const pollination = hives.some((hive) => hive.bloomOverlapDays !== undefined)
    ? 'Pollination side: colony bloom overlap is published.'
    : 'Pollination side: Not published - no colony reports bloom overlap.';
  const water =
    stressed === 0
      ? 'No hive is water-stressed.'
      : `${stressed} hive${stressed === 1 ? ' is' : 's are'} water-stressed, which also limits foraging.`;
  if (inBloom === 0) {
    return `Loop health: the apiary side is starving - no hive reports open bloom, so there is no nectar for the hives or the crops they would pollinate. ${water} ${pollination}`;
  }
  if (meanPct !== undefined && meanPct < 30) {
    return `Loop health: bloom is open on ${inBloom} of ${hives.length} hives but the forage index averages ${meanPct}% - weather is the starving side, not bloom. ${water} ${pollination}`;
  }
  return `Loop health: ${inBloom} of ${hives.length} hives have open bloom${meanPct === undefined ? '' : ` and the forage index averages ${meanPct}%`}. ${water} ${pollination}`;
}

function PollinationTab({
  hives,
  labelFor,
  context,
  actions,
  open,
  hiveContracts,
}: {
  hives: readonly ApiaryHive[];
  labelFor: (colonyId: string) => string;
  context: DeskProps['context'];
  actions: readonly GameActionView[];
  open: DeskProps['onOpenAction'];
  hiveContracts: ReadonlyMap<string, ContractReadout>;
}) {
  const rows = pollinationRows(hives);
  const channel = apiaryChannel(context);
  const contracts = context.records.filter((record) =>
    /contract|pollinat|apiary/i.test(`${record.kind} ${record.id}`),
  );
  return (
    <div className="space-y-3">
      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Honey price and supply pressure</CardTitle>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
            <div className="contents">
              <dt className={MUTED}>Honey price</dt>
              <dd className="text-right tabular-nums">
                {channel.price.quoteCents === undefined
                  ? channel.price.catalogBaseCents === undefined
                    ? 'Not published'
                    : `${money(channel.price.catalogBaseCents)}/${channel.price.unit ?? 'unit'} catalog base`
                  : `${money(channel.price.quoteCents)}/${channel.price.unit ?? 'unit'}${
                      channel.price.changeCents === undefined
                        ? ''
                        : ` (${channel.price.changeCents >= 0 ? '+' : ''}${money(channel.price.changeCents)})`
                    }`}
              </dd>
            </div>
          </dl>
          <p className={`text-xs ${MUTED}`}>{channel.price.label}</p>
          <p className={`text-xs ${MUTED}`}>{channel.supplyPressure.label}</p>
        </CardContent>
      </Card>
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
                  <span title={row.colonyId}>{labelFor(row.colonyId)}</span>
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
                  {row.contractId === undefined ? null : (
                    <Chip tone="info">
                      {row.contractId}
                      {row.contractStatus === undefined
                        ? ''
                        : ` · ${row.contractStatus}`}
                      {row.contractDirection === undefined ||
                      row.contractDirection === null
                        ? ''
                        : ` · ${row.contractDirection}`}
                      {row.feeCentsPerHive === undefined
                        ? ''
                        : ` · ${money(row.feeCentsPerHive)}/hive`}
                      {row.settlementCents === undefined
                        ? ''
                        : ` · settled ${money(row.settlementCents)}`}
                      {row.requiredHives === undefined
                        ? ''
                        : ` · ${row.requiredHives} hives`}
                      {row.requiredHivesPerAcre === undefined
                        ? ''
                        : ` · ${row.requiredHivesPerAcre}/ac`}
                      {row.contractEndDay === undefined
                        ? ''
                        : ` · ends day ${row.contractEndDay}`}
                      {row.coverageShortfall !== undefined &&
                      row.coverageShortfall > 0
                        ? ` · short ${row.coverageShortfall}`
                        : ''}
                      {row.contractDaysRemaining === undefined
                        ? ''
                        : ` · ${row.contractDaysRemaining}d left`}
                    </Chip>
                  )}
                  {row.contractSettlementNotice === undefined ? null : (
                    <span className={MUTED}>
                      {row.contractSettlementNotice}
                    </span>
                  )}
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
                  <span>{record.label ?? titleCase(record.kind)}</span>
                  <span className={MUTED}>{record.label ?? record.kind}</span>
                </li>
              ))}
            </ul>
          )}
          {(() => {
            // A contract record whose kind does not mention contract,
            // pollination or apiary would vanish from the list above. The
            // hive block carries the same agreement, so name those here too.
            const byContract = new Map<string, ContractReadout>();
            for (const readout of hiveContracts.values()) {
              if (readout.contractId !== undefined) {
                byContract.set(readout.contractId, readout);
              }
            }
            if (byContract.size === 0) return null;
            return (
              <p className={`text-[11px] ${MUTED}`}>
                {byContract.size} hive contract
                {byContract.size === 1 ? '' : 's'} read from the hive block
                (also on the Hives tab):{' '}
                {[...byContract.values()]
                  .map(
                    (readout) =>
                      `${readout.status ?? 'status not published'}${
                        readout.feeCentsPerHive === undefined
                          ? ''
                          : ` · ${money(readout.feeCentsPerHive)} per hive`
                      }${
                        readout.settlementCents === undefined
                          ? ''
                          : ` · settled ${money(readout.settlementCents)}`
                      }`,
                  )
                  .join(' · ')}
                . A missing contract record no longer hides the agreement.
              </p>
            );
          })()}
          <QuickActions actions={actions} open={open} />
        </CardContent>
      </Card>
    </div>
  );
}

function WaterTab({
  hives,
  labelFor,
}: {
  hives: readonly ApiaryHive[];
  labelFor: (colonyId: string) => string;
}) {
  return (
    <div className="space-y-2">
      {hives.length === 0 ? (
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              No hives publish a water reading yet.
            </p>
          </CardContent>
        </Card>
      ) : (
        hives.map((hive) => (
          <Card key={hive.colonyId}>
            <CardContent className="space-y-1">
              <CardTitle className="flex flex-wrap items-center gap-2 text-sm">
                <span title={hive.colonyId}>{labelFor(hive.colonyId)}</span>
                {hive.waterStressed ? (
                  <Chip tone="warning">water stressed</Chip>
                ) : null}
              </CardTitle>
              <FactGrid
                rows={[
                  {
                    label: 'Water reserve',
                    value:
                      hive.waterL === undefined
                        ? 'not published'
                        : `${hive.waterL} L${
                            hive.waterCapacityL === undefined
                              ? ''
                              : ` of ${hive.waterCapacityL} L`
                          }`,
                  },
                  {
                    label: 'Cover days',
                    value:
                      hive.waterCoverDays === undefined
                        ? 'not published'
                        : `${hive.waterCoverDays} d`,
                  },
                  {
                    label: 'Daily draw',
                    value:
                      hive.waterDrawLPerDay === undefined
                        ? 'not published'
                        : `${hive.waterDrawLPerDay} L/day`,
                  },
                  {
                    label: 'Refill cost',
                    value:
                      hive.waterHaulCostCents === undefined
                        ? 'not published'
                        : money(hive.waterHaulCostCents),
                  },
                ]}
              />
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}

function SitingTab({
  hives,
  labelFor,
  actions,
  open,
}: {
  hives: readonly ApiaryHive[];
  labelFor: (colonyId: string) => string;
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
              <CardTitle className="flex flex-wrap items-center gap-2 text-sm">
                <span title={hive.colonyId}>{labelFor(hive.colonyId)}</span>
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
                        : `×${hive.sitingHazardFactor} (estimate)`,
                  },
                  {
                    label: 'Drift exposure',
                    value:
                      hive.driftExposureFactor === undefined
                        ? 'not published'
                        : `×${hive.driftExposureFactor} (estimate)`,
                  },
                  {
                    label: 'Drift wind',
                    value:
                      hive.drift?.windMs === undefined
                        ? 'not published'
                        : `${hive.drift.windMs} m/s${
                            hive.drift.windDirectionDeg === undefined
                              ? ''
                              : ` from ${Math.round(hive.drift.windDirectionDeg)}°`
                          } (estimate)`,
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
                        : `${hive.waterL} L${
                            hive.waterCapacityL === undefined
                              ? ''
                              : ` of ${hive.waterCapacityL} L`
                          }${
                            hive.waterCoverDays === undefined
                              ? ''
                              : ` · ${hive.waterCoverDays} d cover`
                          }${
                            hive.waterHaulCostCents === undefined
                              ? ''
                              : ` · refill ${money(hive.waterHaulCostCents)}`
                          }`,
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

interface HoneyLotRow {
  readonly productId: string;
  readonly name: string;
  readonly unit: string;
  readonly quantity?: number;
  readonly valueCents?: number;
  readonly lots?: number;
}

/** Extracted honey in inventory, grouped by product and unit upstream. */
function honeyLotRows(context: DeskProps['context']): HoneyLotRow[] {
  const names = new Map<string, string>();
  for (const raw of context.products) {
    const product = asRecord(raw);
    const id = product['productId'] ?? product['id'];
    const name = product['name'];
    if (typeof id === 'string' && typeof name === 'string') {
      names.set(id, name);
    }
  }
  return context.inventory.flatMap((raw) => {
    const entry = asRecord(raw);
    const productId = entry['productId'];
    if (typeof productId !== 'string' || !/honey/i.test(productId)) return [];
    const unit = entry['unit'];
    return [
      {
        productId,
        name: names.get(productId) ?? titleCase(productId),
        unit: typeof unit === 'string' ? unit : 'unit',
        ...(typeof entry['quantity'] === 'number'
          ? { quantity: entry['quantity'] }
          : {}),
        ...(typeof entry['valueCents'] === 'number'
          ? { valueCents: entry['valueCents'] }
          : {}),
        ...(typeof entry['lots'] === 'number' ? { lots: entry['lots'] } : {}),
      },
    ];
  });
}

/**
 * Extracted honey is an inventory lot, not a hive reading. The card names the
 * lots, their units and value, and the honey price basis, and says Not
 * published for anything the projection omits.
 */
function HoneyLotCard({ context }: { context: DeskProps['context'] }) {
  const rows = honeyLotRows(context);
  const channel = apiaryChannel(context);
  const honeyGate = context.desks?.sales?.honey;
  const gateParts: string[] = [];
  if (honeyGate?.grade !== undefined)
    gateParts.push(`grade ${honeyGate.grade}`);
  if (honeyGate?.moisturePct !== undefined) {
    gateParts.push(`moisture ${honeyGate.moisturePct}%`);
  }
  if (honeyGate?.priceMultiplier !== undefined) {
    gateParts.push(`price ×${honeyGate.priceMultiplier}`);
  }
  if (honeyGate?.buyerPremiumPct !== undefined) {
    gateParts.push(`buyer premium ${honeyGate.buyerPremiumPct}%`);
  }
  if (honeyGate?.saleBlocked === true) gateParts.push('sale blocked');
  if (honeyGate?.extractionCapacityKg !== undefined)
    gateParts.push(`extraction cap ${honeyGate.extractionCapacityKg} kg`);
  if (honeyGate?.storageCapacityKg !== undefined)
    gateParts.push(`storage cap ${honeyGate.storageCapacityKg} kg`);
  if (honeyGate?.harvestableKg !== undefined)
    gateParts.push(`harvestable ${honeyGate.harvestableKg} kg`);
  if (honeyGate?.buyerChannelCapacityLb !== undefined)
    gateParts.push(`buyer channel cap ${honeyGate.buyerChannelCapacityLb} lb`);
  if (
    honeyGate?.extractionBinding === true ||
    honeyGate?.storageBinding === true
  )
    gateParts.push('capacity binds');
  const price =
    channel.price.quoteCents !== undefined
      ? `${money(channel.price.quoteCents)}/${channel.price.unit ?? 'unit'} exchange quote`
      : channel.price.catalogBaseCents !== undefined
        ? `${money(channel.price.catalogBaseCents)}/${channel.price.unit ?? 'unit'} catalog base (no exchange quote)`
        : 'Not published';
  return (
    <Card>
      <CardContent className="space-y-2">
        <CardTitle>Extracted honey lots</CardTitle>
        {rows.length === 0 ? (
          <p className={`text-sm ${MUTED}`}>
            No extracted honey in inventory yet. Harvest honey from a hive to
            mint a saleable lot; the hive cards above count honey still in the
            hives.
          </p>
        ) : (
          <ul className="space-y-1 text-xs">
            {rows.map((row) => (
              <li
                key={`${row.productId}:${row.unit}`}
                className="flex flex-wrap items-baseline gap-2 border-b pb-0.5 last:border-b-0"
              >
                <span>{row.name}</span>
                <span className="tabular-nums">
                  {row.quantity === undefined
                    ? 'quantity Not published'
                    : `${row.quantity} ${row.unit}`}
                </span>
                {row.lots === undefined ? null : (
                  <span className={MUTED}>
                    {row.lots} lot{row.lots === 1 ? '' : 's'}
                  </span>
                )}
                <span className={`ml-auto tabular-nums ${MUTED}`}>
                  {row.valueCents === undefined
                    ? 'value Not published'
                    : money(row.valueCents)}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className={`text-xs ${MUTED}`}>Honey price: {price}.</p>
        {gateParts.length === 0 ? null : (
          <p className="text-xs text-muted-foreground">
            Honey sale gate: {gateParts.join(' · ')}.
          </p>
        )}
        {honeyGate?.issues === undefined ||
        honeyGate.issues.length === 0 ? null : (
          <p className="text-xs text-warning">
            Grading issues: {honeyGate.issues.join('; ')}.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function ApiaryDesk({
  context,
  actions,
  onOpenAction: open,
}: DeskProps) {
  const [tab, setTab] = useState<ApiaryTab>('hives');
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [query, setQuery] = useState('');
  const hives = apiaryHives(context);
  const contracts = contractReadouts(context);
  // The engine publishes colony ids only; number them for display and keep
  // the id in a title for technical detail.
  const hiveLabels = new Map(
    hives.map((hive, index) => [hive.colonyId, `Hive ${index + 1}`]),
  );
  const labelFor = (colonyId: string): string =>
    hiveLabels.get(colonyId) ?? 'Hive';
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
  const apiaryTerms = [
    'pollination-factor',
    'bloom-window',
    'varroa-treatment-window',
    'drift',
  ]
    .map((id) => GLOSSARY.find((term) => term.id === id))
    .filter((term): term is (typeof GLOSSARY)[number] => term !== undefined);

  return (
    <section aria-label="Apiary desk" className="space-y-3">
      <header className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-lg font-semibold">Apiary desk</h2>
        <Badge variant="secondary">Hives: {summary.hives}</Badge>
        <Badge variant="secondary">In bloom: {summary.inBloom}</Badge>
        <Badge variant="secondary">Honey: {summary.honeyKg} kg</Badge>
        {hives.some((hive) => hive.rentedForPollination !== undefined) ? (
          <Badge variant="outline">
            On-farm:{' '}
            {hives.filter((hive) => hive.rentedForPollination === false).length}{' '}
            · rented out:{' '}
            {hives.filter((hive) => hive.rentedForPollination === true).length}
          </Badge>
        ) : null}
        {summary.forageMeanPct === undefined ? null : (
          <Badge variant="secondary">Forage: {summary.forageMeanPct}%</Badge>
        )}
        {summary.needsAttention === 0 ? null : (
          <Badge variant="destructive">
            Needs attention: {summary.needsAttention}
          </Badge>
        )}
      </header>

      {apiaryTerms.length === 0 ? null : (
        <p className="flex flex-wrap items-baseline gap-1.5 text-[10px] text-muted-foreground">
          <span className="uppercase tracking-wide">Glossary</span>
          {apiaryTerms.map((term) => (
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

      {summary.forageMeanPct === undefined ? null : (
        <p className="text-xs text-muted-foreground">
          {summary.forageMeanPct >= 60
            ? 'Forage loop healthy: blooms feed the hives and pollination is supported.'
            : 'Forage loop stressed: average forage is low, so the hives starve and pollination suffers.'}
        </p>
      )}

      <HoneyLotCard context={context} />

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
        {TABS.map((entry, index) => (
          <button
            key={entry.id}
            ref={(node) => {
              tabRefs.current[index] = node;
            }}
            id={`apiary-tab-${entry.id}`}
            type="button"
            role="tab"
            tabIndex={tab === entry.id ? 0 : -1}
            aria-selected={tab === entry.id}
            aria-controls={`apiary-panel-${entry.id}`}
            onClick={() => setTab(entry.id)}
            onKeyDown={(event) => {
              const current = TABS.findIndex((item) => item.id === tab);
              let next: number | undefined;
              if (event.key === 'ArrowRight') {
                next = (current + 1) % TABS.length;
              } else if (event.key === 'ArrowLeft') {
                next = (current - 1 + TABS.length) % TABS.length;
              } else if (event.key === 'Home') {
                next = 0;
              } else if (event.key === 'End') {
                next = TABS.length - 1;
              }
              if (next === undefined) return;
              const target = TABS[next];
              if (target === undefined) return;
              event.preventDefault();
              setTab(target.id);
              tabRefs.current[next]?.focus();
            }}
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
          <HivesTab
            hives={matchingHives}
            labelFor={labelFor}
            actions={apiaryActions}
            open={open}
            contracts={contracts}
          />
        ) : tab === 'bloom' ? (
          <BloomTab hives={hives} labelFor={labelFor} context={context} />
        ) : tab === 'forage' ? (
          <ForageTab hives={hives} labelFor={labelFor} context={context} />
        ) : tab === 'water' ? (
          <WaterTab hives={hives} labelFor={labelFor} />
        ) : tab === 'pollination' ? (
          <PollinationTab
            hives={hives}
            labelFor={labelFor}
            context={context}
            actions={apiaryActions}
            open={open}
            hiveContracts={contracts}
          />
        ) : (
          <SitingTab
            hives={hives}
            labelFor={labelFor}
            actions={apiaryActions}
            open={open}
          />
        )}
      </div>
    </section>
  );
}
