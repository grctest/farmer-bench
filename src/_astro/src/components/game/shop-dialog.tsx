import { type FocusEvent, useState } from 'react';
import {
  List,
  type ListImperativeAPI,
  type RowComponentProps,
  useDynamicRowHeight,
  useListRef,
} from 'react-window';
import { isDefined } from 'remeda';
import type { TurnContext } from '@/api/types.ts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { money, titleCase } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Farm shop dialog]]
type ShopTab =
  | 'seeds'
  | 'inputs'
  | 'animals'
  | 'equipment'
  | 'processing'
  | 'people';

const TABS: readonly ShopTab[] = [
  'seeds',
  'inputs',
  'animals',
  'equipment',
  'processing',
  'people',
];

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function pick(
  value: Record<string, unknown>,
  keys: string[],
): string | undefined {
  for (const key of keys) {
    const entry = value[key];
    if (typeof entry === 'string' && entry.length > 0) return entry;
  }
  return undefined;
}

type ShopProduct = {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly unit?: string;
  readonly priceCents?: number;
  readonly stockQuantity?: number;
};

type ProductShockView = NonNullable<
  NonNullable<NonNullable<TurnContext['desks']>['market']>['supplyShocks']
>[number];

type DealerMachine = NonNullable<
  NonNullable<NonNullable<TurnContext['desks']>['equipment']>['dealerMachines']
>[number];

type ProductRowProps = {
  products: readonly ShopProduct[];
  shocks?: readonly ProductShockView[];
  onOrder: (productId: string) => void;
};

function ProductRow({
  index,
  products,
  shocks,
  onOrder,
  style,
  ariaAttributes,
}: RowComponentProps<ProductRowProps>) {
  const product = products[index];
  if (product === undefined) return null;
  const category = product.category.toLowerCase();
  const productShocks = (shocks ?? []).filter(
    (shock) =>
      shock.affectedProductIds?.includes(product.id) === true ||
      shock.affectedProductCategories?.some(
        (entry) => entry.toLowerCase() === category,
      ) === true ||
      shock.category.toLowerCase() === category,
  );
  return (
    <li
      {...ariaAttributes}
      style={style}
      title={product.id}
      className={`flex flex-wrap items-center gap-2 px-3 py-2 text-sm ${
        index === products.length - 1 ? '' : 'border-b'
      }`}
    >
      <div>
        <p className="font-medium">{product.name}</p>
        <p className="text-xs text-muted-foreground">
          {product.category}
          {product.priceCents === undefined
            ? ''
            : ` · ${money(product.priceCents)}${product.unit === undefined ? '' : `/${product.unit}`}`}
          {product.stockQuantity === undefined
            ? ''
            : ` · on farm ${product.stockQuantity}${product.unit === undefined ? '' : ` ${product.unit}`}`}
        </p>
        {productShocks.length === 0 ? null : (
          <p className="text-xs text-destructive">
            Supply shock:{' '}
            {productShocks
              .map(
                (shock) =>
                  `${shock.category}${shock.priceMultiplier === undefined ? '' : ` ×${shock.priceMultiplier}`}`,
              )
              .join(', ')}
          </p>
        )}
      </div>
      <Button
        size="sm"
        variant="outline"
        className="ml-auto"
        onClick={() => onOrder(product.id)}
      >
        Order
      </Button>
    </li>
  );
}

function productKey(index: number, data: ProductRowProps): string {
  return data.products[index]?.id ?? String(index);
}

type DealerRowProps = {
  machines: readonly DealerMachine[];
  ownedMachineIds: ReadonlySet<string>;
  dealerId: string | undefined;
  onToggle: (machineId: string) => void;
};

