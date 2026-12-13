import type { TurnContext } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { shortHash } from '@/lib/format';
import type { DeskProps } from './desk-types';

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
      label: 'Grid world',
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
 * Grid drawer on the Field desk: world identity, roll-up cache, and one row
 * per field with cell size, raster size, LOD state and settled quality. The
 * per-zone gauge shows the acreage-weighted Night mean; strips, memory
 * estimate and snapshot layers stay in `get_grid_status`.
 */
export function GridTelemetryBoard({
  context,
  actions,
  onOpenAction,
}: Pick<DeskProps, 'context' | 'actions' | 'onOpenAction'>) {
  const rows = gridFieldRows(context);
  const identity = worldIdentityRows(context);
  if (rows.length === 0 && identity.length === 0) return null;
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
        <p className="text-[11px] text-muted-foreground">
          Zone strips, headland rows, memory estimate and snapshot layers are
          not projected here; open get_grid_status for them. Checkpoints need a
          run store attached.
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
