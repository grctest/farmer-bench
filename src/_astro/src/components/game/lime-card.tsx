import type { MachineView } from '@/api/types.ts';
import { MetricGauge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { asRecord } from '@/game/format.ts';
import { fieldEntityLabel } from '@/game/entity-label';
import type { GameActionView } from '@/game/types';
import { money } from '@/lib/format';
import type { DeskProps } from './desk-types';

// @lat: [[web-client#Web client#Components#Lime card]]
type BadgeVariant = 'default' | 'secondary' | 'destructive' | 'outline';

export interface LimeFieldRow {
  readonly fieldId: string;
  readonly acres: number;
  readonly ph?: number;
  readonly targetPh?: number;
  readonly bandMin?: number;
  readonly bandMax?: number;
  readonly status?: 'acidic' | 'in-band' | 'at-ceiling';
  readonly tonsPerAcre?: number;
  readonly totalTons?: number;
  readonly expectedPh?: number;
  readonly expectedPhDelta?: number;
  readonly stale: boolean;
  readonly limeStatus?: string;
  readonly limeAgeSeasons?: number;
  readonly staleReason?: string;
}

export interface LimePrice {
  readonly productId: string;
  readonly priceCents: number;
  readonly unit?: string;
}

/** The shop price for the lime product, when the product shelf publishes it. */
export function limeShopPrice(
  products: readonly unknown[] | undefined,
): LimePrice | undefined {
  for (const raw of products ?? []) {
    const product = asRecord(raw);
    const productId = product['productId'];
    const name = product['name'];
    const price = product['basePriceCents'];
    if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) {
      continue;
    }
    const isLime =
      (typeof productId === 'string' && /lime/i.test(productId)) ||
      (typeof name === 'string' && /lime/i.test(name));
    if (!isLime) continue;
    return {
      productId: typeof productId === 'string' ? productId : 'lime',
      priceCents: price,
      ...(typeof product['unit'] === 'string'
        ? { unit: product['unit'] }
        : {}),
    };
  }
  return undefined;
}

export interface LimeScaleBar {
  readonly label: string;
  readonly value?: number;
  /** Position on the pH scale, 0..100. */
  readonly pct?: number;
}

/** Ceiling-versus-target pH scale bars for one field's lime row. */
export function limeScaleBars(row: LimeFieldRow): readonly LimeScaleBar[] {
  const scale = Math.max(14, row.bandMax ?? 0, row.targetPh ?? 0, row.ph ?? 0);
  const pct = (value: number | undefined): number | undefined =>
    value === undefined
      ? undefined
      : Math.round(Math.min(1, Math.max(0, value / scale)) * 100);
  return [
    { label: 'pH now', value: row.ph, pct: pct(row.ph) },
    { label: 'Target', value: row.targetPh, pct: pct(row.targetPh) },
    { label: 'Ceiling', value: row.bandMax, pct: pct(row.bandMax) },
  ];
}

export interface LimeSpreaderRow {
  readonly machineId: string;
  readonly name: string;
  readonly hasKit: boolean;
  readonly attachedTo?: string;
  readonly calibration: readonly {
    readonly kind: string;
    readonly overdue: boolean;
  }[];
}

