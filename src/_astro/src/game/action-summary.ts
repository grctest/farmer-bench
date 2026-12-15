import type { TurnContext } from '@/api/types.ts';
import { money } from '@/lib/format';
import { argFamily } from './action-fields';
import type { GameActionView, GameChoice } from './types';

// @lat: [[operator-dashboard#Web client#Game logic#Action estimate summary]]
export interface ActionSummaryLine {
  readonly label: string;
  readonly value: string;
  readonly tone?: 'muted' | 'warning' | 'danger' | 'success';
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function pickString(
  record: Record<string, unknown>,
  keys: readonly string[],
): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

function pickNumber(
  record: Record<string, unknown>,
  keys: readonly string[],
): number | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return undefined;
}

/** First chosen value whose key belongs to the named argument family. */
function chosen(choice: GameChoice, family: string): unknown {
  for (const [key, value] of Object.entries(choice.values)) {
    if (argFamily(key) === family) return value;
  }
  return undefined;
}

function chosenTarget(choice: GameChoice): string | undefined {
  const value = choice.targetId;
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function chosenNumber(choice: GameChoice, family: string): number | undefined {
  const value = chosen(choice, family);
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function productRecord(
  context: TurnContext,
  productId: string,
): Record<string, unknown> | undefined {
  return context.products
    .map(asRecord)
    .find(
      (entry) =>
        pickString(entry, ['productId', 'product_id', 'id']) === productId,
    );
}

function orderLines(
  choice: GameChoice,
  context: TurnContext,
): ActionSummaryLine[] {
  const productId = chosen(choice, 'product');
  if (typeof productId !== 'string' || productId.length === 0) {
    return [
      {
        label: 'Product',
        value: 'Choose a product to see its price and stock.',
        tone: 'muted',
      },
    ];
  }
  const product = productRecord(context, productId);
  const name =
    product === undefined
      ? productId
      : (pickString(product, ['name', 'label']) ?? productId);
  const unit =
    product === undefined ? undefined : pickString(product, ['unit']);
  const price =
    product === undefined
      ? undefined
      : pickNumber(product, ['basePriceCents', 'priceCents']);
  const onHand =
    product === undefined
      ? undefined
      : pickNumber(product, ['stockQuantity', 'quantity']);
  const quantity = chosenNumber(choice, 'quantity') ?? 1;
  const pendingEntries = (context.pendingInputs ?? []).filter(
    (entry) => entry.productId === productId,
  );
  const pending = pendingEntries.reduce(
    (total, entry) => total + entry.quantity,
    0,
  );
  const nextDue = pendingEntries.reduce<number | undefined>(
    (earliest, entry) =>
      earliest === undefined ? entry.dueDay : Math.min(earliest, entry.dueDay),
    undefined,
  );
  const cash = context.finance?.cashCents;
  const total = price === undefined ? undefined : Math.round(price * quantity);
  const lines: ActionSummaryLine[] = [
    { label: 'Product', value: name },
    {
      label: 'Unit price',
      value:
        price === undefined
          ? 'not published'
          : `${money(price)}${unit === undefined ? '' : `/${unit}`}`,
      ...(price === undefined ? { tone: 'muted' as const } : {}),
    },
    {
      label: 'Already on farm',
      value:
        onHand === undefined
          ? 'no stock reported'
          : `${onHand}${unit === undefined ? '' : ` ${unit}`}${
              pending > 0
                ? ` · ${pending} more arriving${nextDue === undefined ? '' : ` day ${nextDue}`}`
                : ''
            }`,
      ...(onHand === undefined ? { tone: 'muted' as const } : {}),
    },
    {
      label: `Cost for ${quantity}`,
      value:
        total === undefined ? 'unknown until priced' : `${money(total)} est.`,
      tone: 'muted',
    },
  ];
  if (cash !== undefined && total !== undefined) {
    const after = cash - total;
    lines.push(
      after < 0
        ? {
            label: 'Cash after',
            value: `${money(after)} · short ${money(-after)}`,
            tone: 'danger',
          }
        : { label: 'Cash after', value: `${money(after)} est.`, tone: 'muted' },
    );
  }
  const delivery = chosenNumber(choice, 'deliveryDay');
  lines.push({
    label: 'Delivery',
    value:
      delivery === undefined
        ? 'next morning after ordering'
        : `scheduled for day ${delivery}`,
    tone: 'muted',
  });
  const category =
    product === undefined ? undefined : pickString(product, ['category']);
  const shocks = (context.desks?.market?.supplyShocks ?? []).filter(
    (shock) =>
      shock.affectedProductIds?.includes(productId) === true ||
      (category !== undefined &&
        shock.affectedProductCategories?.includes(category) === true),
  );
  for (const shock of shocks) {
    lines.push({
      label: 'Supply',
      value: [
        shock.shockId,
        shock.rationingPct === undefined
          ? undefined
          : `${shock.rationingPct}% rationed`,
        shock.priceMultiplier === undefined
          ? undefined
          : `price ×${shock.priceMultiplier}`,
      ]
        .filter((entry): entry is string => entry !== undefined)
        .join(' · '),
      tone: 'warning',
    });
  }
  return lines;
}

/** Cash before and after for actions that move one named amount. */
const CASH_SIGNS: Readonly<Record<string, 1 | -1>> = {
  borrow: 1,
  repay: -1,
  'pay-payroll': -1,
  'deposit-margin': -1,
};

function amountLines(
  action: GameActionView,
  choice: GameChoice,
  context: TurnContext,
): ActionSummaryLine[] {
  const sign = CASH_SIGNS[action.id];
  const cash = context.finance?.cashCents;
  if (sign === undefined || cash === undefined) return [];
  const amount =
    chosenNumber(choice, 'amountcents') ?? chosenNumber(choice, 'amount');
  if (amount === undefined || amount <= 0) return [];
  const after = cash + sign * amount;
  return [
    { label: 'Cash now', value: money(cash), tone: 'muted' },
    {
      label: 'Cash after',
      value: `${money(after)} est.`,
      tone: after < 0 ? 'danger' : 'muted',
    },
  ];
}

function buyLivestockLines(
  choice: GameChoice,
  context: TurnContext,
): ActionSummaryLine[] {
  const speciesId = chosen(choice, 'species');
  if (typeof speciesId !== 'string' || speciesId.length === 0) {
    return [{ label: 'Species', value: 'Choose a species.', tone: 'muted' }];
  }
  const species = (context.livestock ?? []).find(
    (entry) => entry.speciesId === speciesId,
  );
  if (species === undefined) {
    return [{ label: 'Species', value: speciesId, tone: 'muted' }];
  }
  const head = chosenNumber(choice, 'head') ?? species.starterHead ?? 1;
  const perHead = species.purchasePriceCentsPerHead;
  const total = perHead === undefined ? undefined : perHead * head;
  const cash = context.finance?.cashCents;
  return [
    { label: 'Species', value: species.name },
    {
      label: 'Price',
      value: perHead === undefined ? 'not published' : `${money(perHead)}/head`,
      ...(perHead === undefined ? { tone: 'muted' as const } : {}),
    },
    {
      label: `Cost for ${head} head`,
      value: total === undefined ? 'unknown until priced' : `${money(total)} est.`,
      tone: 'muted',
    },
    ...(cash === undefined || total === undefined
      ? []
      : [
          {
            label: 'Cash after',
            value: `${money(cash - total)} est.`,
            tone: (cash - total < 0 ? 'danger' : 'muted') as
              | 'danger'
              | 'muted',
          },
        ]),
    ...(species.housing === undefined
      ? []
      : [{ label: 'Housing', value: species.housing, tone: 'muted' as const }]),
  ];
}

function buyMachineLines(
  choice: GameChoice,
  context: TurnContext,
): ActionSummaryLine[] {
  const equipmentId = chosen(choice, 'equipment');
  const dealer = context.desks?.equipment?.dealerMachines ?? [];
  if (typeof equipmentId !== 'string' || equipmentId.length === 0) {
    return [
      { label: 'Equipment', value: 'Choose a machine.', tone: 'muted' },
    ];
  }
  const machine = dealer.find((entry) => entry.id === equipmentId);
  if (machine === undefined) {
    return [{ label: 'Equipment', value: equipmentId, tone: 'muted' }];
  }
  const used = chosen(choice, 'used') === true;
  const price = used
    ? (machine.usedPriceCents ?? machine.purchasePriceCents)
    : machine.purchasePriceCents;
  const cash = context.finance?.cashCents;
  return [
    { label: 'Equipment', value: machine.name },
    {
      label: 'Price',
      value: `${money(price)}${used ? ' used' : ' new'}`,
    },
    ...(cash === undefined
      ? []
      : [
          {
            label: 'Cash after',
            value: `${money(cash - price)} est.`,
            tone: (cash - price < 0 ? 'danger' : 'muted') as
              | 'danger'
              | 'muted',
          },
        ]),
    {
      label: 'Delivery',
      value:
        used || machine.leadTimeDays === 0
          ? 'available now'
          : `${machine.leadTimeDays} day lead`,
      tone: 'muted',
    },
  ];
}

function sellLines(
  choice: GameChoice,
  context: TurnContext,
): ActionSummaryLine[] {
  const productId = chosen(choice, 'product');
  if (typeof productId !== 'string' || productId.length === 0) {
    return [{ label: 'Product', value: 'Choose a product.', tone: 'muted' }];
  }
  const quantity = chosenNumber(choice, 'quantity');
  const quote = context.marketPrices.find(
    (entry) => entry.productId === productId,
  );
  const held = context.inventory
    .map(asRecord)
    .filter(
      (entry) =>
        pickString(entry, ['productId', 'product_id']) === productId,
    )
    .reduce(
      (total, entry) => total + (pickNumber(entry, ['quantity']) ?? 0),
      0,
    );
  const gross =
    quote === undefined || quantity === undefined
      ? undefined
      : Math.round(quote.priceCents * quantity);
  return [
    { label: 'Product', value: productId },
    {
      label: 'In storage',
      value: `${held}${quote?.unit === undefined ? '' : ` ${quote.unit}`}`,
      tone: 'muted',
    },
    {
      label: 'Market quote',
      value:
        quote === undefined
          ? 'no live quote'
          : `${money(quote.priceCents)}${quote.unit === undefined ? '' : `/${quote.unit}`}`,
      ...(quote === undefined ? { tone: 'muted' as const } : {}),
    },
    ...(gross === undefined
      ? []
      : [
          {
            label: 'Gross at quote',
            value: `${money(gross)} est.`,
            tone: 'muted' as const,
          },
        ]),
  ];
}

function refuelLines(
  choice: GameChoice,
  context: TurnContext,
): ActionSummaryLine[] {
  const machineId = chosen(choice, 'machine');
  if (typeof machineId !== 'string' || machineId.length === 0) return [];
  const machine = context.machines.find(
    (entry) => entry.machineId === machineId,
  );
  if (machine === undefined) return [];
  const litres = chosenNumber(choice, 'litres');
  return [
    ...(machine.fuelTankL === undefined
      ? []
      : [
          {
            label: 'Fuel tank',
            value: `${machine.fuelTankL}${
              machine.fuelCapacityL === undefined
                ? ' L'
                : ` of ${machine.fuelCapacityL} L`
            }${
              machine.fuelPct === undefined ? '' : ` (${machine.fuelPct}%)`
            }`,
            tone: 'muted' as const,
          },
        ]),
    ...(litres === undefined
      ? []
      : [
          {
            label: 'Adding',
            value: `${litres} L`,
            tone: 'muted' as const,
          },
        ]),
  ];
}

function irrigateLines(
  choice: GameChoice,
  context: TurnContext,
): ActionSummaryLine[] {
  const fieldId = chosenTarget(choice);
  if (fieldId === undefined) return [];
  const field = context.fields
    .map(asRecord)
    .find(
      (entry) =>
        pickString(entry, ['fieldId', 'field_id', 'id']) === fieldId,
    );
  if (field === undefined) return [];
  const acres = pickNumber(field, ['acres']);
  const mm = chosenNumber(choice, 'mm');
  return [
    ...(acres === undefined
      ? []
      : [{ label: 'Field size', value: `${acres} ac`, tone: 'muted' as const }]),
    ...(mm === undefined || acres === undefined
      ? []
      : [
          {
            label: 'Water to apply',
            value: `≈ ${Math.round(mm * acres * 4046.86).toLocaleString()} L`,
            tone: 'muted' as const,
          },
        ]),
  ];
}

/**
 * Read-only estimate lines shown above the Review button. Every number is
 * derived from the served context; nothing here promises a settled price.
 */
export function actionSummaryLines(input: {
  readonly action: GameActionView;
  readonly choice: GameChoice;
  readonly context: TurnContext | undefined;
}): ActionSummaryLine[] {
  const { action, choice, context } = input;
  if (context === undefined) return [];
  const target = action.targets.find((entry) => entry.id === choice.targetId);
  const targetLines: ActionSummaryLine[] =
    target === undefined
      ? []
      : [
          {
            label: 'Selected',
            value:
              target.detail === undefined
                ? target.label
                : `${target.label} · ${target.detail}`,
            tone: 'muted',
          },
        ];
  const specific = (() => {
    switch (action.id) {
      case 'order-input':
        return orderLines(choice, context);
      case 'buy-livestock':
        return buyLivestockLines(choice, context);
      case 'buy-machine':
        return buyMachineLines(choice, context);
      case 'sell':
        return sellLines(choice, context);
      case 'refuel':
        return refuelLines(choice, context);
      case 'irrigate':
        return irrigateLines(choice, context);
      default:
        return [];
    }
  })();
  return [...targetLines, ...specific, ...amountLines(action, choice, context)];
}
