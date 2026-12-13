import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { MetricGauge, RiskBadge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord, summaryOf } from '@/game/format.ts';
import {
  collateralRows,
  dedupeWarnings,
  futuresMarks,
  insuranceAph,
  navResidual,
} from '@/game/integrity-plan.ts';
import {
  type MentionSource,
  recordMentions,
  relatedRecords,
} from '@/game/office-links';
import { liveMetricsFor } from '@/game/record-context';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

type Scalar = string | number | boolean;
type Entry = { readonly label: string; readonly value: Scalar };
type Chain = readonly [label: string, kind: RegExp, links: readonly RegExp[]];
const CHAINS: readonly Chain[] = [
  [
    'Storage → sale grade',
    /lot|bin|structure|receipt|grading/i,
    [/lot|bin|structure/i, /receipt|grading/i],
  ],
  [
    'Collateral → solvency',
    /loan|credit|collateral|lien/i,
    [/loan|credit/i, /collateral|lien/i],
  ],
  [
    'Futures margin → solvency',
    /position|option|margin|contract/i,
    [/position|option|contract/i, /margin/i],
  ],
  [
    'Insurance evidence → indemnity',
    /policy|claim|indemnity|evidence/i,
    [/policy|claim/i, /indemnity|evidence/i],
  ],
  [
    'Manure digester → power & nutrient',
    /manure|digester|energy|power|nutrient/i,
    [/manure|digester/i, /energy|power|nutrient/i],
  ],
];
const QUICK =
  /verify|audit|evidence|settle|margin|collateral|insurance|storage|digester/i;
const MUTED = 'text-muted-foreground';
const HEADING = `mb-1 text-[11px] font-medium uppercase tracking-wide ${MUTED}`;
const CHIP =
  'rounded-full border px-2 py-0.5 text-[11px] hover:bg-muted aria-pressed:bg-muted';
const tok = (record: { kind: string; id: string }) =>
  `${record.kind}:${record.id}`;
