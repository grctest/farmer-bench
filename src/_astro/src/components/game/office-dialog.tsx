import {
  type ComponentType,
  type FocusEvent,
  useEffect,
  useState,
} from 'react';
import {
  List,
  type RowComponentProps,
  useDynamicRowHeight,
  useListRef,
} from 'react-window';
import type {
  EntityRecordView,
  SessionDetail,
  TurnContext,
} from '@/api/types.ts';
import { MarketBoard } from '@/components/common/game-flows';
import {
  AlertRow,
  DeskKpiHeader,
  type KpiItem,
} from '@/components/common/game-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { summaryOf } from '@/game/format.ts';
import { buildSuggestions } from '@/game/suggestions';
import { toolLabel } from '@/game/tool-labels';
import {
  linkedRecordsFromText,
  type MentionSource,
  recordMentions,
  relatedRecords,
} from '@/game/office-links';
import { liveMetricsFor } from '@/game/record-context';
import type { GameActionView } from '@/game/types';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { money, titleCase } from '@/lib/format';
import { AnimalsDesk } from './animals-desk';
import { ApiaryDesk } from './apiary-desk';
import { CertificationDesk } from './certification-desk';
import { ChainViewPanel } from './chain-view';
import { ContractorDesk } from './contractor-desk';
import { CounterpartyPanel } from './counterparty-panel';
import { CropDesk } from './crop-desk';
import { DairyDesk } from './dairy-desk';
import type { DeskProps } from './desk-types';
import { DisasterDesk } from './disaster-desk';
import { EquipmentDesk } from './equipment-desk';
import { FieldDesk } from './field-desk';
import { FinanceDesk } from './finance-desk';
import { HistoryDesk } from './history-desk';
import { InfoDesk } from './info-desk';
import { IntegrityDesk } from './integrity-desk';
import { LandDesk } from './land-desk';
import { ManureDesk } from './manure-desk';
import { MarketDesk } from './market-desk';
import { NeighboursDesk } from './neighbours-desk';
import { PeopleDesk } from './people-desk';
import { PerennialDesk } from './perennial-desk';
import { PestDesk } from './pest-desk';
import { ProcessingDesk } from './processing-desk';
import { ProgramsDesk } from './programs-desk';
import { RecordPage } from './record-page';
import { SecurityDesk } from './security-desk';
import { SettlementDesk } from './settlement-desk';
import { StorageDesk } from './storage-desk';
import { WaterDesk } from './water-desk';

// @lat: [[web-client#Web client#Components#Farm office dialog]]
interface OfficeTab {
  readonly id: string;
  readonly label: string;
  readonly kind?: RegExp;
  readonly tool?: RegExp;
}

