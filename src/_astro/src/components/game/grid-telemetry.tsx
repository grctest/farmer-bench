import { useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { CopyButton } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { qualityWord } from '@/game/format.ts';
import { shortHash } from '@/lib/format';
import type { DeskProps } from './desk-types';

// @lat: [[web-client#Web client#Components#Grid telemetry board]]
/** One zone's strip allocation as the drawer's zone table reads it. */
export interface GridZoneStripRow {
  readonly zoneId: string;
  readonly acres: number;
  readonly sharePct?: number;
  readonly rows: number;
  readonly cells: number;
  readonly neutral: boolean;
}

/** One sampled closed cell from the engine's bounded close receipt. */
export interface GridDayCloseCellRow {
  readonly cellIndex: number;
  readonly qDay: number;
  readonly thermalFallback: boolean;
  readonly channels: Readonly<Record<string, number>>;
}

/** Bounded receipt of the last Night close, as the Day close card reads it. */
export interface GridDayCloseRow {
  readonly cellsClosed: number;
  readonly channels: readonly { readonly id: string; readonly mean: number }[];
  readonly thermalFallbackCells: number;
  readonly gddWeight: number;
  readonly zeroGdd: boolean;
  readonly sampledCells: readonly GridDayCloseCellRow[];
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
  /** True when the zone strip list was cut by the projection's array cap. */
  readonly stripsTruncated?: boolean;
  readonly headlandRows?: number;
  readonly headlandCells?: number;
  readonly fieldCells?: number;
  readonly stripsReconcile?: boolean;
  /** Phase of the last grid tick the close stats come from. */
  readonly lastTickPhase?: string;
  readonly dirtyBefore?: number;
  readonly closedChunks?: number;
  /** Sorted dirty chunk ids the tick started from, when published. */
  readonly dirtyChunkIds?: readonly number[];
  /** Sorted dirty chunk ids the Night close actually closed. */
  readonly closedChunkIds?: readonly number[];
  /** Whether qDay is the settled seam or only the last tick's stats. */
  readonly qualitySource?: 'settled' | 'last-tick';
  /** Night-close nutrient quality per zone, already burn-adjusted. */
  readonly nutrientQByZone?: Readonly<Record<string, number>>;
  /** Bounded receipt of the last Night close: channels, fallback, samples. */
  readonly dayClose?: GridDayCloseRow;
  /** Bounded burn summary from the Night close that settled qDay. */
  readonly burn?: NonNullable<TurnContext['spatial']>['fields'][number]['burn'];
  /** Recorded application passes, newest first. */
  readonly applications?: NonNullable<
    TurnContext['spatial']
  >['fields'][number]['applications'];
  readonly estimateMB?: number;
  /** Effective memory ceiling the LOD guard applied, in MB. */
  readonly maxGridMB?: number;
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
    ...(field.stripsTruncated === undefined
      ? {}
      : { stripsTruncated: field.stripsTruncated }),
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
    ...(field.dirtyChunkIds === undefined
      ? {}
      : { dirtyChunkIds: field.dirtyChunkIds }),
    ...(field.closedChunkIds === undefined
      ? {}
      : { closedChunkIds: field.closedChunkIds }),
    ...(field.qualitySource === undefined
      ? {}
      : { qualitySource: field.qualitySource }),
    ...(field.nutrientQByZone === undefined
      ? {}
      : { nutrientQByZone: field.nutrientQByZone }),
    ...(field.dayClose === undefined ? {} : { dayClose: field.dayClose }),
    ...(field.burn === undefined ? {} : { burn: field.burn }),
    ...(field.applications === undefined
      ? {}
      : { applications: field.applications }),
    ...(field.estimateMB === undefined ? {} : { estimateMB: field.estimateMB }),
    ...(field.maxGridMB === undefined ? {} : { maxGridMB: field.maxGridMB }),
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

export interface GridChunkSpan {
  readonly chunkId: number;
  readonly startRow: number;
  readonly startCol: number;
  readonly rows: number;
  readonly cols: number;
  readonly cells: number;
}

/**
 * Cell span for one chunk id from the published grid geometry. Returns
 * undefined unless width cells, height cells and chunk cells are all known,
 * so a missing geometry never produces an invented span.
 */
export function gridChunkSpan(
  geometry: {
    readonly widthCells?: number;
    readonly heightCells?: number;
    readonly chunkCells?: number;
  },
  chunkId: number,
): GridChunkSpan | undefined {
  const { widthCells, heightCells, chunkCells } = geometry;
  if (
    widthCells === undefined ||
    heightCells === undefined ||
    chunkCells === undefined ||
    widthCells <= 0 ||
    heightCells <= 0 ||
    chunkCells <= 0 ||
    !Number.isInteger(chunkId) ||
    chunkId < 0
  ) {
    return undefined;
  }
  const chunkCols = Math.ceil(widthCells / chunkCells);
  const chunkRow = Math.floor(chunkId / chunkCols);
  const chunkCol = chunkId % chunkCols;
  const startRow = chunkRow * chunkCells;
  const startCol = chunkCol * chunkCells;
  if (startRow >= heightCells || startCol >= widthCells) return undefined;
  const rows = Math.min(chunkCells, heightCells - startRow);
  const cols = Math.min(chunkCells, widthCells - startCol);
  return { chunkId, startRow, startCol, rows, cols, cells: rows * cols };
}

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

const LAYER_LABELS: Readonly<Record<string, string>> = {
  nitrogenKgHa: 'Nitrogen',
  phosphorusKgHa: 'Phosphorus',
  potassiumKgHa: 'Potassium',
  ph: 'pH',
  organicMatterPct: 'Organic matter',
  moistureMm: 'Moisture',
  compaction01: 'Compaction',
  emergence01: 'Emergence',
  gddAccum: 'Growing degree days',
  sprayDeposit: 'Spray deposit',
  weedSeedbank01: 'Weed seedbank',
  damage01: 'Damage',
};

/** Player-facing layer name; the raw engine id stays in the title. */
export function layerLabel(name: string): string {
  const known = LAYER_LABELS[name];
  if (known !== undefined) return known;
  const words = name
    .replace(/KgHa$/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/01$/, '')
    .replace(/_/g, ' ')
    .trim();
  return words.length === 0
    ? name
    : words.charAt(0).toUpperCase() + words.slice(1);
}

/** Layer names grouped for the drawer; unknown names fall into "Other". */export function layerGroups(context: TurnContext): readonly {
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
        {spatial?.fieldsTruncated === true ? (
          <p role="status" className="text-[11px] text-warning">
            Showing {rows.length} of {spatial.fieldsTotal ?? '?'} fields -
            the grid projection caps its field list.
          </p>
        ) : null}
        {rows.some((row) => row.stripsTruncated === true) ? (
          <p role="status" className="text-[11px] text-warning">
            Zone strip rows are capped for{' '}
            {rows
              .filter((row) => row.stripsTruncated === true)
              .map((row) => row.fieldId)
              .join(', ')}
            .
          </p>
        ) : null}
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
                      {row.checksum === undefined ? (
                        'not published'
                      ) : (
                        <>
                          <span title={row.checksum}>
                            {shortHash(row.checksum)}
                          </span>{' '}
                          <CopyButton
                            value={row.checksum}
                            label="Copy"
                            ariaLabel={`Copy checksum for ${row.fieldId}`}
                            className="rounded border px-1 text-[10px] text-muted-foreground hover:bg-muted"
                          />
                        </>
                      )}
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
        {rows.some((row) => row.qDay !== undefined) ? (
          <div className="space-y-1">
            <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Field quality · acreage-weighted
            </h4>
            {rows
              .filter((row) => row.qDay !== undefined)
              .map((row) => (
                <div
                  key={`field-quality-${row.fieldId}`}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1"
                >
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {row.fieldId}
                  </span>
                  <QualityBar
                    label="field quality"
                    quality={row.qDay as number}
                  />
                  <span className="text-[11px] text-muted-foreground">
                    {qualityWord(row.qDay as number)}
                  </span>
                </div>
              ))}
          </div>
        ) : null}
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
        {context.spatial?.burnThresholds === undefined &&
        !rows.some(
          (row) => row.burn !== undefined || row.applications !== undefined,
        ) ? null : (
          <div className="space-y-1 text-[11px]">
            <h4 className="font-medium uppercase tracking-wide text-muted-foreground">
              Burn
            </h4>
            {context.spatial?.burnThresholds === undefined ? null : (
              <details className="text-muted-foreground">
                <summary className="cursor-pointer">
                  Thresholds · {context.spatial.burnThresholds.length} engine
                  rule(s), checked per cell
                </summary>
                <ul className="mt-1 space-y-0.5">
                  {context.spatial.burnThresholds.map((threshold) => (
                    <li key={threshold.name}>
                      <span className="font-medium">{threshold.name}</span>{' '}
                      <span className="font-mono">{threshold.value}</span> ·{' '}
                      {threshold.scope}
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {rows.filter((row) => row.burn !== undefined).length === 0 ? (
              <p className="text-muted-foreground">
                Burn layer: unavailable - no Night close has published per-zone
                burn counts yet. The threshold table is the engine rule, not a
                measurement; it appears after your first spray or fertilizer
                pass.
              </p>
            ) : (
              rows.map((row) => {
                const burn = row.burn;
                if (burn === undefined) return null;
                const burnedPct =
                  burn.cells === 0
                    ? 0
                    : Math.round((burn.burnedCells / burn.cells) * 1000) / 10;
                return (
                  <div key={`burn-${row.fieldId}`} className="space-y-0.5">
                    <p>
                      <span className="font-mono">{row.fieldId}</span>{' '}
                      {burn.burnedCells === 0
                        ? `no burned cells of ${burn.cells.toLocaleString('en-US')} zone cells`
                        : `${burn.burnedCells.toLocaleString('en-US')} of ${burn.cells.toLocaleString('en-US')} zone cells burned (${burnedPct}%)`}
                      {` · ${burn.floorCells} at the floor · worst factor ${burn.worstFactor.toFixed(2)}`}
                    </p>
                    <table className="w-full text-[10px]">
                      <thead className="uppercase tracking-wide text-muted-foreground">
                        <tr>
                          <th scope="col" className="px-1 text-left">
                            Zone
                          </th>
                          <th scope="col" className="px-1 text-right">
                            Cells
                          </th>
                          <th scope="col" className="px-1 text-right">
                            Burned
                          </th>
                          <th scope="col" className="px-1 text-right">
                            Floor
                          </th>
                          <th scope="col" className="px-1 text-right">
                            Worst
                          </th>
                          <th scope="col" className="px-1 text-right">
                            Nutrient
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {burn.byZone.map((zone) => {
                          const nutrient = row.nutrientQByZone?.[zone.zoneId];
                          return (
                            <tr key={zone.zoneId} className="border-t">
                              <td className="px-1 font-mono">{zone.zoneId}</td>
                              <td className="px-1 text-right tabular-nums">
                                {zone.cells.toLocaleString('en-US')}
                              </td>
                              <td
                                className={`px-1 text-right tabular-nums ${zone.burnedCells > 0 ? 'text-warning' : ''}`}
                              >
                                {zone.burnedCells}
                              </td>
                              <td className="px-1 text-right tabular-nums">
                                {zone.floorCells}
                              </td>
                              <td className="px-1 text-right tabular-nums">
                                {zone.worstFactor.toFixed(2)}
                              </td>
                              <td className="px-1 text-right tabular-nums">
                                {nutrient === undefined
                                  ? 'not published'
                                  : `${Math.round(nutrient * 1000) / 10}%`}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    <p className="text-muted-foreground">
                      Burned counts come from the Night close over the zone
                      cells; unworked cells are never counted as burned. A
                      half-field pass can only burn the strips it worked.
                    </p>
                  </div>
                );
              })
            )}
            {rows.some((row) => (row.applications ?? []).length > 0) ? (
              <div className="space-y-0.5">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Application receipt · half versus whole
                </p>
                {rows.map((row) =>
                  (row.applications ?? []).slice(0, 8).map((application) => (
                    <p
                      key={`${row.fieldId}:${application.orderId}:${application.zoneId}`}
                      className="text-muted-foreground"
                    >
                      <span className="font-mono">
                        {row.fieldId} {application.zoneId}
                      </span>{' '}
                      {application.kind} {application.productId}{' '}
                      {application.requestedRate === undefined
                        ? `applied ${application.appliedRate} ${application.rateUnit}`
                        : `asked ${application.requestedRate} ${application.rateUnit}`}
                      {application.workedFraction === undefined
                        ? ' · worked share not recorded'
                        : ` · worked ${Math.round(application.workedFraction * 1000) / 10}%`}
                      {application.wholeFieldRate === undefined
                        ? ''
                        : ` · cells got ${application.appliedRate} ${application.rateUnit} · whole field at the same product ${Math.round(application.wholeFieldRate * 1000) / 1000} ${application.rateUnit}`}
                      {application.parity ===
                      undefined ? null : application.parity === 'match' ? (
                        <Badge variant="outline" className="ml-1">
                          match
                        </Badge>
                      ) : (
                        <Badge variant="destructive" className="ml-1">
                          differs
                        </Badge>
                      )}
                      {` · day ${application.day}`}
                    </p>
                  )),
                )}
              </div>
            ) : null}
          </div>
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
                      : ''}
                  {row.qualitySource === undefined ||
                  row.qualitySource === 'settled' ? null : (
                    <span
                      className="ml-1 inline-flex items-center gap-0.5 rounded border border-warning/40 bg-warning/15 px-1 text-[10px] uppercase tracking-wide text-warning"
                      title="Last tick statistics, not a settled close"
                    >
                      <span aria-hidden="true">⚠</span> Stale
                      {row.lastNightClosed === undefined
                        ? ''
                        : ` · day ${row.lastNightClosed.day}`}
                    </span>
                  )}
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
            {rows.some(
              (row) =>
                (row.dirtyChunkIds?.length ?? 0) > 0 ||
                (row.closedChunkIds?.length ?? 0) > 0,
            ) ? (
              <div className="space-y-0.5 text-[11px]">
                <p className="text-muted-foreground">
                  Chunk detail · sorted by chunk id
                </p>
                {rows.map((row) => {
                  const dirtyIds = row.dirtyChunkIds ?? [];
                  const closedIds = row.closedChunkIds ?? [];
                  if (dirtyIds.length === 0 && closedIds.length === 0) {
                    return null;
                  }
                  const describe = (chunkId: number): string => {
                    const span = gridChunkSpan(row, chunkId);
                    if (span === undefined) return `#${chunkId}`;
                    return `#${chunkId} r${span.startRow}-${span.startRow + span.rows - 1} c${span.startCol}-${span.startCol + span.cols - 1} (${span.cells} cells)`;
                  };
                  return (
                    <p key={`chunks-${row.fieldId}`}>
                      <span className="font-mono">{row.fieldId}</span>{' '}
                      {dirtyIds.length === 0
                        ? 'dirty: none'
                        : `dirty: ${dirtyIds.slice(0, 16).map(describe).join(' · ')}${dirtyIds.length > 16 ? ` · +${dirtyIds.length - 16} more` : ''}`}
                      {closedIds.length === 0
                        ? ' · closed: none'
                        : ` · closed: ${closedIds.slice(0, 16).map(describe).join(' · ')}${closedIds.length > 16 ? ` · +${closedIds.length - 16} more` : ''}`}
                    </p>
                  );
                })}
              </div>
            ) : null}
            {rows.some((row) => row.dayClose !== undefined) ? (
              rows.map((row) => {
                const receipt = row.dayClose;
                if (receipt === undefined) return null;
                return (
                  <div key={`receipt-${row.fieldId}`} className="space-y-0.5">
                    <p className="text-muted-foreground">
                      <span className="font-mono">{row.fieldId}</span> channel
                      means:{' '}
                      {receipt.channels
                        .map(
                          (channel) =>
                            `${channel.id} ${channel.mean.toFixed(2)}`,
                        )
                        .join(' · ')}
                      {channels.size === 0
                        ? ' · weights not reported'
                        : ` · weights ${[...channels.values()]
                            .map(
                              (channel) =>
                                `${channel.id} ${Math.round(channel.weight * 100)}%`,
                            )
                            .join(' · ')}`}
                    </p>
                    <p
                      className={
                        receipt.thermalFallbackCells > 0
                          ? 'text-warning'
                          : 'text-muted-foreground'
                      }
                    >
                      {receipt.zeroGdd
                        ? 'No growing degree days today. Quality uses the unweighted thermal average, so it stays finite.'
                        : receipt.thermalFallbackCells > 0
                          ? `Thermal fallback used on ${receipt.thermalFallbackCells} of ${receipt.cellsClosed} closed cells (no GDD).`
                          : `Thermal channel closed from GDD-weighted samples (GDD weight ${receipt.gddWeight.toFixed(2)}).`}
                    </p>
                    <table className="w-full text-[10px]">
                      <caption className="text-left text-muted-foreground">
                        Cell inspector ·{' '}
                        {receipt.cellsClosed.toLocaleString('en-US')} cell(s)
                        closed, {receipt.sampledCells.length} sampled
                      </caption>
                      <thead className="uppercase tracking-wide text-muted-foreground">
                        <tr>
                          <th scope="col" className="px-1 text-left">
                            Cell
                          </th>
                          {receipt.channels.map((channel) => (
                            <th
                              key={channel.id}
                              scope="col"
                              className="px-1 text-right"
                            >
                              {channel.id}
                            </th>
                          ))}
                          <th scope="col" className="px-1 text-right">
                            Quality
                          </th>
                          <th scope="col" className="px-1 text-left">
                            Thermal
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {receipt.sampledCells.map((cell) => (
                          <tr key={cell.cellIndex} className="border-t">
                            <td className="px-1 font-mono">{cell.cellIndex}</td>
                            {receipt.channels.map((channel) => {
                              const value = cell.channels[channel.id];
                              return (
                                <td
                                  key={channel.id}
                                  className="px-1 text-right tabular-nums"
                                >
                                  {value === undefined ? '—' : value.toFixed(2)}
                                </td>
                              );
                            })}
                            <td className="px-1 text-right tabular-nums">
                              {cell.qDay.toFixed(2)}
                            </td>
                            <td className="px-1">
                              {cell.thermalFallback ? (
                                <Badge variant="outline">fallback</Badge>
                              ) : (
                                'GDD'
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <p className="text-muted-foreground">
                      Quality is the product of each channel mean raised to its
                      weight, not an arithmetic blend.
                    </p>
                  </div>
                );
              })
            ) : (
              <>
                <p className="text-muted-foreground">
                  Channel means: no close receipt yet - they are published after
                  the first Night close.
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
                  Zero-GDD fallback: not reported until a Night close publishes
                  it.
                </p>
              </>
            )}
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
                <ul className="grid grid-cols-1 gap-x-3 sm:grid-cols-2">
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
                          title={`${name} - display only; this does not change the farm`}
                          className={`truncate text-left underline-offset-2 ${
                            shownLayer === name ? 'font-semibold underline' : ''
                          }`}
                          onClick={() =>
                            setShownLayer((current) =>
                              current === name ? null : name,
                            )
                          }
                        >
                          {layerLabel(name)}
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
              {spatial?.liveChecksum === undefined ? (
                'Live checksum: not reported.'
              ) : (
                <span title={spatial.liveChecksum}>
                  {`Live checksum ${shortHash(spatial.liveChecksum)} covers ${
                    spatial.checksumCovers ??
                    `all ${spatial.namedLayers ?? '?'} named layers and channels`
                  }.`}
                </span>
              )}
              {spatial?.estimateLayers === undefined
                ? ''
                : ` The memory estimate counts ${spatial.estimateLayers} arrays for ${spatial.namedLayers ?? '?'} named layers and channels - the rest are the two tick weights, qDay and the two thermal fallback arrays (a deliberate divergence, not an error).`}
            </p>
            {selected?.estimateMB === undefined ? null : (
              <p className="text-muted-foreground">
                {selected.fieldId} memory estimate: {selected.estimateMB} MB
                {selected.maxGridMB === undefined
                  ? ''
                  : ` of ${selected.maxGridMB} MB ceiling`}{' '}
                at{' '}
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
