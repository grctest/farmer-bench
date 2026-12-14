import { useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { qualityWord } from '@/game/format.ts';
import { shortHash } from '@/lib/format';
import type { DeskProps } from './desk-types';

/** One zone's strip allocation as the drawer's zone table reads it. */
export interface GridZoneStripRow {
  readonly zoneId: string;
  readonly acres: number;
  readonly sharePct?: number;
  readonly rows: number;
  readonly cells: number;
  readonly neutral: boolean;
}

/** One field's grid telemetry as the Grid drawer reads the projection. */
export interface GridFieldRow {
  readonly fieldId: string;
  readonly cellM?: number;
  readonly cells?: number;
  readonly chunks?: number;
  readonly requestedCellM?: number;
  readonly widthCells?: number;
  readonly heightCells?: number;
  readonly chunkCells?: number;
  readonly lodDegraded: boolean;
  readonly lodWarning?: string;
  readonly lodPhase?: string;
  readonly qDay?: number;
  /** Settled per-zone quality means, heaviest zone first. */
  readonly zones: readonly { readonly id: string; readonly quality: number }[];
  readonly checksum?: string;
  readonly lastNightClosed?: {
    readonly yearIndex: number;
    readonly day: number;
  };
  /** Per-zone strip allocation from the live grid. */
  readonly strips?: readonly GridZoneStripRow[];
  readonly stripsUnavailable?: string;
  readonly headlandRows?: number;
  readonly headlandCells?: number;
  readonly fieldCells?: number;
  readonly stripsReconcile?: boolean;
  /** Phase of the last grid tick the close stats come from. */
  readonly lastTickPhase?: string;
  readonly dirtyBefore?: number;
  readonly closedChunks?: number;
  /** Whether qDay is the settled seam or only the last tick's stats. */
  readonly qualitySource?: 'settled' | 'last-tick';
  /** Night-close nutrient quality per zone, already burn-adjusted. */
  readonly nutrientQByZone?: Readonly<Record<string, number>>;
  readonly estimateMB?: number;
  readonly layerMeans?: Readonly<Record<string, number>>;
  /** Bounded min/mean/max per layer from the field's cells. */
  readonly layerRanges?: Readonly<
    Record<
      string,
      { readonly min: number; readonly mean: number; readonly max: number }
    >
  >;
}

/**
 * Per-field grid rows from the server projection. Only published values are
 * read; a field with no grid yet simply has no row.
 */
export function gridFieldRows(context: TurnContext): GridFieldRow[] {
  const fields = context.spatial?.fields ?? [];
  return fields.map((field) => ({
    fieldId: field.fieldId,
    ...(field.cellM === undefined ? {} : { cellM: field.cellM }),
    ...(field.cells === undefined ? {} : { cells: field.cells }),
    ...(field.chunks === undefined ? {} : { chunks: field.chunks }),
    ...(field.requestedCellM === undefined
      ? {}
      : { requestedCellM: field.requestedCellM }),
    ...(field.widthCells === undefined ? {} : { widthCells: field.widthCells }),
    ...(field.heightCells === undefined
      ? {}
      : { heightCells: field.heightCells }),
    ...(field.chunkCells === undefined ? {} : { chunkCells: field.chunkCells }),
    lodDegraded: field.lodDegraded === true,
    ...(field.lodWarning === undefined ? {} : { lodWarning: field.lodWarning }),
    ...(field.lodPhase === undefined ? {} : { lodPhase: field.lodPhase }),
    ...(field.qDay === undefined ? {} : { qDay: field.qDay }),
    zones: Object.entries(field.qDayByZone ?? {})
      .map(([id, quality]) => ({ id, quality }))
      .sort(
        (left, right) =>
          right.quality - left.quality || left.id.localeCompare(right.id),
      ),
    ...(field.checksum === undefined ? {} : { checksum: field.checksum }),
    ...(field.lastNightClosed === undefined
      ? {}
      : { lastNightClosed: field.lastNightClosed }),
    ...(field.strips === undefined ? {} : { strips: field.strips }),
    ...(field.stripsUnavailable === undefined
      ? {}
      : { stripsUnavailable: field.stripsUnavailable }),
    ...(field.headlandRows === undefined
      ? {}
      : { headlandRows: field.headlandRows }),
    ...(field.headlandCells === undefined
      ? {}
      : { headlandCells: field.headlandCells }),
    ...(field.fieldCells === undefined ? {} : { fieldCells: field.fieldCells }),
    ...(field.stripsReconcile === undefined
      ? {}
      : { stripsReconcile: field.stripsReconcile }),
    ...(field.lastTickPhase === undefined
      ? {}
      : { lastTickPhase: field.lastTickPhase }),
    ...(field.dirtyBefore === undefined
      ? {}
      : { dirtyBefore: field.dirtyBefore }),
    ...(field.closedChunks === undefined
      ? {}
      : { closedChunks: field.closedChunks }),
    ...(field.qualitySource === undefined
      ? {}
      : { qualitySource: field.qualitySource }),
    ...(field.nutrientQByZone === undefined
      ? {}
      : { nutrientQByZone: field.nutrientQByZone }),
    ...(field.estimateMB === undefined ? {} : { estimateMB: field.estimateMB }),
    ...(field.layerMeans === undefined ? {} : { layerMeans: field.layerMeans }),
    ...(field.layerRanges === undefined
      ? {}
      : { layerRanges: field.layerRanges }),
  }));
}

/** Settled zone quality keyed `${fieldId}:${zoneId}` for the Zone Board. */
export function zoneQualityLookup(context: TurnContext): Map<string, number> {
  const lookup = new Map<string, number>();
  for (const field of context.spatial?.fields ?? []) {
    for (const [zoneId, quality] of Object.entries(field.qDayByZone ?? {})) {
      lookup.set(`${field.fieldId}:${zoneId}`, quality);
    }
  }
  return lookup;
}

export interface WorldIdentityRow {
  readonly label: string;
  readonly value: string;
}

/**
 * World identity and roll-up cache rows. The cache scope is the world's only
 * stable name today; GridWorld carries no separate id, so none is invented.
 */
export function worldIdentityRows(context: TurnContext): WorldIdentityRow[] {
  const spatial = context.spatial;
  if (spatial === undefined) return [];
  return [
    {
      label: 'Grid world id',
      value: 'Not published - GridWorld carries no id',
    },
    { label: 'Run ref', value: context.session?.runRef ?? 'not reported' },
    {
      label: 'Roll-up cache scope',
      value: spatial.worldScope ?? 'not reported',
    },
    {
      label: 'Roll-up cache',
      value:
        spatial.cacheVersion === undefined
          ? 'not reported'
          : `v${spatial.cacheVersion}`,
    },
    ...(spatial.cacheEntries === undefined
      ? []
      : [{ label: 'Cache entries', value: String(spatial.cacheEntries) }]),
    ...(spatial.cacheBumps === undefined
      ? []
      : [{ label: 'Cache bumps', value: String(spatial.cacheBumps) }]),
    ...(spatial.lastBumpReason === undefined
      ? []
      : [{ label: 'Last invalidation', value: spatial.lastBumpReason }]),
  ];
}

const GRID_TOOL = /^(get_grid_status|get_zone_detail|get_zone_alerts)$/;

/** Unit label per published layer name; a name without one says so. */
export function layerUnit(name: string): string {
  if (name.endsWith('KgHa')) return 'kg/ha';
  if (name === 'ph') return 'pH';
  if (name === 'organicMatterPct') return '%';
  if (name === 'moistureMm') return 'mm';
  if (name === 'gddAccum') return 'GDD';
  if (name === 'sprayDeposit') return '× label';
  if (name.startsWith('q')) return '0-1';
  if (name.endsWith('01')) return '0-1';
  return 'unit not named';
}

/** Layer names grouped for the drawer; unknown names fall into "Other". */
export function layerGroups(context: TurnContext): readonly {
  readonly label: string;
  readonly names: readonly string[];
}[] {
  const declared = context.spatial?.layers ?? [];
  const soil = new Set([
    'nitrogenKgHa',
    'phosphorusKgHa',
    'potassiumKgHa',
    'ph',
    'organicMatterPct',
    'moistureMm',
  ]);
  const growth = new Set([
    'compaction01',
    'emergence01',
    'gddAccum',
    'sprayDeposit',
    'weedSeedbank01',
    'damage01',
  ]);
  const channels = declared.filter((layer) => layer.channel).map((l) => l.name);
  const other = declared
    .filter(
      (layer) =>
        !layer.channel && !soil.has(layer.name) && !growth.has(layer.name),
    )
    .map((layer) => layer.name);
  const groups = [
    {
      label: 'Soil and water',
      names: declared
        .filter((layer) => !layer.channel && soil.has(layer.name))
        .map((layer) => layer.name),
    },
    {
      label: 'Growth and stress',
      names: declared
        .filter((layer) => !layer.channel && growth.has(layer.name))
        .map((layer) => layer.name),
    },
    { label: 'Quality channels', names: channels },
    { label: 'Other', names: other },
  ];
  return groups.filter((group) => group.names.length > 0);
}

function qualityTone(quality: number): string {
  if (quality < 0.4) return 'bg-destructive';
  if (quality < 0.7) return 'bg-warning';
  return 'bg-success';
}

function QualityBar({ label, quality }: { label: string; quality: number }) {
  const pct = Math.round(Math.max(0, Math.min(1, quality)) * 1000) / 10;
  return (
    <div className="flex items-center gap-1.5">
      <span className="w-16 truncate font-mono text-[10px]" title={label}>
        {label}
      </span>
      <span
        role="img"
        aria-label={`${label} quality ${pct}%`}
        className="h-1.5 w-24 overflow-hidden rounded bg-muted"
      >
        <span
          className={`block h-full ${qualityTone(quality)}`}
          style={{ width: `${pct}%` }}
        />
      </span>
      <span className="tabular-nums text-[10px] text-muted-foreground">
        {pct}%
      </span>
    </div>
  );
}

/**
 * Grid drawer on the Field desk: world identity, roll-up cache, one row per
 * field with cell size, raster size, LOD state and settled quality, plus the
 * day-close receipt, the zone-strip allocation and the named layer inventory.
 * Every number is the engine's; snapshot layers and checkpoints stay in
 * `get_grid_status` until a run store is attached.
 */
export function GridTelemetryBoard({
  context,
  actions,
  onOpenAction,
}: Pick<DeskProps, 'context' | 'actions' | 'onOpenAction'>) {
  const rows = gridFieldRows(context);
  const identity = worldIdentityRows(context);
  const [layerFieldId, setLayerFieldId] = useState('');
  const [shownLayer, setShownLayer] = useState<string | null>(null);
  if (rows.length === 0 && identity.length === 0) return null;
  const spatial = context.spatial;
  const groups = layerGroups(context);
  const channels = new Map(
    (spatial?.qualityChannels ?? []).map((channel) => [channel.layer, channel]),
  );
  const declared = new Map(
    (spatial?.layers ?? []).map((layer) => [layer.name, layer]),
  );
  const selected = rows.find((row) => row.fieldId === layerFieldId) ?? rows[0];
  const tools = actions
    .filter((action) => GRID_TOOL.test(action.toolName))
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    );
  const degraded = rows.filter((row) => row.lodDegraded);
  return (
    <Card>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-medium">Grid telemetry</h3>
          <p className="text-xs text-muted-foreground">
            Only fields with a live or settled grid appear · quality is the
            Night-close mean
          </p>
        </div>
        {identity.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            World identity not published.
          </p>
        ) : (
          <dl className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs">
            {identity.map((row) => (
              <div key={row.label} className="flex gap-1.5">
                <dt className="text-muted-foreground">{row.label}</dt>
                <dd className="font-mono">{row.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {rows.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No grid has been allocated yet - the first Night tick creates it.
          </p>
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-xs">
              <caption className="pb-1 text-left text-[11px] text-muted-foreground">
                LOD ladder 1 → 5 → 10 m · a degraded field says why
              </caption>
              <thead className="text-[10px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-1 py-0.5 text-left">
                    Field
                  </th>
                  <th scope="col" className="px-1 py-0.5 text-right">
                    Cell
                  </th>
                  <th scope="col" className="px-1 py-0.5 text-right">
                    Cells
                  </th>
                  <th scope="col" className="px-1 py-0.5 text-right">
                    Chunks
                  </th>
                  <th scope="col" className="px-1 py-0.5 text-left">
                    LOD
                  </th>
                  <th scope="col" className="px-1 py-0.5 text-right">
                    Quality
                  </th>
                  <th scope="col" className="px-1 py-0.5 text-left">
                    Checksum
                  </th>
                  <th scope="col" className="px-1 py-0.5 text-left">
                    Last close
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.fieldId} className="border-t align-top">
                    <td className="px-1 py-0.5 font-mono">{row.fieldId}</td>
                    <td className="px-1 py-0.5 text-right tabular-nums">
                      {row.cellM === undefined
                        ? row.requestedCellM === undefined
                          ? '—'
                          : `${row.requestedCellM} m req.`
                        : `${row.cellM} m`}
                    </td>
                    <td className="px-1 py-0.5 text-right tabular-nums">
                      {row.cells === undefined
                        ? '—'
                        : row.cells.toLocaleString('en-US')}
                    </td>
                    <td className="px-1 py-0.5 text-right tabular-nums">
                      {row.chunks ?? '—'}
                    </td>
                    <td className="px-1 py-0.5">
                      <Badge
                        variant={row.lodDegraded ? 'destructive' : 'outline'}
                        title={row.lodWarning ?? 'Full resolution'}
                      >
                        {row.lodDegraded ? 'Degraded' : 'Full'}
                      </Badge>
                      {row.lodDegraded && row.lodWarning === undefined ? (
                        <span className="ml-1 text-[10px] text-muted-foreground">
                          reason not published
                        </span>
                      ) : null}
                    </td>
                    <td className="px-1 py-0.5 text-right tabular-nums">
                      {row.qDay === undefined
                        ? 'not settled'
                        : Math.round(row.qDay * 1000) / 10}
                    </td>
                    <td className="px-1 py-0.5 font-mono text-[10px]">
                      {row.checksum === undefined
                        ? 'not published'
                        : shortHash(row.checksum)}
                    </td>
                    <td className="px-1 py-0.5 text-[10px] text-muted-foreground">
                      {row.lastNightClosed === undefined
                        ? 'not published'
                        : `Year ${row.lastNightClosed.yearIndex + 1}, day ${row.lastNightClosed.day}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {rows.some((row) => row.widthCells !== undefined) ? (
          <div className="space-y-0.5 text-[11px] text-muted-foreground">
            {rows
              .filter((row) => row.widthCells !== undefined)
              .map((row) => (
                <p key={row.fieldId}>
                  {row.fieldId} geometry:{' '}
                  {row.widthCells === undefined || row.heightCells === undefined
                    ? 'dimensions not published'
                    : `${row.widthCells} × ${row.heightCells} cells`}
                  {row.chunkCells === undefined
                    ? ''
                    : ` · ${row.chunkCells}-cell chunks`}
                  {row.requestedCellM === undefined
                    ? ''
                    : ` · requested ${row.requestedCellM} m`}
                  {row.cellM === undefined
                    ? ' · no raster allocated yet'
                    : ` · allocated at ${row.cellM} m`}
                </p>
              ))}
          </div>
        ) : null}
        {degraded.length === 0 ? null : (
          <ul className="space-y-0.5 text-[11px] text-warning">
            {degraded.map((row) => (
              <li key={row.fieldId}>
                LOD downgrade on {row.fieldId}:{' '}
                {row.lodWarning ?? 'reason not published'}
                {row.lodPhase === undefined
                  ? ''
                  : ` (decided in ${row.lodPhase})`}
              </li>
            ))}
          </ul>
        )}
        {rows.some((row) => row.zones.length > 0) ? (
          <div className="space-y-1">
            <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Per-zone quality · acreage-weighted
            </h4>
            {rows
              .filter((row) => row.zones.length > 0)
              .map((row) => (
                <div
                  key={row.fieldId}
                  className="flex flex-wrap gap-x-3 gap-y-1"
                >
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {row.fieldId}
                  </span>
                  {row.zones.map((zone) => (
                    <QualityBar
                      key={zone.id}
                      label={zone.id}
                      quality={zone.quality}
                    />
                  ))}
                </div>
              ))}
          </div>
        ) : (
          <p className="text-[11px] text-muted-foreground">
            Per-zone quality not published yet - it settles at the Night close.
          </p>
        )}
        {rows.some(
          (row) =>
            row.qDay !== undefined ||
            row.closedChunks !== undefined ||
            row.lastNightClosed !== undefined,
        ) ? (
          <div className="space-y-0.5 text-[11px]">
            <h4 className="font-medium uppercase tracking-wide text-muted-foreground">
              Day close
            </h4>
            <ul className="space-y-0.5">
              {rows.map((row) => (
                <li key={row.fieldId}>
                  <span className="font-mono">{row.fieldId}</span>{' '}
                  {row.lastNightClosed === undefined
                    ? 'no close recorded'
                    : `closed year ${row.lastNightClosed.yearIndex + 1}, day ${row.lastNightClosed.day}`}
                  {row.qDay === undefined
                    ? ''
                    : ` · quality ${qualityWord(row.qDay)} ${row.qDay.toFixed(2)}`}
                  {row.qualitySource === undefined
                    ? ''
                    : row.qualitySource === 'settled'
                      ? ' (settled from the live day close)'
                      : ' (last tick stats - diagnostic only, not settled)'}
                  {row.closedChunks === undefined
                    ? ''
                    : ` · ${row.closedChunks} chunk(s) closed`}
                  {row.dirtyBefore !== undefined &&
                  row.closedChunks !== undefined &&
                  row.dirtyBefore > row.closedChunks
                    ? ` · ${row.dirtyBefore - row.closedChunks} dirty chunk(s) left`
                    : ''}
                  {row.checksum === undefined
                    ? ''
                    : ` · checksum ${shortHash(row.checksum)}`}
                </li>
              ))}
            </ul>
            <p className="text-muted-foreground">
              Channel means: Not published - the six channel means are combined
              per cell inside the Night kernel and are not persisted.
              {channels.size === 0
                ? ' Channel weights: not reported.'
                : ` Weights: ${[...channels.values()]
                    .map(
                      (channel) =>
                        `${channel.id} ${Math.round(channel.weight * 100)}%`,
                    )
                    .join(' · ')}.`}
            </p>
            <p className="text-muted-foreground">
              Zero-GDD fallback: Not published - the unweighted thermal sums are
              reset at the close, so the dashboard cannot tell afterwards
              whether the fallback fired.
            </p>
          </div>
        ) : null}
        {rows.some(
          (row) =>
            row.strips !== undefined || row.stripsUnavailable !== undefined,
        ) ? (
          <div className="space-y-1">
            <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Zone strips
            </h4>
            {rows
              .filter(
                (row) =>
                  row.strips !== undefined ||
                  row.stripsUnavailable !== undefined,
              )
              .map((row) => (
                <div key={row.fieldId} className="space-y-0.5 text-[11px]">
                  <p className="font-mono text-[10px] text-muted-foreground">
                    {row.fieldId}
                  </p>
                  {row.stripsUnavailable !== undefined ? (
                    <p>
                      Not published - {row.stripsUnavailable}.{' '}
                      {row.stripsUnavailable ===
                      'no live grid for this field yet'
                        ? 'The first Night tick allocates it.'
                        : 'Open get_grid_status for the engine read.'}
                    </p>
                  ) : (
                    <>
                      <table className="w-full text-[10px]">
                        <thead className="uppercase tracking-wide text-muted-foreground">
                          <tr>
                            <th scope="col" className="px-1 text-left">
                              Zone
                            </th>
                            <th scope="col" className="px-1 text-right">
                              Acres
                            </th>
                            <th scope="col" className="px-1 text-right">
                              Share
                            </th>
                            <th scope="col" className="px-1 text-right">
                              Rows
                            </th>
                            <th scope="col" className="px-1 text-right">
                              Cells
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {(row.strips ?? []).map((zone) => (
                            <tr key={zone.zoneId} className="border-t">
                              <td className="px-1 font-mono">{zone.zoneId}</td>
                              <td className="px-1 text-right tabular-nums">
                                {zone.acres}
                              </td>
                              <td className="px-1 text-right tabular-nums">
                                {zone.sharePct === undefined
                                  ? '—'
                                  : `${zone.sharePct}%`}
                              </td>
                              <td className="px-1 text-right tabular-nums">
                                {zone.neutral ? (
                                  <Badge variant="outline">no cells</Badge>
                                ) : (
                                  zone.rows
                                )}
                              </td>
                              <td className="px-1 text-right tabular-nums">
                                {zone.cells}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <p className="text-muted-foreground">
                        Zones{' '}
                        {(row.strips ?? []).reduce(
                          (sum, zone) => sum + zone.rows,
                          0,
                        )}{' '}
                        rows + headland {row.headlandRows ?? 0} rows ={' '}
                        {(row.strips ?? []).reduce(
                          (sum, zone) => sum + zone.rows,
                          0,
                        ) + (row.headlandRows ?? 0)}{' '}
                        rows
                        {row.heightCells === undefined
                          ? ''
                          : ` of ${row.heightCells}`}
                        {' · '}
                        {row.fieldCells === undefined
                          ? 'field cell total not published'
                          : `${row.fieldCells.toLocaleString('en-US')} field cells`}
                        {row.stripsReconcile === true
                          ? ' · no cell counted twice'
                          : row.stripsReconcile === false
                            ? ' · totals disagree - report this'
                            : ''}
                      </p>
                      {(row.strips ?? []).some((zone) => zone.neutral) ? (
                        <p className="text-muted-foreground">
                          A zone with no cells is too small for one at this
                          detail; it contributes nothing to the field mean.
                          Raise detail or enlarge the zone.
                        </p>
                      ) : null}
                    </>
                  )}
                </div>
              ))}
            <p className="text-muted-foreground">
              Rows follow acreage with largest-remainder rounding; headland is
              the tail no strip covers.
            </p>
          </div>
        ) : null}
        {groups.length > 0 ? (
          <div className="space-y-1 text-[11px]">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-medium uppercase tracking-wide text-muted-foreground">
                Layers
              </h4>
              {rows.length <= 1 ? null : (
                <select
                  aria-label="Field for layer means"
                  className="rounded border bg-background px-1 py-0.5 text-[10px]"
                  value={selected?.fieldId ?? ''}
                  onChange={(event) => setLayerFieldId(event.target.value)}
                >
                  {rows.map((row) => (
                    <option key={row.fieldId} value={row.fieldId}>
                      {row.fieldId}
                    </option>
                  ))}
                </select>
              )}
            </div>
            {groups.map((group) => (
              <div key={group.label}>
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  {group.label}
                </p>
                <ul className="grid grid-cols-2 gap-x-3">
                  {group.names.map((name) => {
                    const range = selected?.layerRanges?.[name];
                    const mean = range?.mean ?? selected?.layerMeans?.[name];
                    const channel = channels.get(name);
                    const entry = declared.get(name);
                    const unit = entry?.unit ?? layerUnit(name);
                    return (
                      <li
                        key={name}
                        className="flex flex-wrap justify-between gap-1"
                      >
                        <button
                          type="button"
                          aria-pressed={shownLayer === name}
                          title="Display only - this does not change the farm"
                          className={`truncate font-mono text-left underline-offset-2 ${
                            shownLayer === name ? 'font-semibold underline' : ''
                          }`}
                          onClick={() =>
                            setShownLayer((current) =>
                              current === name ? null : name,
                            )
                          }
                        >
                          {name}
                        </button>
                        <span className="tabular-nums text-muted-foreground">
                          {mean === undefined
                            ? 'not reported'
                            : `${mean} ${unit}`}
                          {range === undefined
                            ? ''
                            : ` (${range.min}-${range.max})`}
                          {entry?.status === undefined
                            ? ''
                            : entry.status === 'advanced'
                              ? ''
                              : ' · seed only'}
                          {channel === undefined
                            ? ''
                            : ` · w ${Math.round(channel.weight * 100)}%`}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            <p className="text-muted-foreground">
              Display only - the layer you pick is highlighted here and never
              changes the farm. A layer marked "seed only" is allocated, hashed
              and snapshotted but the default tick does not advance it; a
              channel marked "advanced" is written by the tick.
            </p>
            <p className="text-muted-foreground">
              {spatial?.liveChecksum === undefined
                ? 'Live checksum: not reported.'
                : `Live checksum ${shortHash(spatial.liveChecksum)} covers ${
                    spatial.checksumCovers ??
                    `all ${spatial.namedLayers ?? '?'} named layers and channels`
                  }.`}
              {spatial?.estimateLayers === undefined
                ? ''
                : ` The memory estimate counts ${spatial.estimateLayers} arrays for ${spatial.namedLayers ?? '?'} named layers and channels - the rest are the two tick weights, qDay and the two thermal fallback arrays (a deliberate divergence, not an error).`}
            </p>
            {selected?.estimateMB === undefined ? null : (
              <p className="text-muted-foreground">
                {selected.fieldId} memory estimate: {selected.estimateMB} MB at{' '}
                {selected.cellM === undefined
                  ? 'the requested cell size'
                  : `${selected.cellM} m`}
                .
              </p>
            )}
          </div>
        ) : null}
        <p className="text-[11px] text-muted-foreground">
          Snapshot layers and checkpoints need a run store attached; open
          get_grid_status for the persisted snapshot read.
        </p>
        {tools.length === 0 ? null : (
          <div className="flex flex-wrap gap-1.5">
            {tools.map((action) => (
              <Button
                key={action.id}
                size="sm"
                variant="outline"
                disabled={!action.available}
                title={action.reason ?? action.description}
                onClick={() => onOpenAction(action.id)}
              >
                {action.label}
              </Button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