const TABS: readonly OfficeTab[] = [
  { id: 'overview', label: 'Overview' },
  {
    id: 'fields',
    label: 'Fields',
    kind: /field|paddock|zone|stand|perennial|soil|parcel/i,
    tool: /field|crop|plant|harvest|spray|fertil|soil|irrigat|till|pasture|zone|seed/i,
  },
  {
    id: 'crops',
    label: 'Crops',
    kind: /crop|stand|variety|seed|rotation|field|zone|soil|perennial/i,
    tool: /crop|plant|seed|variety|rotation|till|soil|perennial|pasture|harvest/i,
  },
  {
    id: 'land',
    label: 'Land',
    kind: /land|parcel|lease|easement|auction|tenure|rent|acre/i,
    tool: /land|lease|rent|auction|parcel|easement|crop_share|tenant/i,
  },
  {
    id: 'animals',
    label: 'Animals',
    kind: /herd|animal|housing|colony|apiary|hive|ration|health|episode|poultry|bee|livestock/i,
    tool: /livestock|herd|animal|poultry|dairy|bee|apiary|feed|water|treat|breed|colostrum|veterinar|housing|graze/i,
  },
  {
    id: 'apiary',
    label: 'Apiary',
    kind: /apiary|hive|bee|colony|pollinat|honey/i,
    tool: /bee|apiary|hive|pollinat|honey|colony|swarm|queen|varroa|mite/i,
  },
  {
    id: 'dairy',
    label: 'Dairy',
    kind: /dairy|milk|tank|cooler|cow|udder|mastitis/i,
    tool: /dairy|milk|cooler|tank|mastitis/,
  },
  {
    id: 'perennial',
    label: 'Perennials',
    kind: /perennial|orchard|vineyard|block|stand|tree|vine|strawberry/i,
    tool: /perennial|prune|thin|harvest|orchard|vineyard|trellis|bloom/i,
  },
  {
    id: 'equipment',
    label: 'Equipment',
    kind: /machine|implement|attachment|structure|bin|dryer|auction|trailer|equipment/i,
    tool: /machine|equipment|implement|tractor|combine|planter|sprayer|trailer|storage|bin|dryer|repair|service|fuel/i,
  },
  {
    id: 'people',
    label: 'People',
    kind: /worker|assignment|audit|delegation|duty|labour|labor/i,
    tool: /worker|workforce|hire|train|labor|labour|delegat|task|foreman|payroll|duty/i,
  },
  {
    id: 'money',
    label: 'Money',
    kind: /loan|credit|policy|contract|position|option|lease|application|settlement|receipt|finance|program/i,
    tool: /loan|credit|financ|insurance|policy|tax|ledger|cash|borrow|repay|program|grant|lease|rent/i,
  },
  {
    id: 'counterparty',
    label: 'Counterparty',
    kind: /counterparty|buyer|neighbo[u]?r|coop|co-op|lender|supplier|regulator|processor|elevator/i,
    tool: /counterparty|standing|reputation|buyer|neighbo[u]?r|coop|community|lender|supplier/i,
  },
  {
    id: 'market',
    label: 'Market',
    kind: /contract|position|option|ticket|settlement|buyer|listing|market/i,
    tool: /market|sell|buy|price|contract|futures|option|hta|elevator|delivery|auction|settle|ticket/i,
  },
  {
    id: 'processing',
    label: 'Processing',
    kind: /lot|batch|line|processing|product|finished|output|shelf|cheese|butter|canning|freez|curing/i,
    tool: /process|packag|grad|milk|slaughter|value|batch|line|cheese|butter|canning|freez|curing|postharvest/i,
  },
  {
    id: 'water',
    label: 'Water & Energy',
    kind: /water|right|well|pond|ditch|culvert|lane|fence|gate|pump|generator|solar|wind|digester|energy|tile|drainage/i,
    tool: /water|irrigat|drain|fence|pump|generator|solar|wind|energy|winteris|tile|conservation|infra/i,
  },
  {
    id: 'pests',
    label: 'Pests',
    kind: /pest|weed|scout|trap|beneficial|wildlife|disease|pressure|forecast|threshold/i,
    tool: /scout|pest|weed|spray|beneficial|wildlife|trap|disease|release|threshold/i,
  },
  {
    id: 'info',
    label: 'Info',
    kind: /sensor|station|probe|subscription|forecast|trial|advice|consult|information|market_data|weather/i,
    tool: /sensor|subscription|forecast|trial|advice|consult|information|weather|data/i,
  },
  {
    id: 'settlement',
    label: 'Settlement',
    kind: /ticket|settlement|booking|delivery|queue|contract|position|buyer|elevator/i,
    tool: /settle|delivery|haul|elevator|ticket|contract|sale|price|queue/i,
  },
  {
    id: 'contractors',
    label: 'Contractors',
    kind: /contractor|booking|service|quote|capacity/i,
    tool: /contractor|custom|hire|booking|service|quote|capacity/i,
  },
  {
    id: 'storage',
    label: 'Storage',
    kind: /lot|bin|structure|receipt|dryer|inventory|warehouse/i,
    tool: /storage|store|bin|silo|lot|warehouse|dry|grain|haul|logistics/i,
  },
  {
    id: 'manure',
    label: 'Manure',
    kind: /manure|waste|nutrient|lagoon|pit|stockpile|compost|application/i,
    tool: /manure|nutrient|waste|compost|storage|application|environment/i,
  },
  {
    id: 'neighbours',
    label: 'Neighbours',
    kind: /neighbour|competitor|community|reputation|standing|coop|organization/i,
    tool: /neighbour|community|coop|reputation|donat|standing/i,
  },
  {
    id: 'integrity',
    label: 'Integrity',
    kind: /./,
    tool: /verify|audit|evidence|settle|margin|collateral|insurance|storage|digester/i,
  },
  {
    id: 'security',
    label: 'Security',
    kind: /control|alarm|patrol|security|camera|theft|incident/i,
    tool: /security|patrol|alarm|control|camera|lock|lighting/i,
  },
  {
    id: 'certification',
    label: 'Certification',
    kind: /certif|audit|organic|welfare|grass|pollinator|csa|inspection/i,
    tool: /certif|audit|organic|verify|inspect|program/i,
  },
  {
    id: 'programs',
    label: 'Programs',
    kind: /program|application|certif|lease|easement|policy|audit|chain/i,
    tool: /program|certif|compliance|application|audit|verif|lease|easement|conservation/i,
  },
  {
    id: 'chains',
    label: 'Chains',
    kind: /./,
    tool: /chain|carrier|spread|propagat|link/i,
  },
  {
    id: 'disaster',
    label: 'Disaster',
    kind: /disaster|emergency|incident|aid|recovery|indemnity/i,
    tool: /disaster|aid|incident|emergency|recovery|respond|grant/i,
  },
  {
    id: 'planning',
    label: 'Planning',
    kind: /plan|suggestion|deadline|work order|task/i,
    tool: /plan|suggest|deadline|task|order|chore/i,
  },
  {
    id: 'audit',
    label: 'Audit',
    kind: /audit|integrity|invariant|boundary|uniqueness|probe|verification/i,
    tool: /audit|probe|integrity|invariant|verify|boundary|uniqueness/i,
  },
  { id: 'history', label: 'History' },
  { id: 'records', label: 'All records' },
];