const txt = (record: EntityRecordView) => `${record.kind} ${record.id}`;
function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents$/i.test(key)) return money(value);
  const rounded = Math.round(value * 100) / 100;
  return /pct|percent/i.test(key) ? `${rounded}%` : String(rounded);
}
function FieldList({
  entries,
  heading,
}: {
  entries: readonly Entry[];
  heading?: string;
}) {
  if (entries.length === 0) return null;
  return (
    <div>
      {heading === undefined ? null : <h4 className={HEADING}>{heading}</h4>}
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
    </div>
  );
}
function ChipList({
  records,
  selected,
  onSelect,
}: {
  records: readonly EntityRecordView[];
  selected: string;
  onSelect: (record: EntityRecordView) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {records.map((record) => (
        <button
          key={tok(record)}
          type="button"
          aria-pressed={selected === tok(record)}
          title={record.label ?? record.detail}
          onClick={() => onSelect(record)}
          className={CHIP}
        >
          {record.kind}: {record.id}
        </button>
      ))}
    </div>
  );
}
const prefillFor = (
  action: GameActionView,
  record: EntityRecordView | undefined,
): Record<string, unknown> => {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const ids = [`${base}_id`, `${base}Id`, 'loan_id', 'policy_id', 'lot_id'];
  const key = action.propertyKeys.find((entry) => ids.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
};
function ChainCard({
  chain: [label, , links],
  records,
  needle,
  selected,
  onSelect,
}: {
  chain: Chain;
  records: readonly EntityRecordView[];
  needle: string;
  selected: string;
  onSelect: (record: EntityRecordView) => void;
}) {
  const kinds = new Set(records.map((record) => record.kind)).size;
  const missing = links.filter(
    (match) => !records.some((record) => match.test(txt(record))),
  );
  const status =
    kinds >= 2
      ? 'Links present'
      : records.length === 0
        ? 'Links absent'
        : 'Partial links';
  const chips = records
    .filter(
      (record) =>
        needle === '' ||
        `${record.kind} ${record.id} ${record.label ?? ''}`
          .toLowerCase()
          .includes(needle),
    )
    .slice(0, 5);
  return (
    <Card size="sm">
      <CardContent className="space-y-2">
        <h3 className="text-sm font-medium">{label}</h3>
        <div className="flex flex-wrap gap-1">
          <Badge variant="secondary">{records.length} linked</Badge>
          <Badge variant="outline">kinds: {kinds}</Badge>
          <Badge variant={kinds >= 2 ? 'secondary' : 'outline'}>{status}</Badge>
        </div>
        <Badge
          variant="outline"
          className={missing.length === 0 ? MUTED : 'text-warning'}
        >
          {missing.length === 0
            ? 'All expected link kinds present.'
            : `Missing: ${missing.map((match) => match.source).join(', ')}`}
        </Badge>
        {chips.length === 0 ? (
          <p className={`text-xs ${MUTED}`}>No matching records.</p>
        ) : (
          <ChipList records={chips} selected={selected} onSelect={onSelect} />
        )}
      </CardContent>
    </Card>
  );
}
export function IntegrityDesk({
  context,
  detail,
  actions,
  onOpenAction,
}: DeskProps) {
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState('');
  const records = context.records ?? [];
  const nav = navResidual({
    ...asRecord(context.desks?.finance),
    ...context.finance,
  });
  const collateral = collateralRows(records);
  const insurance = insuranceAph(records);
  const futures = futuresMarks(records);
  const dedupe = dedupeWarnings(records);
  const needle = query.trim().toLowerCase();
  const select = (record: EntityRecordView) => setPicked(tok(record));
  const selected = records.find((record) => tok(record) === picked);
  const views = CHAINS.map((chain) => ({
    chain,
    matched: records.filter((record) => chain[1].test(txt(record))),
  }));
  const sources: MentionSource[] = [
    ...(detail?.inbox ?? []).map((entry) => ({
      source: 'Inbox',
      text: `${entry.tool} ${entry.text}`,
    })),
    ...context.alerts.map((alert) => ({
      source: 'Alert',
      text: summaryOf(alert),
    })),
    ...context.deadlines.map((deadline) => {
      const ids = asRecord(deadline)['affectedIds'];
      const text = `${summaryOf(deadline)} ${Array.isArray(ids) ? ids.join(' ') : ''}`;
      return { source: 'Deadline', text };
    }),
  ];
  const related = selected ? relatedRecords(records, selected) : [];
  const mentions = selected ? recordMentions(selected, sources) : [];
  const metrics: Entry[] = selected ? liveMetricsFor(selected, context) : [];
  const fields: Entry[] = Object.entries(selected?.fields ?? {}).map(
    ([label, value]) => ({ label, value }),
  );
  const quickActions = actions
    .filter((a) => QUICK.test(`${a.toolName} ${a.label} ${a.description}`))
    .sort(
      (a, b) =>
        Number(b.available) - Number(a.available) ||
        a.label.localeCompare(b.label),
    )
    .slice(0, 14);

  return (
    <div className="space-y-4">
      <Card size="sm">
        <CardContent className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary">Chains: {CHAINS.length}</Badge>
            <span className={`text-xs ${MUTED}`}>
              Link presence only; no solvency or settlement claim.
            </span>
          </div>
          <Input
            aria-label="Search chain records"
            placeholder="Search kind, id or label…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </CardContent>
      </Card>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {views.map((view) => (
          <ChainCard
            key={view.chain[0]}
            chain={view.chain}
            records={view.matched}
            needle={needle}
            selected={picked}
            onSelect={select}
          />
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Card size="sm">
          <CardContent className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-medium">NAV residual</h3>
              {nav === undefined ? null : (
                <Badge variant={nav.ok ? 'secondary' : 'destructive'}>
                  {nav.ok ? 'pass' : 'fail'}
                </Badge>
              )}
            </div>
            {nav === undefined ? (
              <p className={`text-sm ${MUTED}`}>
                Assets, liabilities and NAV must all be reported to check the
                residual.
              </p>
            ) : (
              <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
                <dt className={MUTED}>Assets</dt>
                <dd className="text-right tabular-nums">
                  {money(nav.assetsCents)}
                </dd>
                <dt className={MUTED}>Liabilities</dt>
                <dd className="text-right tabular-nums">
                  {money(nav.liabilitiesCents)}
                </dd>
                <dt className={MUTED}>Reported NAV</dt>
                <dd className="text-right tabular-nums">
                  {money(nav.navCents)}
                </dd>
                <dt className={MUTED}>Residual (derived)</dt>
                <dd
                  className={`text-right tabular-nums ${
                    nav.ok ? '' : 'text-destructive'
                  }`}
                >
                  {money(nav.residualCents)}
                </dd>
              </dl>
            )}
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="space-y-2">
            <h3 className="text-sm font-medium">Duplicate ids</h3>
            {dedupe.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>
                No duplicate ids across record kinds.
              </p>
            ) : (
              <ul className="space-y-1 text-xs">
                {dedupe.map((warning) => (
                  <li key={warning} className="flex items-baseline gap-1.5">
                    <Badge variant="destructive">duplicate</Badge>
                    <span>{warning}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="space-y-2">
            <h3 className="text-sm font-medium">Collateral &amp; liens</h3>
            {collateral.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>
                No collateral or lien records on file.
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
                      <th scope="col" className="py-1 font-medium">
                        Kind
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
                    {collateral.map((row) => (
                      <tr
                        key={`${row.kind}:${row.id}`}
                        className="border-b border-border/50"
                      >
                        <th
                          scope="row"
                          className="py-1 text-left font-mono font-normal"
                        >
                          {row.id}
                        </th>
                        <td className="py-1">{row.kind}</td>
                        <td className="py-1 text-right">
                          {row.valueCents === undefined ? (
                            <span className={MUTED}>not reported</span>
                          ) : (
                            money(row.valueCents)
                          )}
                        </td>
                        <td className="py-1 text-right">
                          {row.lienCents === undefined ? (
                            <span className={MUTED}>not reported</span>
                          ) : (
                            money(row.lienCents)
                          )}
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
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="space-y-2">
            <h3 className="text-sm font-medium">
              Insurance APH &amp; indemnity
            </h3>
            {insurance.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>
                No insurance policy records on file.
              </p>
            ) : (
              <div className="overflow-auto">
                <table className="w-full text-xs tabular-nums">
                  <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                    APH and coverage as reported; indemnity may be unsettled.
                  </caption>
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-1 font-medium">
                        Policy
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        APH
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Coverage
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Indemnity
                      </th>
                      <th scope="col" className="py-1 font-medium">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {insurance.map((row) => (
                      <tr key={row.id} className="border-b border-border/50">
                        <th
                          scope="row"
                          className="py-1 text-left font-mono font-normal"
                        >
                          {row.id}
                        </th>
                        <td className="py-1 text-right">
                          {row.aph ?? (
                            <span className={MUTED}>not reported</span>
                          )}
                        </td>
                        <td className="py-1 text-right">
                          {row.coverageCents === undefined ? (
                            <span className={MUTED}>not reported</span>
                          ) : (
                            money(row.coverageCents)
                          )}
                        </td>
                        <td className="py-1 text-right">
                          {row.indemnityCents === undefined ? (
                            <span className={MUTED}>not reported</span>
                          ) : (
                            money(row.indemnityCents)
                          )}
                        </td>
                        <td className="py-1">
                          {row.status === undefined ? (
                            <span className={MUTED}>not reported</span>
                          ) : (
                            <Badge
                              variant={
                                /cancel|lapse|denied|expired/i.test(row.status)
                                  ? 'destructive'
                                  : 'secondary'
                              }
                            >
                              {row.status}
                            </Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="space-y-2">
            <h3 className="text-sm font-medium">Futures marks &amp; margin</h3>
            {futures.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>
                No futures or margin records on file.
              </p>
            ) : (
              <div className="overflow-auto">
                <table className="w-full text-xs tabular-nums">
                  <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                    Marks and margin as reported; risk is the engine call flag.
                  </caption>
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-1 font-medium">
                        Position
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Mark
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Floor
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Margin
                      </th>
                      <th scope="col" className="py-1 font-medium">
                        Risk
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {futures.map((row) => (
                      <tr key={row.id} className="border-b border-border/50">
                        <th
                          scope="row"
                          className="py-1 text-left font-mono font-normal"
                        >
                          {row.id}
                        </th>
                        <td className="py-1 text-right">
                          {row.markCents === undefined ? (
                            <span className={MUTED}>not reported</span>
                          ) : (
                            money(row.markCents)
                          )}
                        </td>
                        <td className="py-1 text-right">
                          {row.floorCents === undefined ? (
                            <span className={MUTED}>not reported</span>
                          ) : (
                            money(row.floorCents)
                          )}
                        </td>
                        <td className="py-1 text-right">
                          {row.marginCents === undefined ? (
                            <span className={MUTED}>not reported</span>
                          ) : (
                            money(row.marginCents)
                          )}
                        </td>
                        <td className="py-1">
                          {row.liquidationRisk === undefined ? (
                            <span className={MUTED}>not reported</span>
                          ) : (
                            <RiskBadge
                              level={row.liquidationRisk ? 'high' : 'low'}
                            />
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Card size="sm">
          <CardContent className="space-y-3">
            <h3 className="text-sm font-medium">Selected record</h3>
            {selected === undefined ? (
              <p className={`text-sm ${MUTED}`}>
                Select a chain record to inspect its links.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{selected.kind}</Badge>
                  <span className="font-mono text-sm">{selected.id}</span>
                  <span className={`text-sm ${MUTED}`}>{selected.label}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="ml-auto"
                    aria-label={`Copy id ${selected.id}`}
                    onClick={() => {
                      void navigator.clipboard?.writeText(selected.id);
                    }}
                  >
                    Copy id
                  </Button>
                </div>
                {selected.detail === undefined ? null : (
                  <p className={`text-xs ${MUTED}`}>{selected.detail}</p>
                )}
                <FieldList entries={fields} />
                <FieldList entries={metrics} heading="Live status" />
                <div>
                  <h4 className={HEADING}>Related ({related.length})</h4>
                  {related.length === 0 ? (
                    <p className={`text-xs ${MUTED}`}>No related records.</p>
                  ) : (
                    <ChipList
                      records={related}
                      selected={picked}
                      onSelect={select}
                    />
                  )}
                </div>
                <div>
                  <h4 className={HEADING}>Id mentions ({mentions.length})</h4>
                  {mentions.length === 0 ? (
                    <p className={`text-xs ${MUTED}`}>
                      No inbox, alert or deadline lines mention this id.
                    </p>
                  ) : (
                    <ul className="space-y-0.5 text-xs">
                      {mentions.map((mention, index) => (
                        <li key={`${mention.source}-${index}`}>
                          <span className={MUTED}>{mention.source}:</span>{' '}
                          {mention.text.slice(0, 200)}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="flex flex-wrap gap-1.5">
            <h3 className="w-full text-sm font-medium">Quick actions</h3>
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
                No reconciliation actions are available right now.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