function DealerRow({
  index,
  machines,
  ownedMachineIds,
  dealerId,
  onToggle,
  style,
  ariaAttributes,
}: RowComponentProps<DealerRowProps>) {
  const machine = machines[index];
  if (machine === undefined) return null;
  const active = machine.id === dealerId;
  const owned = ownedMachineIds.has(machine.id);
  return (
    <li {...ariaAttributes} style={style} className="pb-1">
      <div
        className={`rounded border p-2 text-sm ${
          active ? 'border-primary/50 bg-muted' : ''
        }`}
      >
        <button
          type="button"
          aria-pressed={active}
          onClick={() => onToggle(machine.id)}
          className="flex w-full flex-wrap items-baseline gap-2 text-left"
        >
          <span className="font-medium">{machine.name}</span>
          {owned ? (
            <span
              className="rounded border px-1 text-[10px] uppercase text-muted-foreground"
              title="Already owned by the farm"
            >
              Owned
            </span>
          ) : null}
          <span
            className="rounded border px-1 text-[10px] uppercase"
            title="Tier gate for this machine"
          >
            {/^T\d+$/i.test(machine.tier)
              ? `Tier ${machine.tier.slice(1)}`
              : machine.tier}
          </span>
          {machine.powerHp === undefined ? null : (
            <span className="text-xs tabular-nums">{machine.powerHp} hp</span>
          )}
          {machine.workingWidthM === undefined ? null : (
            <span className="text-xs tabular-nums">
              {machine.workingWidthM} m
            </span>
          )}
          <span className="ml-auto tabular-nums">
            {money(machine.purchasePriceCents)}
          </span>
        </button>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
          <span>new {money(machine.purchasePriceCents)}</span>
          {machine.usedPriceCents === undefined ? null : (
            <span>
              used {money(machine.usedPriceCents)}
              {machine.usedCondition === undefined
                ? ''
                : ` · ${machine.usedCondition}% condition`}
              {machine.usedEngineHours === undefined
                ? ''
                : ` · ${machine.usedEngineHours} h`}
            </span>
          )}
          {machine.leaseCentsPerMonth === undefined ? null : (
            <span>
              lease {money(machine.leaseCentsPerMonth)}/mo
              {machine.leaseTermMonths === undefined
                ? ''
                : ` · ${machine.leaseTermMonths} mo`}
            </span>
          )}
          {machine.requiredPowerHp === undefined ? null : (
            <span>needs {machine.requiredPowerHp} hp</span>
          )}
          {machine.acresPerHour === undefined ? null : (
            <span>{machine.acresPerHour} ac/h</span>
          )}
          {machine.fuelLPerHour === undefined ? null : (
            <span>{machine.fuelLPerHour} L/h</span>
          )}
          <span>
            {machine.leadTimeDays === 0
              ? 'available now'
              : `${machine.leadTimeDays} day lead`}
          </span>
        </div>
        {machine.capabilities.length === 0 ? null : (
          <p className="mt-0.5 text-xs text-muted-foreground">
            Works: {machine.capabilities.map(titleCase).join(', ')}
          </p>
        )}
        {machine.cropScope.length === 0 ? null : (
          <p className="text-xs text-muted-foreground">
            Crops: {machine.cropScope.map(titleCase).join(', ')}
          </p>
        )}
      </div>
    </li>
  );
}

function dealerKey(index: number, data: DealerRowProps): string {
  return data.machines[index]?.id ?? String(index);
}

