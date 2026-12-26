import { useState } from 'react';
import { isString } from 'remeda';
import type { EntityRecordView } from '@/api/types.ts';
import { StatStrip } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format.ts';
import {
  auctionRows,
  easementRows,
  leaseFiles,
  parcelRows,
} from '@/game/land-plan';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';
import { LeaseRenewalWizard } from './lease-renewal-wizard';

// @lat: [[web-client#Web client#Components#Land desk]]
const LAND_KIND = /land|parcel|lease|easement|auction|tenure|rent|acre/i;
const LAND_TOOL = /land|lease|rent|auction|parcel|easement|crop_share|tenant/i;
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';

type Scalar = string | number | boolean;
type LabelledValue = { readonly label: string; readonly value: Scalar };

const num = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined;

const str = (value: unknown): string | undefined =>
  typeof value === 'string' && value.length > 0 ? value : undefined;

function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents$/i.test(key)) return money(value);
  const rounded = Math.round(value * 100) / 100;
  return /pct$/i.test(key) ? `${rounded}%` : String(rounded);
}

function prefillFor(
  action: DeskProps['actions'][number],
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const candidates = [`${base}_id`, `${base}Id`, 'lease_id', 'parcel_id'];
  const key = action.propertyKeys.find((entry) => candidates.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function FieldList({ entries }: { entries: readonly LabelledValue[] }) {
  if (entries.length === 0) return null;
  return (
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
  );
}

const NOT_REPORTED = <span className={MUTED}>not reported</span>;

function Obligations({ id, items }: { id: string; items: readonly string[] }) {
  if (items.length === 0) {
    return (
      <span className={`text-[11px] ${MUTED}`}>No obligations reported.</span>
    );
  }
  return (
    <ul aria-label={`Obligations for ${id}`} className="flex flex-wrap gap-1">
      {items.map((item) => (
        <li key={item}>
          <Badge variant="secondary" className="h-auto py-0.5 font-normal">
            {item}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

const HINT_GROUPS: readonly (readonly [string, RegExp])[] = [
  ['Acres', /acre|hectare/i],
  ['Tenure', /tenure|owned|leasehold|title/i],
  ['Rent', /rent|payment|cashrent/i],
  ['Term', /term|start|end|expir|renew|notice/i],
  ['Soil', /soil|class|productivity|pindex|csr/i],
  ['Drainage', /drain|tile|waterlog|outlet/i],
  ['Easement', /easement|conserv|enterprise|hunting/i],
  ['Auction', /auction|bid|lot|reserve|apprais/i],
];

function hintEntries(
  record: EntityRecordView,
  live: readonly RecordMetric[],
): LabelledValue[] {
  const entries = new Map<string, Scalar>(Object.entries(record.fields ?? {}));
  for (const metric of live) entries.set(metric.label, metric.value);
  return HINT_GROUPS.flatMap(([label, pattern]) => {
    const match = [...entries.entries()].find(([key]) => pattern.test(key));
    return match === undefined
      ? []
      : [{ label: `${label} · ${titleCase(match[0])}`, value: match[1] }];
  });
}

function deadlineIds(deadline: Record<string, unknown>): string[] {
  const affected = Array.isArray(deadline['affectedIds'])
    ? deadline['affectedIds']
    : [];
  return [
    ...affected,
    ...['id', 'kind', 'parcelId', 'leaseId', 'fieldId'].map(
      (key) => deadline[key],
    ),
  ]
    .filter(isString)
    .map((entry) => entry.toLowerCase());
}

function deadlineLine(d: Record<string, unknown>): string {
  const days = num(d['daysUntil']);
  const amount = num(d['amountCents']);
  return [
    titleCase(str(d['kind']) ?? 'deadline'),
    days !== undefined && `in ${days}d`,
    amount !== undefined && money(amount),
  ]
    .filter(Boolean)
    .join(' · ');
}

export function LandDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();
  const [renewalOpen, setRenewalOpen] = useState(false);
  const fieldRows = context.fields.map(asRecord);
  const parcelRecords = context.records.filter((r) => /parcel/i.test(r.kind));
  const parcels =
    parcelRecords.length > 0
      ? parcelRecords.length
      : new Set(fieldRows.flatMap((row) => str(row['parcelId']) ?? [])).size;
  const acreSum = (rows: readonly Record<string, unknown>[]): number =>
    rows.reduce((sum, row) => sum + (num(row['acres']) ?? 0), 0);
  const recordAcres = parcelRecords.reduce(
    (sum, record) => sum + (num(record.fields?.['acres']) ?? 0),
    0,
  );
  const totalAcres = recordAcres > 0 ? recordAcres : acreSum(fieldRows);
  const tenureRows = [
    ...parcelRecords.map((r) => asRecord(r.fields)),
    ...fieldRows,
  ];
  const tenureCount = (pattern: RegExp): number =>
    tenureRows.filter((row) => pattern.test(str(row['tenure']) ?? '')).length;
  const leased = tenureCount(/lease|rent/i);
  const owned = tenureCount(/own/i);
  const deadlines = context.deadlines.map(asRecord);
  const landDeadlines = deadlines.filter((d) =>
    LAND_KIND.test(deadlineIds(d).join(' ')),
  );
  const needle = query.trim().toLowerCase();
  const matched = context.records.filter(
    (r) =>
      LAND_KIND.test(r.kind) &&
      `${r.kind} ${r.id} ${r.label ?? ''}`.toLowerCase().includes(needle),
  );
  const grouped = Map.groupBy(matched, (record) => record.kind);
  const parcelTable = parcelRows(context.records);
  const leases = leaseFiles(context.records);
  const easements = easementRows(context.records);
  const auctions = auctionRows(context.records);
  const selectRecord = (id: string, kind?: RegExp): void => {
    const matches = context.records.filter((entry) => entry.id === id);
    const record =
      matches.find((entry) =>
        kind === undefined ? true : kind.test(entry.kind),
      ) ?? matches[0];
    if (record !== undefined) setSelected(record);
  };
  const selectedLease =
    selected !== undefined &&
    /lease|agreement|tenancy|rental/i.test(selected.kind)
      ? leases.find((file) => file.id === selected.id)
      : undefined;
  const isActive = (record: EntityRecordView): boolean =>
    selected?.kind === record.kind && selected.id === record.id;
  const liveMetrics: readonly RecordMetric[] =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const recordFields = Object.entries(selected?.fields ?? {}).map(
    ([label, value]) => ({ label, value }),
  );
  const hints =
    selected === undefined ? [] : hintEntries(selected, liveMetrics);
  const relatedDeadlines = deadlines
    .filter((d) => {
      const ids = deadlineIds(d);
      if (LAND_KIND.test(ids.join(' '))) return true;
      if (selected === undefined) return false;
      return (
        ids.includes(selected.id.toLowerCase()) ||
        ids.includes(selected.kind.toLowerCase())
      );
    })
    .sort(
      (l, r) =>
        (num(l['daysUntil']) ?? Infinity) - (num(r['daysUntil']) ?? Infinity),
    );
  const quickActions = actions
    .filter((a) => LAND_TOOL.test(`${a.toolName} ${a.description}`))
    .sort(
      (l, r) =>
        Number(r.available) - Number(l.available) ||
        l.label.localeCompare(r.label),
    )
    .slice(0, 14);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-lg font-semibold">Land desk</h2>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={renewalOpen ? 'default' : 'outline'}
            aria-pressed={renewalOpen}
            onClick={() => setRenewalOpen((open) => !open)}
          >
            Guided renewal
          </Button>
          <StatStrip
            items={[
              { label: 'Parcels', value: parcels },
              { label: 'Acres', value: Math.round(totalAcres * 10) / 10 },
              ...(leased + owned === 0
                ? []
                : [{ label: 'Leased / owned', value: `${leased} / ${owned}` }]),
              { label: 'Lease obligations', value: landDeadlines.length },
            ]}
          />
        </div>
      </div>

      {renewalOpen ? (
        <LeaseRenewalWizard
          context={context}
          actions={actions}
          onOpenAction={onOpenAction}
          onClose={() => setRenewalOpen(false)}
        />
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <h3 className="font-medium">Parcel board</h3>
            <Input
              aria-label="Search land records"
              placeholder="Search parcels, leases, easements…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className={`py-4 text-center text-sm ${MUTED}`}>
                No land records match.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto">
                {[...grouped.entries()].map(([kind, entries]) => (
                  <section key={kind} aria-label={titleCase(kind)}>
                    <h3 className={HEADING}>
                      {titleCase(kind)} ({entries.length})
                    </h3>
                    <ul className="space-y-0.5">
                      {entries.map((record) => (
                        <li key={`${record.kind}:${record.id}`}>
                          <button
                            type="button"
                            aria-pressed={isActive(record)}
                            onClick={() => setSelected(record)}
                            className={`flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted ${
                              isActive(record) ? 'bg-muted' : ''
                            }`}
                          >
                            <span className="font-mono">{record.id}</span>
                            {record.label === undefined ? null : (
                              <span className={MUTED}>{record.label}</span>
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2">
            <h3 className="font-medium">Record details</h3>
            {selected === undefined ? (
              <p className={`text-sm ${MUTED}`}>
                Select a parcel, lease, or easement on the left to see its
                details and land hints.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{selected.kind}</Badge>
                  <span className="font-mono text-sm">{selected.id}</span>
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
                <FieldList entries={recordFields} />
                <div>
                  <h4 className={HEADING}>Live status</h4>
                  {liveMetrics.length === 0 ? (
                    <p className={`text-xs ${MUTED}`}>
                      No live values reported for this record.
                    </p>
                  ) : (
                    <FieldList entries={liveMetrics} />
                  )}
                </div>
                {hints.length === 0 ? null : (
                  <div>
                    <h4 className={HEADING}>Land hints</h4>
                    <FieldList entries={hints} />
                  </div>
                )}
                {selectedLease === undefined ? null : (
                  <div>
                    <h4 className={HEADING}>Lease file obligations</h4>
                    <Obligations
                      id={selectedLease.id}
                      items={selectedLease.obligations}
                    />
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-2">
          <h3 className="font-medium">Parcels</h3>
          {parcelTable.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>No parcel records reported.</p>
          ) : (
            <div className="overflow-auto">
              <table className="w-full text-xs tabular-nums">
                <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                  Tenure, rent and owner as reported; “not reported” cells are
                  absent from the record.
                </caption>
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-1 font-medium">
                      Parcel
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Acres
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Tenure
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Soil
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Rent / acre
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Owner
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Expires
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {parcelTable.map((row) => (
                    <tr key={row.id} className="border-b border-border/50">
                      <th scope="row" className="py-1 text-left font-normal">
                        <button
                          type="button"
                          onClick={() => selectRecord(row.id, /parcel|land/i)}
                          className="font-mono underline-offset-2 hover:underline"
                        >
                          {row.id}
                        </button>
                      </th>
                      <td className="py-1 text-right">
                        {row.acres === undefined ? NOT_REPORTED : row.acres}
                      </td>
                      <td className="py-1">
                        {row.tenure === undefined ? (
                          NOT_REPORTED
                        ) : (
                          <Badge variant="outline">{row.tenure}</Badge>
                        )}
                      </td>
                      <td className="py-1">
                        {row.soilClass === undefined
                          ? NOT_REPORTED
                          : row.soilClass}
                      </td>
                      <td className="py-1 text-right">
                        {row.rentCentsPerAcre === undefined
                          ? NOT_REPORTED
                          : money(row.rentCentsPerAcre)}
                      </td>
                      <td className="py-1">
                        {row.owner === undefined ? NOT_REPORTED : row.owner}
                      </td>
                      <td className="py-1 text-right">
                        {row.expiresDay === undefined
                          ? NOT_REPORTED
                          : `day ${row.expiresDay}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2">
          <h3 className="font-medium">Lease files</h3>
          {leases.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>No lease agreements reported.</p>
          ) : (
            <ul className="max-h-80 space-y-2 overflow-auto">
              {leases.map((file) => (
                <li key={file.id} className="rounded border px-2 py-1.5">
                  <div className="flex flex-wrap items-baseline gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        selectRecord(file.id, /lease|agreement|tenancy|rental/i)
                      }
                      className="font-mono underline-offset-2 hover:underline"
                    >
                      {file.id}
                    </button>
                    {file.acres === undefined ? null : (
                      <Badge variant="outline">{file.acres} ac</Badge>
                    )}
                    {file.rentCents === undefined ? null : (
                      <Badge variant="outline">
                        {money(file.rentCents)} rent
                      </Badge>
                    )}
                    {file.termEndDay === undefined ? null : (
                      <Badge variant="outline">
                        Term end d{file.termEndDay}
                      </Badge>
                    )}
                    {file.noticeDays === undefined ? null : (
                      <Badge variant="outline">Notice {file.noticeDays}d</Badge>
                    )}
                  </div>
                  <div className="mt-1">
                    <Obligations id={file.id} items={file.obligations} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2">
          <h3 className="font-medium">Easements</h3>
          {easements.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>No easement records reported.</p>
          ) : (
            <div className="overflow-auto">
              <table className="w-full text-xs tabular-nums">
                <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                  Conservation, hunting and utility encumbrances with their
                  reported obligations.
                </caption>
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-1 font-medium">
                      Easement
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Kind
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Acres
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Width (m)
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Expires
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Obligations
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {easements.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-border/50 align-top"
                    >
                      <th scope="row" className="py-1 text-left font-normal">
                        <button
                          type="button"
                          onClick={() => selectRecord(row.id)}
                          className="font-mono underline-offset-2 hover:underline"
                        >
                          {row.id}
                        </button>
                      </th>
                      <td className="py-1">{row.kind}</td>
                      <td className="py-1 text-right">
                        {row.acres === undefined ? NOT_REPORTED : row.acres}
                      </td>
                      <td className="py-1 text-right">
                        {row.widthM === undefined ? NOT_REPORTED : row.widthM}
                      </td>
                      <td className="py-1 text-right">
                        {row.expiresDay === undefined
                          ? NOT_REPORTED
                          : `day ${row.expiresDay}`}
                      </td>
                      <td className="py-1">
                        <Obligations id={row.id} items={row.obligations} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2">
          <h3 className="font-medium">Land auctions</h3>
          {auctions.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>No land auction lots reported.</p>
          ) : (
            <div className="overflow-auto">
              <table className="w-full text-xs tabular-nums">
                <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                  Open bids and reserves as reported by each lot.
                </caption>
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-1 font-medium">
                      Lot
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Parcel
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Status
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Window
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Opening bid
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Reserve
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Reserve /ac
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Top neighbour bid /ac
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Neighbour bids
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {auctions.map((row) => (
                    <tr key={row.id} className="border-b border-border/50">
                      <th scope="row" className="py-1 text-left font-normal">
                        <button
                          type="button"
                          onClick={() => selectRecord(row.id)}
                          className="font-mono underline-offset-2 hover:underline"
                        >
                          {row.id}
                        </button>
                      </th>
                      <td className="py-1">{row.parcelId ?? NOT_REPORTED}</td>
                      <td className="py-1">{row.status ?? NOT_REPORTED}</td>
                      <td className="py-1">
                        {row.windowCode ?? NOT_REPORTED}
                        {row.isOpen === undefined
                          ? ''
                          : row.isOpen
                            ? ' · open'
                            : ' · closed'}
                        {row.daysUntilClose === undefined
                          ? ''
                          : ` · ${row.daysUntilClose} d`}
                      </td>
                      <td className="py-1 text-right">
                        {row.openingBidCents === undefined
                          ? NOT_REPORTED
                          : money(row.openingBidCents)}
                      </td>
                      <td className="py-1 text-right">
                        {row.reserveCents === undefined
                          ? NOT_REPORTED
                          : money(row.reserveCents)}
                      </td>
                      <td className="py-1 text-right">
                        {row.reserveCentsPerAcre === undefined
                          ? NOT_REPORTED
                          : money(row.reserveCentsPerAcre)}
                      </td>
                      <td className="py-1 text-right">
                        {row.topNeighbourBidCentsPerAcre === undefined
                          ? NOT_REPORTED
                          : money(row.topNeighbourBidCentsPerAcre)}
                      </td>
                      <td className="py-1 text-right">
                        {row.neighbourBidCount === undefined
                          ? NOT_REPORTED
                          : row.neighbourBidCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2">
          <h3 className="font-medium">Lease obligations</h3>
          {relatedDeadlines.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>No land deadlines reported.</p>
          ) : (
            <ul className="space-y-0.5 text-xs">
              {relatedDeadlines.map((deadline, index) => (
                <li
                  key={`${String(deadline['kind'] ?? 'deadline')}-${index}`}
                  className="flex flex-wrap items-baseline justify-between gap-2"
                >
                  <span>{deadlineLine(deadline)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2">
          <h3 className="font-medium">Quick actions</h3>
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
            {quickActions.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>
                No land actions are available right now.
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