function numberOf(
  record: Record<string, unknown>,
  key: string,
): number | undefined {
  const value = record[key];
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

/** Per-field lime rows read from the engine's published lime advisory. */
export function limeFieldRows(fields: readonly unknown[]): LimeFieldRow[] {
  return fields.flatMap((raw) => {
    const record = asRecord(raw);
    const fieldId = record['fieldId'] ?? record['field_id'] ?? record['id'];
    if (typeof fieldId !== 'string') return [];
    const advice = asRecord(record['limeAdvice']);
    const band = asRecord(advice['optimalBand']);
    const ph = numberOf(advice, 'ph') ?? numberOf(record, 'ph');
    const targetPh = numberOf(advice, 'targetPh');
    const bandMin = numberOf(band, 'min');
    const bandMax = numberOf(band, 'max');
    const status = advice['status'];
    const tonsPerAcre = numberOf(advice, 'tonsPerAcre');
    const totalTons = numberOf(advice, 'totalTons');
    const expectedPh = numberOf(advice, 'expectedPh');
    const expectedPhDelta = numberOf(advice, 'expectedPhDelta');
    const limeStatus = record['limeStatus'];
    const lime = asRecord(record['lime']);
    const limeAgeSeasons = numberOf(lime, 'seasonsSinceApplication');
    const staleReason =
      typeof lime['reason'] === 'string' ? lime['reason'] : undefined;
    return [
      {
        fieldId,
        acres: numberOf(record, 'acres') ?? 0,
        ...(ph === undefined ? {} : { ph }),
        ...(targetPh === undefined ? {} : { targetPh }),
        ...(bandMin === undefined ? {} : { bandMin }),
        ...(bandMax === undefined ? {} : { bandMax }),
        ...(status === 'acidic' ||
        status === 'in-band' ||
        status === 'at-ceiling'
          ? { status }
          : {}),
        ...(tonsPerAcre === undefined ? {} : { tonsPerAcre }),
        ...(totalTons === undefined ? {} : { totalTons }),
        ...(expectedPh === undefined ? {} : { expectedPh }),
        ...(expectedPhDelta === undefined ? {} : { expectedPhDelta }),
        stale: record['limeStale'] === true,
        ...(typeof limeStatus === 'string' ? { limeStatus } : {}),
        ...(limeAgeSeasons === undefined
          ? {}
          : { limeAgeSeasons }),
        ...(staleReason === undefined ? {} : { staleReason }),
      },
    ];
  });
}

/** Spreader rows with their lime kit, attachment and calibration stamps. */
export function limeSpreaderRows(
  machines: readonly MachineView[],
): LimeSpreaderRow[] {
  const nameById = new Map(
    machines.map((machine) => [machine.machineId, machine.name] as const),
  );
  return machines.map((machine) => {
    const attachedTo =
      machine.attachmentId === undefined
        ? undefined
        : nameById.get(machine.attachmentId);
    return {
      machineId: machine.machineId,
      name: machine.name,
      hasKit: machine.installedOptions?.includes('lime_spreader_kit') === true,
      ...(attachedTo === undefined ? {} : { attachedTo }),
      calibration: (machine.calibration ?? []).map((row) => ({
        kind: row.kind,
        overdue: row.overdue === true,
      })),
    };
  });
}

/** Convert a published inventory unit to lime tons; unknown units contribute 0. */
function limeTonsIn(unit: unknown, quantity: number): number {
  const normalized = typeof unit === 'string' ? unit.trim().toLowerCase() : '';
  if (['t', 'ton', 'tons', 'tonne', 'tonnes'].includes(normalized)) {
    return quantity;
  }
  if (['kg', 'kgs', 'kilogram', 'kilograms'].includes(normalized)) {
    return quantity / 1000;
  }
  if (['lb', 'lbs', 'pound', 'pounds'].includes(normalized)) {
    return quantity / 2000;
  }
  return 0;
}

function isLimeProduct(record: Record<string, unknown>): boolean {
  const id = record['productId'] ?? record['product'] ?? record['name'];
  return typeof id === 'string' && /lime/i.test(id);
}

/** Lime tons on hand from the bounded inventory projection. */
export function limeTonsOnHand(inventory: readonly unknown[]): number {
  let tons = 0;
  for (const raw of inventory) {
    const record = asRecord(raw);
    if (!isLimeProduct(record)) continue;
    const quantity = numberOf(record, 'quantity');
    if (quantity === undefined) continue;
    tons += limeTonsIn(record['unit'], quantity);
  }
  return Math.round(tons * 1000) / 1000;
}

/** Plain verdict for a field's pH against the engine's target band. */
export function limeVerdict(row: LimeFieldRow): {
  readonly label: string;
  readonly variant: BadgeVariant;
} {
  if (row.ph === undefined) {
    return { label: 'No pH reported - run a soil test', variant: 'outline' };
  }
  if (
    row.status === 'at-ceiling' ||
    (row.bandMax !== undefined && row.ph >= row.bandMax)
  ) {
    return { label: 'At ceiling - cannot lime', variant: 'destructive' };
  }
  if (
    row.status === 'in-band' ||
    (row.bandMin !== undefined && row.ph >= row.bandMin)
  ) {
    return { label: 'In band - lime is unlikely to pay', variant: 'secondary' };
  }
  return { label: 'Acidic - lime will help', variant: 'default' };
}

/** Field, rate and spreader prefill for the guided lime action. */
export function limePrefill(
  action: GameActionView,
  row: LimeFieldRow,
  spreaderId?: string,
): Record<string, unknown> {
  const prefill: Record<string, unknown> = {};
  const fieldKey = action.propertyKeys.find((key) =>
    /^field(_id|Id)?$/.test(key),
  );
  if (fieldKey !== undefined) prefill[fieldKey] = row.fieldId;
  const tonsKey = action.propertyKeys.find((key) => /tons/i.test(key));
  if (tonsKey !== undefined && row.tonsPerAcre !== undefined) {
    prefill[tonsKey] = row.tonsPerAcre;
  }
  const spreaderKey = action.propertyKeys.find((key) => /spreader/i.test(key));
  if (spreaderKey !== undefined && spreaderId !== undefined) {
    prefill[spreaderKey] = spreaderId;
  }
  return prefill;
}

/** Product and quantity prefill for the lime purchasing action. */
export function limeBuyPrefill(
  action: GameActionView,
): Record<string, unknown> {
  const prefill: Record<string, unknown> = {};
  const productKey =
    action.propertyKeys.find((key) => /^product$/i.test(key)) ??
    action.propertyKeys.find((key) => /product_?id$|^item$/i.test(key));
  if (productKey !== undefined) prefill[productKey] = 'lime';
  const quantityKey = action.propertyKeys.find((key) =>
    /^(quantity|qty)$/i.test(key),
  );
  if (quantityKey !== undefined) prefill[quantityKey] = 1;
  return prefill;
}

/** Machine and option prefill for the factory-option configure action. */
export function limeKitPrefill(
  action: GameActionView,
  machineId: string,
): Record<string, unknown> {
  const prefill: Record<string, unknown> = {};
  const machineKey = action.propertyKeys.find((key) => /machine/i.test(key));
  if (machineKey !== undefined) prefill[machineKey] = machineId;
  const optionsKey = action.propertyKeys.find((key) =>
    /^options?$|option_?ids?$/i.test(key),
  );
  if (optionsKey !== undefined) {
    prefill[optionsKey] = ['lime_spreader_kit'];
  }
  return prefill;
}

/** Lime decision card: pH verdict, engine recommendation and kit state. */
export function LimeCard({
  context,
  actions,
  onOpenAction,
}: Pick<DeskProps, 'context' | 'actions' | 'onOpenAction'>) {
  const rows = limeFieldRows(context.fields);
  if (rows.length === 0) return null;
  const spreaders = limeSpreaderRows(context.machines);
  const kitted = spreaders.filter((spreader) => spreader.hasKit);
  const tonsOnHand = limeTonsOnHand(context.inventory);
  const limePrice = limeShopPrice(context.products);
  const limeAction = actions.find((action) => action.toolName === 'apply_lime');
  const orderInputAction = actions.find(
    (action) => action.toolName === 'order_input',
  );
  const configureAction = actions.find((action) =>
    /configure_machine/.test(action.toolName),
  );
  const firstSpreader = spreaders[0];
  const acidic = rows
    .filter((row) => limeVerdict(row).label.startsWith('Acidic'))
    .sort((left, right) => (left.ph ?? 0) - (right.ph ?? 0));
  return (
    <Card>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-medium">Lime</h3>
          <Badge variant={kitted.length === 0 ? 'destructive' : 'secondary'}>
            {kitted.length === 0
              ? 'No lime kit installed'
              : `Lime kit · ${kitted.map((spreader) => spreader.name).join(', ')}`}
          </Badge>
          {kitted[0]?.attachedTo === undefined ? null : (
            <span className="text-[11px] text-muted-foreground">
              Tractor: {kitted[0].attachedTo}
            </span>
          )}
          {kitted.length > 0 && kitted[0]?.calibration.length === 0 ? (
            <span className="text-[11px] text-muted-foreground">
              No calibration stamp reported for the spreader.
            </span>
          ) : null}
          <Badge variant="outline">{tonsOnHand} t lime on hand</Badge>
          {orderInputAction === undefined ? null : (
            <Button
              size="xs"
              variant="outline"
              onClick={() =>
                onOpenAction(
                  orderInputAction.id,
                  limeBuyPrefill(orderInputAction),
                )
              }
            >
              Buy lime
            </Button>
          )}
        </div>
        <p className="text-[11px] text-muted-foreground">
          The spreader needs the lime kit to carry lime. Lime moves pH toward
          the target slowly; a surface pass credits less than incorporation.
        </p>
        {rows.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No field reports soil pH yet.
          </p>
        ) : (
          <ul className="space-y-2">
            {rows.map((row) => {
              const verdict = limeVerdict(row);
              const canSpread =
                limeAction?.available === true &&
                row.tonsPerAcre !== undefined &&
                row.tonsPerAcre > 0 &&
                kitted.length > 0 &&
                row.status !== 'at-ceiling';
              const spreadReason =
                kitted.length === 0
                  ? 'Add the lime kit to a spreader first'
                  : row.tonsPerAcre === undefined || row.tonsPerAcre <= 0
                    ? 'No lime rate is recommended for this field'
                    : row.status === 'at-ceiling'
                      ? 'Soil pH is already at the ceiling'
                      : limeAction?.reason;
              return (
                <li key={row.fieldId} className="space-y-1 rounded border p-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-medium">
                      {fieldEntityLabel({
                        fieldId: row.fieldId,
                        acres: row.acres,
                      })}
                    </span>
                    <Badge variant={verdict.variant}>{verdict.label}</Badge>
                    {row.stale ? (
                      <Badge variant="destructive">Lime stale</Badge>
                    ) : null}
                    {row.limeStatus === undefined ? null : (
                      <Badge variant="outline">
                        Lime {row.limeStatus.replace(/_/g, ' ')}
                      </Badge>
                    )}
                    {row.limeAgeSeasons === undefined ? null : (
                      <Badge
                        variant="outline"
                        title={row.staleReason?.replace(/_/g, ' ')}
                      >
                        Lime age {row.limeAgeSeasons} season
                        {row.limeAgeSeasons === 1 ? '' : 's'}
                      </Badge>
                    )}
                    {limeAction === undefined ? null : (
                      <Button
                        size="xs"
                        variant="outline"
                        className="ml-auto"
                        disabled={!canSpread}
                        title={spreadReason}
                        onClick={() =>
                          onOpenAction(
                            limeAction.id,
                            limePrefill(limeAction, row, kitted[0]?.machineId),
                          )
                        }
                      >
                        Spread lime
                      </Button>
                    )}
                  </div>
                  {canSpread || spreadReason === undefined ? null : (
                    <p className="text-[10px] text-muted-foreground">
                      {spreadReason}
                    </p>
                  )}
                  {row.ph === undefined ? null : (
                    <>
                      <MetricGauge
                        label={`pH · ${fieldEntityLabel({
                          fieldId: row.fieldId,
                          acres: row.acres,
                        })}`}
                        value={row.ph}
                        max={14}
                        unit=""
                        target={row.targetPh}
                        tone={
                          row.status === 'acidic'
                            ? 'warning'
                            : row.status === 'at-ceiling'
                              ? 'danger'
                              : 'success'
                        }
                      />
                      <div
                        role="img"
                        aria-label={`pH ${row.ph} against the target ${row.targetPh ?? 'not published'} and ceiling ${row.bandMax ?? 'not published'}`}
                        className="space-y-0.5"
                      >
                        {limeScaleBars(row).map((bar) => (
                          <div
                            key={bar.label}
                            className="flex items-center gap-1 text-[10px] text-muted-foreground"
                          >
                            <span className="w-12 shrink-0">{bar.label}</span>
                            <div className="h-1.5 flex-1 rounded bg-muted">
                              {bar.pct === undefined ? null : (
                                <div
                                  className="h-1.5 rounded bg-primary/70"
                                  style={{ width: `${bar.pct}%` }}
                                />
                              )}
                            </div>
                            <span className="w-10 text-right tabular-nums">
                              {bar.value === undefined ? 'n/a' : bar.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                  <p className="text-[11px] text-muted-foreground">
                    {row.tonsPerAcre === undefined
                      ? 'No lime rate recommended.'
                      : row.tonsPerAcre <= 0
                        ? 'No lime needed to reach the target.'
                        : `${row.tonsPerAcre} t/ac recommended${
                            row.totalTons === undefined
                              ? ''
                              : ` · ${row.totalTons} t over ${row.acres} ac`
                          }`}
                    {row.expectedPhDelta === undefined ||
                    row.ph === undefined ||
                    row.expectedPh === undefined
                      ? ''
                      : ` · pH ${row.ph} -> ${row.expectedPh} (forecast +${row.expectedPhDelta}, assuming incorporation)`}
                  </p>
                  {limePrice === undefined ||
                  row.totalTons === undefined ||
                  row.tonsPerAcre === undefined ||
                  row.tonsPerAcre <= 0 ? null : (
                    <p className="text-[11px] text-muted-foreground">
                      Cost preview: {row.totalTons} t ×{' '}
                      {money(limePrice.priceCents)}/
                      {limePrice.unit ?? 't'} ={' '}
                      {money(Math.round(row.totalTons * limePrice.priceCents))}{' '}
                      (estimate; the shop prices at order).
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {acidic.length === 0 ? null : (
          <p className="text-[11px] text-muted-foreground">
            Most acidic:{' '}
            {fieldEntityLabel({
              fieldId: acidic[0]?.fieldId ?? '',
              acres: acidic[0]?.acres,
            })}{' '}
            at pH {acidic[0]?.ph}.
          </p>
        )}
        {kitted.length > 0 ||
        firstSpreader === undefined ||
        configureAction === undefined ? null : (
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              onOpenAction(
                configureAction.id,
                limeKitPrefill(configureAction, firstSpreader.machineId),
              )
            }
          >
            Add lime kit to {firstSpreader.name}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