function keepFocusedRowVisible(listRef: {
  readonly current: ListImperativeAPI | null;
}): (event: FocusEvent<HTMLElement>) => void {
  return (event) => {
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
}

export function ShopDialog({
  open,
  context,
  orderProductKey,
  onChoose,
  onOpenDesk,
  onClose,
}: {
  open: boolean;
  context: TurnContext | undefined;
  orderProductKey: string;
  onChoose: (actionId: string, prefill?: Record<string, unknown>) => void;
  onOpenDesk?: (desk: string) => void;
  onClose: () => void;
}) {
  const dialogRef = useFocusTrap<HTMLDivElement>(open);
  const [tab, setTab] = useState<ShopTab>('seeds');
  const [query, setQuery] = useState('');
  const [dealerId, setDealerId] = useState<string | undefined>();
  const productListRef = useListRef(null);
  const dealerListRef = useListRef(null);
  const productRowHeight = useDynamicRowHeight({
    defaultRowHeight: 64,
    key: `${tab}:${query.trim().toLowerCase()}`,
  });
  const dealerRowHeight = useDynamicRowHeight({
    defaultRowHeight: 104,
    key: `dealer:${query.trim().toLowerCase()}`,
  });
  if (!open || context === undefined) return null;

  const products = context.products.map(asRecord).flatMap((record) => {
    const id = pick(record, ['productId', 'product_id', 'id']);
    if (id === undefined) return [];
    const unit = pick(record, ['unit']);
    const price = record['basePriceCents'];
    const stock = record['stockQuantity'];
    return [
      {
        id,
        name: pick(record, ['name', 'label']) ?? 'Product',
        category: pick(record, ['category']) ?? 'input',
        ...(unit === undefined ? {} : { unit }),
        ...(typeof price === 'number' ? { priceCents: price } : {}),
        ...(typeof stock === 'number' ? { stockQuantity: stock } : {}),
      },
    ];
  });
  const seeds = products.filter((product) =>
    product.category.toLowerCase().includes('seed'),
  );
  const inputCategories = new Set([
    'fertilizer',
    'soil_amendment',
    'fuel',
    'utility',
    'bee_supply',
    'crop_protection',
    'feed',
    'bedding',
    'housing',
  ]);
  const needle = query.trim().toLowerCase();
  const shown = (
    tab === 'seeds'
      ? seeds
      : tab === 'inputs'
        ? products.filter((product) =>
            inputCategories.has(product.category.toLowerCase()),
          )
        : products
  ).filter(
    (product) =>
      needle.length === 0 ||
      product.name.toLowerCase().includes(needle) ||
      product.id.toLowerCase().includes(needle),
  );
  const dealer = context.desks?.equipment?.dealerMachines ?? [];
  const ownedMachineIds = new Set(
    (context.machines ?? [])
      .map((machine) => machine.machineId)
      .filter((id): id is string => typeof id === 'string'),
  );
  const dealerNeedle = query.trim().toLowerCase();
  const shownDealer = dealer.filter(
    (machine) =>
      dealerNeedle.length === 0 ||
      machine.name.toLowerCase().includes(dealerNeedle) ||
      machine.id.toLowerCase().includes(dealerNeedle) ||
      machine.kind.toLowerCase().includes(dealerNeedle),
  );
  const compared = dealer.find((machine) => machine.id === dealerId);
  const cashCents = context.finance.cashCents;

  return (
    <div className="fixed inset-0 z-50 bg-black/30 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Farm shop"
        className="mx-auto mt-12 w-full max-w-2xl rounded-xl border bg-background p-4 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Farm shop</h2>
            <p className="text-sm text-muted-foreground">
              Cash {money(context.finance.cashCents)} · delivery follows each
              machine's lead time
            </p>
            <p className="text-[11px] text-muted-foreground">
              What it does: adds the item to the farm. What it does not do:
              machinery is not usable until delivered, seeds only plant seed,
              and inputs are consumed by operations — none of them sell.
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>

        <div className="mt-3 flex flex-wrap gap-1">
          {TABS.map((entry) => (
            <button
              key={entry}
              type="button"
              onClick={() => setTab(entry)}
              className={`rounded border px-2 py-1 text-xs capitalize ${
                tab === entry
                  ? 'bg-foreground text-background'
                  : 'hover:bg-muted'
              }`}
            >
              {entry}
            </button>
          ))}
        </div>

        {tab === 'animals' ? (
          <div className="mt-4 space-y-2">
            {(context.livestock ?? []).length === 0 ? (
              <Button onClick={() => onChoose('buy-livestock')}>
                Buy livestock
              </Button>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {(context.livestock ?? []).map((species) => (
                  <div
                    key={species.speciesId}
                    className="space-y-1 rounded border p-2 text-sm"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-medium">{species.name}</p>
                      {species.purchasePriceCentsPerHead ===
                      undefined ? null : (
                        <span className="tabular-nums">
                          {money(species.purchasePriceCentsPerHead)}/head
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {[species.housing, species.cycle, species.units]
                        .filter(isDefined)
                        .join(' · ')}
                    </p>
                    {species.products.length === 0 ? null : (
                      <p className="text-xs text-muted-foreground">
                        Products: {species.products.join(', ')}
                      </p>
                    )}
                    {species.speciesId === 'bees' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onChoose('manage-bees')}
                      >
                        Manage bees in the Apiary desk
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() =>
                          onChoose('buy-livestock', {
                            species: species.speciesId,
                            ...(species.starterHead === undefined
                              ? {}
                              : { head: species.starterHead }),
                          })
                        }
                      >
                        Buy {species.name}
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
            <p className="text-sm text-muted-foreground">
              Species, head count, housing, and cost preview open in the
              purchase form.
            </p>
          </div>
        ) : tab === 'equipment' ? (
          <div className="mt-4 space-y-2">
            {dealer.length === 0 ? (
              <>
                <Button onClick={() => onChoose('buy-machine')}>
                  Buy machinery
                </Button>
                <p className="text-sm text-muted-foreground">
                  The dealer catalog is not published in this session; the
                  purchase form still lists what the server offers.
                </p>
              </>
            ) : (
              <>
                <Input
                  aria-label="Search dealer machinery"
                  placeholder="Search machinery by name, kind or id"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                <List
                  tagName="ul"
                  style={{ maxHeight: 288 }}
                  rowCount={shownDealer.length}
                  rowHeight={dealerRowHeight}
                  rowComponent={DealerRow}
                  rowProps={{
                    machines: shownDealer,
                    ownedMachineIds,
                    dealerId,
                    onToggle: (machineId) =>
                      setDealerId((current) =>
                        current === machineId ? undefined : machineId,
                      ),
                  }}
                  rowKey={dealerKey}
                  defaultHeight={288}
                  overscanCount={4}
                  listRef={dealerListRef}
                  onFocus={keepFocusedRowVisible(dealerListRef)}
                >
                  {shownDealer.length === 0 ? (
                    <li className="px-3 py-4 text-center text-sm text-muted-foreground">
                      No dealer machine matches.
                    </li>
                  ) : null}
                </List>
                {compared === undefined ? (
                  <p className="text-xs text-muted-foreground">
                    Pick a machine to compare buying new, buying used and
                    leasing.
                  </p>
                ) : (
                  <div className="space-y-1 rounded border p-2 text-xs">
                    <p className="font-medium">{compared.name} - compare</p>
                    <table className="w-full tabular-nums">
                      <thead>
                        <tr className="border-b text-left text-muted-foreground">
                          <th scope="col" className="py-0.5 font-medium">
                            Option
                          </th>
                          <th
                            scope="col"
                            className="py-0.5 text-right font-medium"
                          >
                            Price
                          </th>
                          <th
                            scope="col"
                            className="py-0.5 text-right font-medium"
                          >
                            Delivery
                          </th>
                          <th
                            scope="col"
                            className="py-0.5 text-right font-medium"
                          >
                            Cash after
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="border-b border-border/50">
                          <th
                            scope="row"
                            className="py-0.5 text-left font-normal"
                          >
                            Buy new
                          </th>
                          <td className="py-0.5 text-right">
                            {money(compared.purchasePriceCents)}
                          </td>
                          <td className="py-0.5 text-right">
                            {compared.leadTimeDays === 0
                              ? 'now'
                              : `${compared.leadTimeDays} d`}
                          </td>
                          <td className="py-0.5 text-right">
                            {money(cashCents - compared.purchasePriceCents)}
                          </td>
                        </tr>
                        {compared.usedPriceCents === undefined ? null : (
                          <tr className="border-b border-border/50">
                            <th
                              scope="row"
                              className="py-0.5 text-left font-normal"
                            >
                              {`Buy used${
                                compared.usedCondition === undefined &&
                                compared.usedEngineHours === undefined
                                  ? ''
                                  : ` (${[
                                      compared.usedCondition === undefined
                                        ? null
                                        : `${compared.usedCondition}% condition`,
                                      compared.usedEngineHours === undefined
                                        ? null
                                        : `${compared.usedEngineHours} h`,
                                    ]
                                      .filter((part) => part !== null)
                                      .join(', ')})`
                              }`}
                            </th>
                            <td className="py-0.5 text-right">
                              {money(compared.usedPriceCents)}
                            </td>
                            <td className="py-0.5 text-right">
                              {compared.leadTimeDays === 0
                                ? 'now'
                                : `${compared.leadTimeDays} d`}
                            </td>
                            <td className="py-0.5 text-right">
                              {money(cashCents - compared.usedPriceCents)}
                            </td>
                          </tr>
                        )}
                        {compared.leaseCentsPerMonth === undefined ? null : (
                          <tr>
                            <th
                              scope="row"
                              className="py-0.5 text-left font-normal"
                            >
                              {`Lease${
                                compared.leaseTermMonths === undefined
                                  ? ''
                                  : ` (${compared.leaseTermMonths} mo)`
                              }`}
                            </th>
                            <td className="py-0.5 text-right">
                              {money(compared.leaseCentsPerMonth)}/mo
                            </td>
                            <td className="py-0.5 text-right">
                              {compared.leadTimeDays === 0
                                ? 'now'
                                : `${compared.leadTimeDays} d`}
                            </td>
                            <td className="py-0.5 text-right">monthly</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                    <p className="text-muted-foreground">
                      Cash after is before financing; NAV impact settles in the
                      engine purchase preview, not on this sheet.
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        size="sm"
                        onClick={() =>
                          onChoose('buy-machine', {
                            equipmentId: compared.id,
                          })
                        }
                      >
                        Buy new
                      </Button>
                      {compared.usedPriceCents === undefined ? null : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            onChoose('buy-machine', {
                              equipmentId: compared.id,
                              used: true,
                            })
                          }
                        >
                          Buy used
                        </Button>
                      )}
                      {compared.leaseCentsPerMonth === undefined ? null : (
                        <span className="self-center text-muted-foreground">
                          Lease opens in the machinery specialist form.
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        ) : tab === 'processing' ? (
          <div className="mt-4 space-y-2">
            {(() => {
              const valueAdded = context.desks?.valueAdded;
              if (valueAdded === undefined) {
                return (
                  <p className="text-sm text-muted-foreground">
                    Processing line profiles are awaiting the server projection.
                  </p>
                );
              }
              return (
                <>
                  <p className="text-xs text-muted-foreground">
                    {valueAdded.lineCount} of {valueAdded.maxLines} processing
                    lines built. Built lines appear in Holdings -&gt; Processing
                    lines and in the Processing desk.
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {valueAdded.lineCatalog.map((line) => {
                      const grossPerDayCents = Math.round(
                        line.capacityKgPerDay *
                          line.yieldRatio *
                          line.salePriceCentsPerKg,
                      );
                      const paybackDays =
                        grossPerDayCents > 0
                          ? Math.ceil(line.capitalCents / grossPerDayCents)
                          : undefined;
                      const affordable = cashCents >= line.capitalCents;
                      return (
                        <div
                          key={line.kind}
                          className="space-y-1 rounded border p-2 text-sm"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <p className="font-medium">{line.label}</p>
                            <span className="tabular-nums">
                              {money(line.capitalCents)}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {line.capacityKgPerDay} kg/day ·{' '}
                            {Math.round(line.yieldRatio * 100)}% yield ·{' '}
                            {line.shelfLifeDays}-day shelf · sells near{' '}
                            {money(line.salePriceCentsPerKg)}/kg
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Turns {line.inputProductId} into{' '}
                            {line.kind.replace(/_/g, ' ')}.
                          </p>
                          {paybackDays === undefined ? null : (
                            <p className="text-xs text-muted-foreground">
                              Payback at full capacity: ~{paybackDays} days
                              (estimate, before labour, energy and grade)
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground">
                            Cash {money(cashCents)} -&gt;{' '}
                            {money(cashCents - line.capitalCents)} · this cannot
                            be undone quickly.
                          </p>
                          <Button
                            size="sm"
                            disabled={!affordable}
                            onClick={() =>
                              onChoose('build-processing-line', {
                                lineKind: line.kind,
                              })
                            }
                          >
                            {affordable
                              ? `Build ${line.label}`
                              : 'Not enough cash'}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </div>
        ) : tab === 'people' ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => onChoose('hire-worker')}>
              Hire a worker
            </Button>
            <Button
              variant="outline"
              onClick={() => onChoose('manage-workforce')}
            >
              Manage the crew
            </Button>
            <Button variant="outline" onClick={() => onChoose('train-worker')}>
              Train a worker
            </Button>
          </div>
        ) : (
          <>
            <Input
              className="mt-3"
              aria-label="Search products"
              placeholder="Search products"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <List
              tagName="ul"
              className="mt-2 rounded border"
              style={{ maxHeight: 320 }}
              rowCount={shown.length}
              rowHeight={productRowHeight}
              rowComponent={ProductRow}
              rowProps={{
                products: shown,
                ...(context.desks?.market?.supplyShocks === undefined
                  ? {}
                  : { shocks: context.desks.market.supplyShocks }),
                onOrder: (productId) =>
                  onChoose('order-input', { [orderProductKey]: productId }),
              }}
              rowKey={productKey}
              defaultHeight={320}
              overscanCount={4}
              listRef={productListRef}
              onFocus={keepFocusedRowVisible(productListRef)}
            >
              {shown.length === 0 ? (
                <li className="px-3 py-6 text-center text-sm text-muted-foreground">
                  No matching products.
                </li>
              ) : null}
            </List>
          </>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded border p-2 text-xs">
          <span className="font-medium">Enterprise coverage</span>
          <span className="text-muted-foreground">
            {context.desks?.domainCoverage === undefined
              ? 'The capability report lists which enterprises this farm can run.'
              : `${context.desks.domainCoverage.activeCount} active of ${context.desks.domainCoverage.rows.length} enterprise rows in the capability report.`}
          </span>
          {onOpenDesk === undefined ? null : (
            <Button
              size="sm"
              variant="outline"
              className="ml-auto"
              onClick={() => onOpenDesk('integrity')}
            >
              Open the Integrity desk
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