function CounterpartyDesk({ context, actions, onOpenAction }: DeskProps) {
  const standings =
    context.desks?.sales?.buyerStanding?.counterparties ?? [];
  return (
    <div className="space-y-3">
      {standings.length === 0 ? null : (
        <section aria-label="Reputation panel" className="rounded border p-2 text-xs">
          <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Reputation
          </h3>
          <ul className="space-y-0.5">
            {standings.map((standing) => (
              <li
                key={standing.counterpartyId}
                className="flex flex-wrap gap-x-2"
              >
                <span className="font-mono">{standing.counterpartyId}</span>
                <span>score {standing.score}</span>
                <span>{standing.band}</span>
                <span className="tabular-nums">
                  ×{Math.round(standing.priceMultiplier * 100) / 100}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <CounterpartyPanel
        records={context.records}
        community={context.desks?.community}
        actions={actions}
        onOpenAction={onOpenAction}
      />
    </div>
  );
}

function ChainDesk({ context }: DeskProps) {
  return (
    <ChainViewPanel
      records={context.records}
      currentYearIndex={context.session.yearIndex}
    />
  );
}

function PlanningDesk({ context }: DeskProps) {
  const suggestions = buildSuggestions(context, 8);
  return (
    <section aria-label="Planning desk" className="space-y-2 text-xs">
      <h3 className="text-sm font-medium">Planning</h3>
      {suggestions.length === 0 ? (
        <p className="text-muted-foreground">
          No planning suggestions right now.
        </p>
      ) : (
        <ol className="space-y-1">
          {suggestions.map((entry) => (
            <li key={entry.id}>
              <span className="font-medium">{entry.title}</span>
              <span className="block text-muted-foreground">{entry.detail}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function AuditDesk({ context }: DeskProps) {
  const verdicts = context.boundaryVerdicts ?? [];
  const uniqueness = context.uniquenessChecks ?? [];
  const probes = context.probeAudit ?? [];
  const empty =
    verdicts.length === 0 && uniqueness.length === 0 && probes.length === 0;
  return (
    <section aria-label="Audit desk" className="space-y-2 text-xs">
      <h3 className="text-sm font-medium">Audit</h3>
      {empty ? (
        <p className="text-muted-foreground">
          No audit verdicts published for this state.
        </p>
      ) : (
        <>
          {verdicts.length === 0 ? null : (
            <div>
              <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Boundary verdicts
              </h4>
              <ul className="space-y-0.5">
                {verdicts.map((verdict) => (
                  <li key={verdict.domain}>
                    {verdict.ok ? 'pass' : 'fail'} · {verdict.domain}
                    {verdict.error === undefined ? '' : ` — ${verdict.error}`}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {uniqueness.length === 0 ? null : (
            <div>
              <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Uniqueness checks
              </h4>
              <ul className="space-y-0.5">
                {uniqueness.map((check) => (
                  <li key={check.collection}>
                    {check.unique ? 'unique' : 'duplicates'} · {check.collection}{' '}
                    ({check.count})
                  </li>
                ))}
              </ul>
            </div>
          )}
          {probes.length === 0 ? null : (
            <div>
              <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Probe audit
              </h4>
              <ul className="space-y-0.5">
                {probes.map((probe, index) => (
                  <li key={`${probe.family}-${index}`}>
                    {probe.ok ? 'pass' : 'fail'} · {probe.family} ·{' '}
                    {probe.detail}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}

const DESKS: Readonly<Record<string, ComponentType<DeskProps>>> = {
  planning: PlanningDesk,
  audit: AuditDesk,
  counterparty: CounterpartyDesk,
  chains: ChainDesk,
  fields: FieldDesk,
  land: LandDesk,
  animals: AnimalsDesk,
  apiary: ApiaryDesk,
  dairy: DairyDesk,
  disaster: DisasterDesk,
  perennial: PerennialDesk,
  equipment: EquipmentDesk,
  people: PeopleDesk,
  money: FinanceDesk,
  crops: CropDesk,
  market: MarketDesk,
  manure: ManureDesk,
  neighbours: NeighboursDesk,
  security: SecurityDesk,
  integrity: IntegrityDesk,
  certification: CertificationDesk,
  settlement: SettlementDesk,
  contractors: ContractorDesk,
  storage: StorageDesk,
  processing: ProcessingDesk,
  water: WaterDesk,
  pests: PestDesk,
  info: InfoDesk,
  programs: ProgramsDesk,
  history: HistoryDesk,
};

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

/** Tabs that carry the business KPI header. */
const KPI_TABS: ReadonlySet<string> = new Set([
  'money',
  'market',
  'land',
  'people',
]);

/**
 * One-line business header for the Finance, Market, Land and People desks.
 * Every value is read from a published engine slice; a figure the engine does
 * not publish is listed as Not published with the reason, never zeroed.
 */
export function deskKpis(tab: string, context: TurnContext): KpiItem[] {
  if (!KPI_TABS.has(tab)) return [];
  const finance = context.finance;
  const items: KpiItem[] = [
    { label: 'Cash', value: money(finance.cashCents), basis: 'settled' },
    { label: 'Debt', value: money(finance.debtCents), basis: 'settled' },
    { label: 'NAV', value: money(finance.navCents), basis: 'settled' },
  ];
  const ledger = context.desks?.ledger;
  if (ledger === undefined) {
    items.push({
      label: 'Solvency',
      value: 'Not published',
      basis: 'not-published',
      detail: 'No ledger slice in this observation.',
    });
  } else if (ledger.bankruptcyReason === null) {
    items.push({ label: 'Solvency', value: 'Solvent', basis: 'settled' });
  } else {
    items.push({
      label: 'Solvency',
      value: titleCase(ledger.bankruptcyReason),
      basis: 'settled',
      detail: 'Engine bankruptcy reason',
    });
  }
  if (tab === 'money') {
    items.push({
      label: 'Operating line',
      value: money(finance.operatingLineCents),
      basis: 'settled',
    });
    items.push({
      label: 'Covenant headroom',
      value: 'Not published',
      basis: 'not-published',
      detail:
        'The lender slice publishes pledged lots and advance, not covenant headroom.',
    });
    const band = context.desks?.sales?.buyerTerms?.standingBand;
    items.push(
      band === undefined || band === null
        ? {
            label: 'Counterparty standing',
            value: 'Not published',
            basis: 'not-published',
            detail: 'No buyer terms reported for the trading counterparty.',
          }
        : {
            label: 'Counterparty standing',
            value: titleCase(band),
            basis: 'settled',
          },
    );
  } else if (tab === 'market') {
    const elevator = context.desks?.sales?.elevator;
    items.push(
      elevator === undefined
        ? {
            label: 'Elevator queue',
            value: 'Not published',
            basis: 'not-published',
            detail: 'No elevator slice in this observation.',
          }
        : {
            label: 'Elevator queue',
            value:
              elevator.queueDays === undefined
                ? 'Not published'
                : `${elevator.queueDays} d`,
            basis:
              elevator.queueDays === undefined ? 'not-published' : 'settled',
          },
    );
    const receipts = context.desks?.sales?.settlementReceipts;
    items.push(
      receipts === undefined
        ? {
            label: 'Receipts posted',
            value: 'Not published',
            basis: 'not-published',
            detail: 'No persisted settlement receipts yet.',
          }
        : {
            label: 'Receipts posted',
            value: money(receipts.totalCents),
            basis: 'settled',
            detail: `${receipts.receipts.length} receipt(s)`,
          },
    );
    const terms = context.desks?.sales?.buyerTerms;
    items.push(
      terms === undefined || terms.standingBand === null
        ? {
            label: 'Buyer standing',
            value: 'Not published',
            basis: 'not-published',
            detail: 'The engine reports no standing band.',
          }
        : {
            label: 'Buyer standing',
            value: titleCase(terms.standingBand),
            basis: 'settled',
            detail: `price ×${terms.priceMultiplier}`,
          },
    );
  } else if (tab === 'land') {
    const pasture = context.desks?.pasture;
    items.push(
      pasture === undefined
        ? {
            label: 'Pasture acres',
            value: 'Not published',
            basis: 'not-published',
            detail: 'No pasture slice in this observation.',
          }
        : {
            label: 'Pasture acres',
            value: String(pasture.pastureAcres),
            basis: 'settled',
            detail: `${pasture.leases.length} grazing lease(s)`,
          },
    );
    const landEnterprise = context.desks?.landEnterprise;
    items.push(
      landEnterprise === undefined
        ? {
            label: 'Easements',
            value: 'Not published',
            basis: 'not-published',
            detail: 'No land-enterprise slice in this observation.',
          }
        : {
            label: 'Easements',
            value: String(landEnterprise.enrollments.length),
            basis: 'settled',
            detail: `${landEnterprise.bands.length} published band(s)`,
          },
    );
  } else {
    items.push({
      label: 'Crew',
      value: String(context.workers.length),
      basis: 'settled',
    });
    const labour = context.desks?.labour;
    items.push(
      labour === undefined
        ? {
            label: 'Labour penalty',
            value: 'Not published',
            basis: 'not-published',
            detail: 'No labour slice in this observation.',
          }
        : {
            label: 'Labour penalty',
            value: money(labour.assessedPenaltyCents),
            basis: 'settled',
            detail: `${labour.penaltyNoticeCount} notice(s)`,
          },
    );
    const payroll = context.deadlines
      .map(asRecord)
      .find((deadline) => /payroll|wage/i.test(String(deadline['kind'] ?? '')));
    const daysUntil = payroll?.['daysUntil'];
    items.push(
      payroll === undefined || typeof daysUntil !== 'number'
        ? {
            label: 'Payroll due',
            value: 'Not published',
            basis: 'not-published',
            detail: 'No payroll deadline is scheduled.',
          }
        : {
            label: 'Payroll due',
            value: daysUntil < 0 ? `${-daysUntil}d late` : `${daysUntil}d`,
            basis: 'settled',
          },
    );
  }
  const filing = context.deadlines
    .map(asRecord)
    .filter((deadline) => typeof deadline['daysUntil'] === 'number')
    .filter((deadline) =>
      /filing|tax|report|program|acreage/i.test(
        String(deadline['kind'] ?? ''),
      ),
    )
    .sort(
      (left, right) => Number(left['daysUntil']) - Number(right['daysUntil']),
    )[0];
  const filingDays = filing?.['daysUntil'];
  items.push(
    filing === undefined || typeof filingDays !== 'number'
      ? {
          label: 'Filing due',
          value: 'Not published',
          basis: 'not-published',
          detail: 'No filing deadline is scheduled.',
        }
      : {
          label: 'Filing due',
          value: filingDays < 0 ? `${-filingDays}d late` : `${filingDays}d`,
          basis: 'settled',
          detail: titleCase(String(filing['kind'] ?? 'filing')),
        },
  );
  return items;
}

function prefillFor(
  action: GameActionView,
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const candidates = [`${base}_id`, `${base}Id`, 'id'];
  const key = action.propertyKeys.find((entry) => candidates.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function RelatedRecords({
  records,
  onSelect,
}: {
  records: readonly EntityRecordView[];
  onSelect: (kind: string, id: string) => void;
}) {
  if (records.length === 0) return null;
  return (
    <div>
      <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        Linked records ({records.length})
      </h3>
      <div className="flex flex-wrap gap-1">
        {records.map((record) => (
          <button
            key={`${record.kind}:${record.id}`}
            type="button"
            onClick={() => onSelect(record.kind, record.id)}
            className="rounded-full border px-2 py-0.5 text-[11px] hover:bg-muted"
          >
            {record.kind}: {record.id}
          </button>
        ))}
      </div>
    </div>
  );
}

function Mentions({ mentions }: { mentions: readonly MentionSource[] }) {
  if (mentions.length === 0) return null;
  return (
    <div>
      <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        Mentions ({mentions.length})
      </h3>
      <ul className="space-y-0.5 text-xs">
        {mentions.map((mention, index) => (
          <li key={`${mention.source}-${index}`}>
            <span className="text-muted-foreground">{mention.source}:</span>{' '}
            {mention.text.slice(0, 200)}
          </li>
        ))}
      </ul>
    </div>
  );
}

type OfficeRecordRow =
  | { readonly type: 'header'; readonly kind: string; readonly count: number }
  | { readonly type: 'record'; readonly record: EntityRecordView };

type OfficeRecordRowProps = {
  rows: readonly OfficeRecordRow[];
  selected: { kind: string; id: string } | undefined;
  onSelect: (record: EntityRecordView) => void;
};

function OfficeRecordListRow({
  index,
  rows,
  selected,
  onSelect,
  style,
  ariaAttributes,
}: RowComponentProps<OfficeRecordRowProps>) {
  const row = rows[index];
  if (row === undefined) return null;
  if (row.type === 'header') {
    return (
      <li {...ariaAttributes} style={style} className="px-2 pt-2 pb-1">
        <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          {titleCase(row.kind)} ({row.count})
        </h3>
      </li>
    );
  }
  const record = row.record;
  const active = selected?.kind === record.kind && selected.id === record.id;
  return (
    <li {...ariaAttributes} style={style} className="px-1">
      <button
        type="button"
        onClick={() => onSelect(record)}
        className={`flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted ${
          active ? 'bg-muted' : ''
        }`}
      >
        <span className="font-mono">{record.id}</span>
        {record.label === undefined ? null : (
          <span className="text-muted-foreground">{record.label}</span>
        )}
      </button>
    </li>
  );
}

function officeRecordKey(index: number, data: OfficeRecordRowProps): string {
  const row = data.rows[index];
  if (row === undefined) return String(index);
  return row.type === 'header'
    ? `header:${row.kind}`
    : `${row.record.kind}:${row.record.id}`;
}

function officeRecordRows(
  grouped: ReadonlyMap<string, readonly EntityRecordView[]>,
): OfficeRecordRow[] {
  const rows: OfficeRecordRow[] = [];
  for (const [kind, entries] of grouped) {
    rows.push({ type: 'header', kind, count: entries.length });
    for (const record of entries) rows.push({ type: 'record', record });
  }
  return rows;
}

export function OfficeDialog({
  open,
  context,
  detail,
  actions,
  onOpenAction,
  onOpenToolIndex,
  onOpenTool,
  onClose,
  focus,
}: {
  open: boolean;
  focus?: { kind?: string; id?: string; tab?: string };
  context: TurnContext | undefined;
  detail: SessionDetail | undefined;
  actions: readonly GameActionView[];
  onOpenAction: (
    id: string,
    prefill?: Record<string, unknown>,
    targetId?: string,
  ) => void;
  onOpenToolIndex: () => void;
  /** Opens an enabling tool named by an alert, when the shell can host it. */
  onOpenTool?: (tool: string, targetId?: string) => void;
  onClose: () => void;
}) {
  const dialogRef = useFocusTrap<HTMLDivElement>(open);
  const [tab, setTab] = useState('overview');
  const [query, setQuery] = useState('');
  const [recordStatusFacet, setRecordStatusFacet] = useState<
    'open' | 'all' | 'closed'
  >('open');
  const [recordSeverityFacet, setRecordSeverityFacet] = useState<string>('all');
  const [selected, setSelected] = useState<
    { kind: string; id: string } | undefined
  >();
  const listRef = useListRef(null);
  const needle = query.trim().toLowerCase();
  const recordRowHeight = useDynamicRowHeight({
    defaultRowHeight: 26,
    key: `${tab}:${needle}`,
  });
  const focusKind = focus?.kind;
  const focusId = focus?.id;
  const focusTab = focus?.tab;
  useEffect(() => {
    if (!open) return;
    if (focusTab !== undefined) setTab(focusTab);
    if (focusKind === undefined || focusId === undefined) return;
    setTab('records');
    setSelected({ kind: focusKind, id: focusId });
  }, [open, focusKind, focusId, focusTab]);
  if (!open || context === undefined) return null;
  const rumourCount = (() => {
    const raw = context.desks?.information?.['rumours'];
    return Array.isArray(raw) ? raw.length : 0;
  })();
  const config = TABS.find((entry) => entry.id === tab) ?? TABS[0];
  const CLOSED_RECORD_STATUSES = new Set([
    'closed',
    'settled',
    'completed',
    'cancelled',
    'canceled',
    'resolved',
    'expired',
    'rejected',
  ]);
  const recordField = (
    record: EntityRecordView,
    key: string,
  ): string | number | boolean | undefined => record.fields?.[key];
  const tabRecords = (context.records ?? []).filter((record) => {
    if (tab !== 'overview' && tab !== 'records' && config?.kind !== undefined) {
      return config.kind.test(record.kind);
    }
    return true;
  });
  const faceted = tabRecords.filter((record) => {
    const status = String(recordField(record, 'status') ?? '').toLowerCase();
    if (
      recordStatusFacet === 'open' &&
      CLOSED_RECORD_STATUSES.has(status)
    ) {
      return false;
    }
    if (
      recordStatusFacet === 'closed' &&
      !CLOSED_RECORD_STATUSES.has(status)
    ) {
      return false;
    }
    if (
      recordSeverityFacet !== 'all' &&
      String(recordField(record, 'severity') ?? '').toLowerCase() !==
        recordSeverityFacet
    ) {
      return false;
    }
    return (
      needle === '' ||
      record.id.toLowerCase().includes(needle) ||
      (record.label ?? '').toLowerCase().includes(needle)
    );
  });
  const deadlineOf = (record: EntityRecordView): number => {
    const value = recordField(record, 'daysUntil');
    return typeof value === 'number' && Number.isFinite(value)
      ? value
      : Number.POSITIVE_INFINITY;
  };
  const sortedRecords = [...faceted].sort(
    (left, right) =>
      deadlineOf(left) - deadlineOf(right) || left.id.localeCompare(right.id),
  );
  const cap = 300;
  const shown = sortedRecords.slice(0, cap);
  const allKindCounts = new Map<string, number>();
  for (const record of sortedRecords) {
    allKindCounts.set(record.kind, (allKindCounts.get(record.kind) ?? 0) + 1);
  }
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of shown) {
    const list = grouped.get(record.kind) ?? [];
    list.push(record);
    grouped.set(record.kind, list);
  }
  const recordRows = officeRecordRows(grouped);
  const selectedRecord =
    selected === undefined
      ? undefined
      : (context.records ?? []).find(
          (record) =>
            record.kind === selected.kind && record.id === selected.id,
        );
  const tabActions = actions
    .filter(
      (action) =>
        tab === 'overview' ||
        tab === 'records' ||
        config?.tool === undefined ||
        config.tool.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    );
  const quickActions = [...tabActions]
    .sort((left, right) => {
      const leftMatch =
        Object.keys(prefillFor(left, selectedRecord)).length > 0 ? 0 : 1;
      const rightMatch =
        Object.keys(prefillFor(right, selectedRecord)).length > 0 ? 0 : 1;
      return (
        leftMatch - rightMatch ||
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label)
      );
    })
    .slice(0, 18);
  const prices = (context.marketPrices ?? []).slice(0, 10);
  const alerts = context.alerts.slice(0, 6);
  const deadlineAuthorities = new Map<string, string[]>();
  for (const raw of context.deadlines) {
    const record = asRecord(raw);
    const kind = typeof record['kind'] === 'string' ? record['kind'] : undefined;
    const tool =
      typeof record['enablingTool'] === 'string'
        ? record['enablingTool']
        : undefined;
    if (kind === undefined || tool === undefined) continue;
    const list = deadlineAuthorities.get(kind) ?? [];
    if (!list.includes(tool)) list.push(tool);
    deadlineAuthorities.set(kind, list);
  }
  const deadlines = context.deadlines.slice(0, 6);
  const openRecord = (kind: string, id: string) => {
    setSelected({ kind, id });
    setTab('records');
  };
  const keepFocusedRowVisible = (event: FocusEvent<HTMLElement>): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const position = target
      .closest('[aria-posinset]')
      ?.getAttribute('aria-posinset');
    if (position === null || position === undefined) return;
    const index = Number(position) - 1;
    if (Number.isInteger(index) && index >= 0) {
      listRef.current?.scrollToRow({ index });
    }
  };
  const kindCounts = [...allKindCounts.entries()]
    .map(([kind, count]) => ({ kind, count }))
    .sort((left, right) => right.count - left.count)
    .slice(0, 12);
  const inventory = new Map<
    string,
    { quantity: number; unit: string; valueCents: number }
  >();
  for (const raw of context.inventory) {
    const record = asRecord(raw);
    const productId = record['productId'];
    if (typeof productId !== 'string') continue;
    inventory.set(productId, {
      quantity: typeof record['quantity'] === 'number' ? record['quantity'] : 0,
      unit: typeof record['unit'] === 'string' ? record['unit'] : 'unit',
      valueCents:
        typeof record['valueCents'] === 'number' ? record['valueCents'] : 0,
    });
  }
  const allPrices = context.marketPrices ?? [];
  const ActiveDesk =
    tab === 'overview' || tab === 'records' ? undefined : DESKS[tab];
  const sellAction = actions.find((action) => /sell/i.test(action.toolName));
  const sellProductKey = sellAction?.propertyKeys.find((key) =>
    /^(product|product_id|item)$/.test(key),
  );
  const onSell =
    sellAction === undefined || sellProductKey === undefined
      ? undefined
      : (productId: string) =>
          onOpenAction(sellAction.id, { [sellProductKey]: productId });
  const related =
    selectedRecord === undefined
      ? []
      : relatedRecords(context.records, selectedRecord);
  const liveMetrics =
    selectedRecord === undefined ? [] : liveMetricsFor(selectedRecord, context);
  const mentions =
    selectedRecord === undefined
      ? []
      : recordMentions(selectedRecord, [
          ...(detail?.inbox ?? []).map((entry) => ({
            source: 'Inbox',
            text: `${entry.tool} ${entry.text}`,
          })),
          ...context.alerts.map((alert) => ({
            source: 'Alert',
            text: summaryOf(alert),
          })),
          ...context.deadlines.map((deadline) => {
            const record = asRecord(deadline);
            return {
              source: 'Deadline',
              text: `${String(record['kind'] ?? '')} ${String(
                record['id'] ?? '',
              )} ${
                Array.isArray(record['affectedIds'])
                  ? record['affectedIds'].join(' ')
                  : ''
              }`,
            };
          }),
        ]);

  return (
    <div className="fixed inset-0 z-50 bg-black/30 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Farm office"
        className="mx-auto mt-6 flex h-[88vh] w-full max-w-6xl flex-col rounded-xl border bg-background p-4 shadow-xl"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Farm office</h2>
            <p className="text-sm text-muted-foreground">
              Day {context.session.day} · {context.session.phase} ·{' '}
              {money(context.finance.cashCents)} cash · {context.records.length}{' '}
              records
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>

        <div className="mt-3 flex flex-wrap gap-1">
          {TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => {
                setTab(entry.id);
                setSelected(undefined);
              }}
              className={`rounded border px-2 py-1 text-xs ${
                tab === entry.id
                  ? 'bg-foreground text-background'
                  : 'hover:bg-muted'
              }`}
            >
              {entry.label}
              {entry.id === 'info' && rumourCount > 0 ? (
                <span
                  aria-label={`${rumourCount} new rumour${rumourCount === 1 ? '' : 's'}`}
                  className="ml-1 rounded-full bg-destructive px-1 text-[10px] text-destructive-foreground"
                >
                  {rumourCount}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        {ActiveDesk === undefined ? (
          <div className="mt-3 grid min-h-0 flex-1 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
            <section className="flex min-h-0 flex-col rounded border">
              {tab === 'overview' ? (
                <div className="space-y-3 overflow-auto p-3 text-sm">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded border p-2">
                      <p className="text-[11px] uppercase text-muted-foreground">
                        Cash
                      </p>
                      <p className="text-lg font-semibold tabular-nums">
                        {money(context.finance.cashCents)}
                      </p>
                    </div>
                    <div className="rounded border p-2">
                      <p className="text-[11px] uppercase text-muted-foreground">
                        Debt
                      </p>
                      <p className="text-lg font-semibold tabular-nums">
                        {money(context.finance.debtCents)}
                      </p>
                    </div>
                    <div className="rounded border p-2">
                      <p className="text-[11px] uppercase text-muted-foreground">
                        Rounds left
                      </p>
                      <p className="text-lg font-semibold tabular-nums">
                        {context.roundBudget.left}
                      </p>
                    </div>
                    <div className="rounded border p-2">
                      <p className="text-[11px] uppercase text-muted-foreground">
                        Inbox
                      </p>
                      <p className="text-lg font-semibold tabular-nums">
                        {detail?.inbox?.length ?? 0}
                      </p>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Records by kind
                    </h3>
                    <ul className="mt-1 grid grid-cols-2 gap-x-3 text-xs">
                      {kindCounts.map((entry) => (
                        <li key={entry.kind} className="flex justify-between">
                          <span>{entry.kind}</span>
                          <span className="tabular-nums text-muted-foreground">
                            {entry.count}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <>
                  <div className="border-b p-2">
                    <Input
                      aria-label="Search records"
                      placeholder="Search records"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                    />
                    <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px]">
                      {(['open', 'all', 'closed'] as const).map((facet) => (
                        <Button
                          key={facet}
                          size="xs"
                          type="button"
                          variant={
                            recordStatusFacet === facet ? 'default' : 'outline'
                          }
                          onClick={() => setRecordStatusFacet(facet)}
                        >
                          {facet}
                        </Button>
                      ))}
                      {['all', 'critical', 'high', 'warning', 'low'].map(
                        (facet) => (
                          <Button
                            key={facet}
                            size="xs"
                            type="button"
                            variant={
                              recordSeverityFacet === facet
                                ? 'default'
                                : 'outline'
                            }
                            onClick={() => setRecordSeverityFacet(facet)}
                          >
                            {facet}
                          </Button>
                        ),
                      )}
                      {sortedRecords.length > cap ? (
                        <span className="ml-auto text-muted-foreground">
                          Showing first {cap} of {sortedRecords.length} records
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="min-h-0 flex-1 p-2">
                    {grouped.size === 0 ? (
                      <p className="p-3 text-sm text-muted-foreground">
                        No records in this section yet.
                      </p>
                    ) : (
                      <List
                        tagName="ul"
                        className="h-full rounded"
                        rowCount={recordRows.length}
                        rowHeight={recordRowHeight}
                        rowComponent={OfficeRecordListRow}
                        rowProps={{
                          rows: recordRows,
                          selected,
                          onSelect: (record) =>
                            setSelected({ kind: record.kind, id: record.id }),
                        }}
                        rowKey={officeRecordKey}
                        defaultHeight={480}
                        overscanCount={6}
                        listRef={listRef}
                        onFocus={keepFocusedRowVisible}
                      />
                    )}
                  </div>
                </>
              )}
            </section>

            <section className="min-h-0 space-y-3 overflow-auto rounded border p-3">
              {tab === 'overview' ? (
                <>
                  <MarketBoard
                    prices={prices}
                    inventory={inventory}
                    {...(onSell === undefined ? {} : { onSell })}
                  />

                  <div>
                    <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Needs attention
                    </h3>
                    {alerts.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No alerts.
                      </p>
                    ) : (
                      <ul className="space-y-0.5 text-xs">
                        {alerts.map((alert, index) => {
                          const record = asRecord(alert);
                          const severity = record['severity'];
                          const enablingTool = record['enablingTool'];
                          const basis = record['basis'];
                          const id = record['id'];
                          const kind = record['kind'];
                          return (
                            <li
                              key={`${String(record['id'] ?? summaryOf(alert))}-${index}`}
                            >
                              <AlertRow
                                {...(typeof id === 'string' ? { id } : {})}
                                {...(typeof kind === 'string' ? { kind } : {})}
                                message={summaryOf(alert)}
                                {...(typeof severity === 'string'
                                  ? { severity }
                                  : {})}
                                {...(typeof enablingTool === 'string'
                                  ? { enablingTool }
                                  : {})}
                                {...(typeof basis === 'string'
                                  ? { basis }
                                  : {})}
                                links={linkedRecordsFromText(
                                  `${summaryOf(alert)} ${JSON.stringify(record)}`,
                                  context.records,
                                )}
                                onOpenRecord={openRecord}
                                {...(onOpenTool === undefined
                                  ? {}
                                  : { onOpenTool })}
                              />
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    {context.alerts.length > alerts.length ? (
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        Showing {alerts.length} of {context.alerts.length}{' '}
                        alerts.
                      </p>
                    ) : null}
                  </div>
                  <div>
                    <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Deadlines
                    </h3>
                    {deadlines.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No deadlines.
                      </p>
                    ) : (
                      <ul className="space-y-0.5 text-xs">
                        {deadlines.map((deadline, index) => {
                          const record = asRecord(deadline);
                          const deadlineKind = String(
                            record['kind'] ?? 'deadline',
                          );
                          const authorities =
                            deadlineAuthorities.get(deadlineKind) ?? [];
                          return (
                            <li key={`${String(record['kind'])}-${index}`}>
                              {titleCase(deadlineKind)}
                              {typeof record['daysUntil'] === 'number'
                                ? ` · in ${record['daysUntil']}d`
                                : ''}
                              {typeof record['amountCents'] === 'number'
                                ? ` · ${money(record['amountCents'])}`
                                : ''}
                              {authorities.length === 1
                                ? ` · ${toolLabel(authorities[0] ?? '')}`
                                : ''}
                              {authorities.length > 1
                                ? ` · authorities disagree: ${authorities.map((tool) => toolLabel(tool)).join(' vs ')}`
                                : ''}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </>
              ) : (
                <>
                  {tab !== 'market' ? null : (
                    <MarketBoard
                      prices={allPrices}
                      inventory={inventory}
                      {...(onSell === undefined ? {} : { onSell })}
                    />
                  )}
                  <RecordPage
                    record={selectedRecord}
                    liveMetrics={liveMetrics}
                  />
                  {selectedRecord === undefined ? null : (
                    <>
                      <RelatedRecords
                        records={related}
                        onSelect={(kind, id) => setSelected({ kind, id })}
                      />
                      <Mentions mentions={mentions} />
                    </>
                  )}
                </>
              )}

              <div className="border-t pt-3">
                <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Actions for this section
                </h3>
                <div className="flex flex-wrap gap-1.5">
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
                          prefillFor(action, selectedRecord),
                        )
                      }
                    >
                      {action.label}
                    </Button>
                  ))}
                  <Button size="sm" variant="ghost" onClick={onOpenToolIndex}>
                    More tools…
                  </Button>
                </div>
              </div>
            </section>
          </div>
        ) : (
          <div className="mt-3 min-h-0 flex-1 overflow-auto">
            {(() => {
              const kpis = deskKpis(tab, context);
              return kpis.length === 0 ? null : (
                <div className="mb-3">
                  <DeskKpiHeader items={kpis} />
                </div>
              );
            })()}
            <ActiveDesk
              context={context}
              detail={detail}
              actions={actions}
              onOpenAction={onOpenAction}
              onOpenDesk={(next) => {
                setTab(next);
                setSelected(undefined);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
