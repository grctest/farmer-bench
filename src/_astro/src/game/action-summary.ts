import { isDefined } from 'remeda';
import type { UnknownRecord } from 'type-fest';
import type { TurnContext } from '@/api/types.ts';
import { money } from '@/lib/format';
import { argFamily, fieldHintFor } from './action-fields';
import { harvestReadiness } from './crop-plan';
import { thresholdMeaning } from './crew-plan';
import { adviceSourceRows, subscriptionPlans } from './sensor-plan';
import type { GameActionView, GameChoice } from './types';

// @lat: [[web-client#Web client#Game logic#Action estimate summary]]
export interface ActionSummaryLine {
  readonly label: string;
  readonly value: string;
  readonly tone?: 'muted' | 'warning' | 'danger' | 'success';
}

function asRecord(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null
    ? (value as UnknownRecord)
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
          ? 'stock not published'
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
  const depositPct =
    product === undefined
      ? undefined
      : pickNumber(product, ['seedDepositPct', 'depositPct']);
  if (depositPct !== undefined && depositPct > 0) {
    const deposit =
      total === undefined
        ? undefined
        : Math.max(1, Math.round(total * depositPct));
    lines.push({
      label: 'Deposit',
      value:
        deposit === undefined
          ? `${Math.round(depositPct * 100)}% of the order · non-refundable`
          : `${money(deposit)} · ${Math.round(depositPct * 100)}% non-refundable`,
      tone: 'muted',
    });
  }
  const restockPct =
    product === undefined
      ? undefined
      : pickNumber(product, ['seedRestockingFeePct', 'restockingFeePct']);
  if (restockPct !== undefined && restockPct > 0) {
    lines.push({
      label: 'Restocking',
      value: `${Math.round(restockPct * 100)}% of the order · forfeited if cancelled`,
      tone: 'muted',
    });
  }
  if (productId.startsWith('seed-') && unit === 'seeds') {
    const cropId = productId.slice('seed-'.length);
    const crop = context.crops
      .map(asRecord)
      .find((entry) => pickString(entry, ['cropId', 'id']) === cropId);
    const rate =
      crop === undefined
        ? undefined
        : pickNumber(crop, ['seedRateQuantity', 'seedRate']);
    if (rate !== undefined && rate > 0) {
      const acres = quantity / rate;
      lines.push({
        label: 'Implied acres',
        value: `${Math.round(acres * 100) / 100} ac at ${rate} seeds/ac`,
        tone: 'muted',
      });
    }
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
  if (shocks.length === 0) {
    lines.push({
      label: 'Supply',
      value: 'list price · no supply shock active',
      tone: 'muted',
    });
  }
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
        .filter(isDefined)
        .join(' · '),
      tone: 'warning',
    });
  }
  if (category === 'fertilizer') {
    const nutrients = [
      /nitrogen|ammonium|urea/i.test(name) ? 'N' : undefined,
      /phosphate|P[₂2]O[₅5]/i.test(name) ? 'P₂O₅' : undefined,
      /potash|K[₂2]O/i.test(name) ? 'K₂O' : undefined,
    ].filter(isDefined);
    lines.push({
      label: 'Nutrient',
      value:
        nutrients.length === 0
          ? 'Not published in the product name'
          : nutrients.join(' · '),
      tone: 'muted',
    });
  }
  if (pendingEntries.length > 0) {
    lines.push({
      label: 'Pending orders',
      value: `${pendingEntries.length} arriving · cancel from the order desk`,
      tone: 'muted',
    });
  }
  return lines;
}

/** Cash before and after for actions that move one named amount. */
const CASH_SIGNS: Readonly<Record<string, 1 | -1>> = {
  borrow: 1,
  draw: 1,
  repay: -1,
  'pay-payroll': -1,
  'deposit-margin': -1,
};

/**
 * One cash-before/after line for any action whose chosen input is a plain
 * money amount, so a tool without a tailored case still shows what Confirm
 * will spend. It only does arithmetic on the served cash and the chosen
 * argument; it never invents a price.
 */
function genericSpendLines(
  choice: GameChoice,
  context: TurnContext,
  existing: readonly ActionSummaryLine[],
): ActionSummaryLine[] {
  if (existing.some((line) => /cash after/i.test(line.label))) return [];
  const cash = context.finance?.cashCents;
  if (cash === undefined) return [];
  const entry = Object.entries(choice.values).find(
    ([key, value]) =>
      typeof value === 'number' &&
      Number.isFinite(value) &&
      value > 0 &&
      /^(amount|.*cents)$/i.test(key),
  );
  if (entry === undefined) return [];
  const amount = entry[1] as number;
  const after = cash - amount;
  return [
    { label: 'Cash now', value: money(cash), tone: 'muted' },
    {
      label: 'Cash after',
      value: `${money(after)} est.`,
      tone: after < 0 ? 'danger' : 'muted',
    },
  ];
}

function amountLines(
  action: GameActionView,
  choice: GameChoice,
  context: TurnContext,
): ActionSummaryLine[] {
  const sign =
    CASH_SIGNS[action.id] ??
    (/draw|borrow|credit/.test(action.toolName)
      ? 1
      : /repay|pay/.test(action.toolName)
        ? -1
        : undefined);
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
    return [{ label: 'Species', value: humanLabel(speciesId), tone: 'muted' }];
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
      value:
        total === undefined ? 'unknown until priced' : `${money(total)} est.`,
      tone: 'muted',
    },
    ...(cash === undefined || total === undefined
      ? []
      : [
          {
            label: 'Cash after',
            value: `${money(cash - total)} est.`,
            tone: (cash - total < 0 ? 'danger' : 'muted') as 'danger' | 'muted',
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
    return [{ label: 'Equipment', value: 'Choose a machine.', tone: 'muted' }];
  }
  const machine = dealer.find((entry) => entry.id === equipmentId);
  if (machine === undefined) {
    return [
      { label: 'Equipment', value: humanLabel(equipmentId), tone: 'muted' },
    ];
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
            tone: (cash - price < 0 ? 'danger' : 'muted') as 'danger' | 'muted',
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

function hireLines(
  choice: GameChoice,
  context: TurnContext,
): ActionSummaryLine[] {
  const role = chosen(choice, 'role');
  const wage = chosenNumber(choice, 'hourlywagecents');
  const crew = context.workers.filter((worker) => worker.owner !== true);
  const wages = crew
    .map((worker) => worker.wageCentsPerHour)
    .filter((value): value is number => typeof value === 'number');
  const minWage = wages.length === 0 ? undefined : Math.min(...wages);
  const maxWage = wages.length === 0 ? undefined : Math.max(...wages);
  const outOfBand =
    wage !== undefined &&
    minWage !== undefined &&
    maxWage !== undefined &&
    (wage < minWage || wage > maxWage);
  return [
    ...(typeof role === 'string' && role.length > 0
      ? [{ label: 'Role', value: humanLabel(role) }]
      : []),
    {
      label: 'Crew now',
      value: `${crew.length} worker${crew.length === 1 ? '' : 's'}`,
      tone: 'muted',
    },
    ...(minWage === undefined || maxWage === undefined
      ? [
          {
            label: 'Current wage band',
            value: 'not published',
            tone: 'muted' as const,
          },
        ]
      : [
          {
            label: 'Current wage band',
            value: `${money(minWage)}-${money(maxWage)}/h`,
            tone: 'muted' as const,
          },
        ]),
    ...(wage === undefined
      ? []
      : [
          {
            label: 'Offer wage',
            value: `${money(wage)}/h`,
            tone: outOfBand ? ('warning' as const) : ('muted' as const),
          },
          {
            label: 'Shift cost (8 h)',
            value: `${money(wage * 8)} est.`,
            tone: 'muted' as const,
          },
        ]),
  ];
}

function harvestLines(
  choice: GameChoice,
  context: TurnContext,
): ActionSummaryLine[] {
  const fieldId = chosenTarget(choice);
  if (fieldId === undefined) {
    return [
      {
        label: 'Field',
        value: 'Choose a field to read its harvest readiness.',
        tone: 'muted',
      },
    ];
  }
  const field = context.fields
    .map(asRecord)
    .find(
      (row) =>
        pickString(row, ['fieldId', 'field_id', 'id']) === fieldId,
    );
  if (field === undefined) {
    return [
      { label: 'Field', value: `${fieldId} not found in view.`, tone: 'warning' },
    ];
  }
  const stand = asRecord(field['crop']);
  const cropId = pickString(stand, ['id', 'cropId']);
  const crop =
    cropId === undefined
      ? undefined
      : context.crops
          .map(asRecord)
          .find((row) => pickString(row, ['cropId', 'id']) === cropId);
  const cropName =
    crop === undefined
      ? (cropId ?? 'crop')
      : (pickString(crop, ['name']) ?? cropId ?? 'crop');
  const acres = pickNumber(field, ['acres']);
  const readiness = harvestReadiness(field, crop);
  const ceiling = crop === undefined ? undefined : asRecord(crop['yieldCeiling']);
  const ceilingQty = pickNumber(ceiling, ['quantity']);
  const ceilingUnit = pickString(ceiling, ['unit']);
  const expectedYield =
    acres === undefined || ceilingQty === undefined
      ? undefined
      : Math.round(acres * ceilingQty * 10) / 10;
  return [
    { label: 'Crop', value: cropName },
    ...(acres === undefined
      ? []
      : [
          {
            label: 'Field size',
            value: `${acres} ac`,
            tone: 'muted' as const,
          },
        ]),
    {
      label: 'Harvest ready',
      value: readiness.ready ? 'yes' : 'not yet',
      tone: readiness.ready ? 'success' : 'warning',
    },
    ...(readiness.reasons.length === 0
      ? []
      : [
          {
            label: 'Readiness',
            value: readiness.reasons.slice(0, 2).join(' '),
            tone: 'muted' as const,
          },
        ]),
    ...(ceilingQty === undefined
      ? [
          {
            label: 'Yield ceiling',
            value: 'not published',
            tone: 'muted' as const,
          },
        ]
      : [
          {
            label: 'Yield ceiling',
            value: `${ceilingQty}${ceilingUnit === undefined ? '' : ` ${ceilingUnit}`}`,
          },
        ]),
    ...(expectedYield === undefined
      ? []
      : [
          {
            label: 'Est. yield',
            value: `${expectedYield}${
              ceilingUnit === undefined
                ? ''
                : ` ${ceilingUnit.replace(/\/ac$/, '')}`
            } est.`,
            tone: 'muted' as const,
          },
        ]),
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
      (entry) => pickString(entry, ['productId', 'product_id']) === productId,
    )
    .reduce(
      (total, entry) => total + (pickNumber(entry, ['quantity']) ?? 0),
      0,
    );
  const gross =
    quote === undefined || quantity === undefined
      ? undefined
      : Math.round(quote.priceCents * quantity);
  const product = productRecord(context, productId);
  const productName =
    product === undefined
      ? humanLabel(productId)
      : (pickString(product, ['name', 'label']) ?? humanLabel(productId));
  const terms = context.desks?.sales?.buyerTerms;
  return [
    { label: 'Product', value: productName },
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
    ...(terms === undefined
      ? []
      : [
          {
            label: 'Buyer terms',
            value: `${terms.standingBand ?? 'unrated'} · ×${Math.round(terms.priceMultiplier * 100) / 100}${
              terms.blacklisted.length === 0
                ? ''
                : ` · blacklisted: ${terms.blacklisted.join(', ')}`
            }`,
            tone:
              terms.blacklisted.length > 0 || terms.priceMultiplier < 1
                ? ('warning' as const)
                : ('muted' as const),
          },
        ]),
    ...(terms === undefined || gross === undefined
      ? []
      : [
          {
            label: 'Net at buyer terms',
            value: `${money(Math.round(gross * terms.priceMultiplier))} est.`,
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
            }${machine.fuelPct === undefined ? '' : ` (${machine.fuelPct}%)`}`,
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
      (entry) => pickString(entry, ['fieldId', 'field_id', 'id']) === fieldId,
    );
  if (field === undefined) return [];
  const acres = pickNumber(field, ['acres']);
  const mm = chosenNumber(choice, 'mm');
  return [
    ...(acres === undefined
      ? []
      : [
          { label: 'Field size', value: `${acres} ac`, tone: 'muted' as const },
        ]),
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

/** Plain words for an argument key when the form publishes no label. */
function humanLabel(key: string): string {
  const leaf = key.includes('.') ? key.slice(key.lastIndexOf('.') + 1) : key;
  const words = leaf
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim();
  if (words.length === 0) return key;
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}

function chosenText(
  value: unknown,
  unit: string | undefined,
): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return undefined;
    return unit === undefined ? String(value) : `${value} ${unit}`;
  }
  if (typeof value === 'string') {
    return unit === undefined ? value : `${value} ${unit}`;
  }
  if (Array.isArray(value)) {
    const parts = value
      .map((entry) => chosenText(entry, undefined))
      .filter(isDefined);
    return parts.length === 0 ? undefined : parts.join(', ');
  }
  return undefined;
}

/**
 * Every chosen argument as its own line, labelled by the curated form hint.
 * A tool with no tailored case still gets a deal before Review, and nothing
 * is shown that the player did not enter.
 */
function chosenLines(
  action: GameActionView,
  choice: GameChoice,
): ActionSummaryLine[] {
  const seen = new Set<string>();
  return Object.entries(choice.values).flatMap(([key, value]) => {
    const hint = fieldHintFor(action.toolName, key);
    const label = hint?.label ?? humanLabel(key);
    if (seen.has(label)) return [];
    const text = chosenText(value, hint?.unit);
    if (text === undefined) return [];
    seen.add(label);
    return [{ label, value: text, tone: 'muted' as const }];
  });
}

/**
 * The spray deal: the chosen product's engine label limits and today's wind
 * beside the label cap, so a pass that would be refused is visible before
 * submit. A product with no published label keeps the gap named.
 */
function sprayLines(
  choice: GameChoice,
  context: TurnContext,
): ActionSummaryLine[] {
  const productId = chosen(choice, 'product');
  if (typeof productId !== 'string' || productId.length === 0) return [];
  const product = productRecord(context, productId);
  const name =
    product === undefined
      ? humanLabel(productId)
      : (pickString(product, ['name', 'label']) ?? humanLabel(productId));
  const label = (context.desks?.pest?.labels ?? []).find(
    (entry) => entry.productId === productId,
  );
  const today =
    context.weather.days.find((day) => day.offset === 0) ??
    context.weather.days[0];
  const lines: ActionSummaryLine[] = [{ label: 'Product', value: name }];
  if (today !== undefined) {
    lines.push({
      label: 'Wind now',
      value:
        label === undefined
          ? `${today.windMs} m/s · label cap not published`
          : `${today.windMs} m/s · label cap ${label.maxWindMs} m/s (${label.maxWindMph} mph)`,
      tone:
        label !== undefined && today.windMs > label.maxWindMs
          ? 'danger'
          : 'muted',
    });
  }
  if (label === undefined) {
    lines.push({
      label: 'Label limits',
      value: 'Not published for this product',
      tone: 'muted',
    });
    return lines;
  }
  lines.push(
    { label: 'Max rate', value: `${label.maxRateLPerAcre} L/ac` },
    { label: 'Pre-harvest interval', value: `${label.phiDays} days` },
    { label: 'Re-entry interval', value: `${label.reiHours} h` },
    { label: 'Rainfast', value: `${label.rainfastHours} h` },
    { label: 'Buffer', value: `${label.bufferM} m` },
    ...(label.stageWindow === undefined || label.stageWindow.length === 0
      ? []
      : [{ label: 'Stage window', value: label.stageWindow.join(' · ') }]),
    ...(label.restrictedUse === true
      ? [
          {
            label: 'Restricted use',
            value: 'certification required',
            tone: 'warning' as const,
          },
        ]
      : []),
    ...(label.bloomRestricted
      ? [
          {
            label: 'Bloom',
            value: 'restricted while blooming',
            tone: 'warning' as const,
          },
        ]
      : []),
  );
  return lines;
}

/**
 * The advice deal: the chosen advisor's published fee, lag, accuracy and
 * bias, with an absent term named instead of filled in.
 */
function adviceLines(
  choice: GameChoice,
  context: TurnContext,
): ActionSummaryLine[] {
  const sources = adviceSourceRows(context.desks?.information);
  if (sources.length === 0) return [];
  const sourceId = chosen(choice, 'source');
  const source =
    typeof sourceId === 'string'
      ? sources.find((entry) => entry.id === sourceId)
      : undefined;
  if (source === undefined) {
    return [
      {
        label: 'Advisor',
        value: 'Choose an advisor to see its fee, lag and accuracy.',
        tone: 'muted',
      },
    ];
  }
  return [
    { label: 'Advisor', value: humanLabel(source.id) },
    { label: 'Kind', value: humanLabel(source.kind) },
    {
      label: 'Fee',
      value:
        source.costCents === undefined
          ? 'Not published'
          : money(source.costCents),
    },
    {
      label: 'Lag',
      value:
        source.lagDays === undefined
          ? 'Not published'
          : `${source.lagDays} days`,
    },
    {
      label: 'Accuracy',
      value:
        source.accuracy === undefined
          ? 'Not published'
          : `${Math.round(source.accuracy * 100)}%`,
    },
    {
      label: 'Bias',
      value:
        source.bias === undefined
          ? 'Not published'
          : `${source.bias >= 0 ? '+' : ''}${Math.round(source.bias * 100)}%`,
    },
    ...(source.sellsRecommendation
      ? [
          {
            label: 'Conflict',
            value: 'the advisor sells recommendations',
            tone: 'warning' as const,
          },
        ]
      : []),
  ];
}

/** The subscription deal from the information projection's own plan rows. */
function subscribeLines(
  choice: GameChoice,
  context: TurnContext,
): ActionSummaryLine[] {
  const plans = subscriptionPlans(context.desks?.information);
  if (plans.length === 0) return [];
  const planId = chosen(choice, 'subscription');
  const plan =
    typeof planId === 'string'
      ? plans.find((entry) => entry.id === planId)
      : undefined;
  if (plan === undefined) {
    return [
      {
        label: 'Plan',
        value: 'Choose a plan to see its fee and term.',
        tone: 'muted',
      },
    ];
  }
  const cash = context.finance?.cashCents;
  const after = cash === undefined ? undefined : cash - plan.costCents;
  return [
    { label: 'Plan', value: humanLabel(plan.id) },
    { label: 'Fee', value: money(plan.costCents) },
    { label: 'Term', value: `${plan.durationDays} days` },
    { label: 'Noise', value: `×${plan.noiseMultiplier}` },
    {
      label: 'Covers',
      value:
        plan.coveredSourceIds.length === 0
          ? 'no named sources'
          : plan.coveredSourceIds.map(humanLabel).join(', '),
    },
    ...(after === undefined
      ? []
      : [
          {
            label: 'Cash after',
            value: `${money(after)} est.`,
            tone: (after < 0 ? 'danger' : 'muted') as 'danger' | 'muted',
          },
        ]),
  ];
}

/** The town-event deal: phase, owner hours, fee and what attendance changes. */
function attendLines(
  choice: GameChoice,
  context: TurnContext,
): ActionSummaryLine[] {
  const information = context.desks?.information;
  const offers =
    information === undefined || !Array.isArray(information['eventOffers'])
      ? []
      : information['eventOffers'];
  const eventId = chosen(choice, 'event');
  const event = offers
    .map(asRecord)
    .find((entry) => entry['eventId'] === eventId);
  if (event === undefined) return [];
  return [
    { label: 'Event', value: humanLabel(String(eventId)) },
    ...(typeof event['phase'] === 'string'
      ? [{ label: 'Phase', value: humanLabel(event['phase']) }]
      : []),
    ...(typeof event['ownerHours'] === 'number'
      ? [{ label: 'Your hours', value: `${event['ownerHours']} h` }]
      : []),
    ...(typeof event['feeCents'] === 'number'
      ? [{ label: 'Fee', value: money(event['feeCents']) }]
      : []),
    ...(typeof event['flagReduction'] === 'number'
      ? [{ label: 'Standing', value: `+${event['flagReduction']} points` }]
      : []),
    ...(event['alreadyAttended'] === true
      ? [
          {
            label: 'Attendance',
            value: 'already attended',
            tone: 'warning' as const,
          },
        ]
      : []),
  ];
}

/** Patronage due, its taxable basis and the last year settled. */
function coopLines(context: TurnContext): ActionSummaryLine[] {
  const coop = context.desks?.sales?.coopPatronage;
  if (coop === undefined) return [];
  return [
    { label: 'Co-op cash patronage', value: money(coop.cashPatronageCents) },
    { label: 'Taxable basis', value: money(coop.taxableIncomeCents) },
    {
      label: 'Last patronage year',
      value:
        coop.lastPatronageYearIndex === null
          ? 'none recorded'
          : String(coop.lastPatronageYearIndex),
    },
  ];
}

/**
 * Energy and digester deal: the metered export tariff and credit, the
 * digester revenue, and the diversified projection's installed counts. The
 * capital cost is not on the view, so payback stays named as unpublished.
 */
function energyLines(
  action: GameActionView,
  choice: GameChoice,
  context: TurnContext,
): ActionSummaryLine[] {
  const energy = context.desks?.sales?.energyExport;
  const diversified = asRecord(context.desks?.ecology?.diversified);
  const technology = chosen(choice, 'technology');
  const fieldId = chosenTarget(choice);
  const energyQuotes = Array.isArray(diversified['energyQuotes'])
    ? diversified['energyQuotes'].map(asRecord)
    : [];
  const quote =
    typeof technology === 'string' && fieldId !== undefined
      ? energyQuotes.find(
          (entry) =>
            entry['fieldId'] === fieldId &&
            entry['technology'] === technology,
        )
      : undefined;
  const lines: ActionSummaryLine[] = [];
  if (typeof technology === 'string') {
    lines.push({ label: 'Technology', value: humanLabel(technology) });
  }
  if (quote !== undefined) {
    const capital = quote['capitalCents'];
    const annual = quote['annualRevenueCents'];
    const payback = quote['paybackYears'];
    const capacity = quote['capacityKw'];
    if (typeof capital === 'number') {
      lines.push({
        label: 'Capital cost',
        value: `${money(capital)}${
          quote['affordable'] === false ? ' (exceeds cash)' : ''
        }`,
        tone: quote['affordable'] === false ? 'warning' : 'info',
      });
    }
    if (typeof capacity === 'number') {
      lines.push({
        label: 'Capacity after',
        value: `${Math.round(capacity * 10) / 10} kW`,
      });
    }
    if (typeof annual === 'number') {
      lines.push({
        label: 'Annual revenue (estimate)',
        value: `${money(annual)}/year est.`,
      });
    }
    if (typeof payback === 'number') {
      lines.push({
        label: 'Payback',
        value: `${Math.round(payback * 10) / 10} years`,
      });
    }
  }
  const energySites = diversified['energySites'];
  if (typeof energySites === 'number') {
    lines.push({ label: 'Energy sites on farm', value: String(energySites) });
  }
  const digesters = diversified['digesters'];
  if (typeof digesters === 'number') {
    lines.push({ label: 'Digesters on farm', value: String(digesters) });
  }
  if (energy === undefined) {
    lines.push({ label: 'Energy revenue', value: 'Not published', tone: 'muted' });
  } else {
    lines.push(
      { label: 'Export tariff', value: `${money(energy.tariffCentsPerKwh)}/kWh` },
      { label: 'Metered export', value: `${energy.exportMeterKwh} kWh` },
      { label: 'Export credit', value: money(energy.creditCents) },
      {
        label: 'Digester revenue',
        value: `${money(energy.digesterAnnualRevenueCents)}/year`,
      },
    );
  }
  if (action.id === 'energy' || action.id === 'digester') {
    lines.push({
      label: 'Payback',
      value: 'Not published: the capital cost is not on this view.',
      tone: 'muted',
    });
  }
  return lines;
}

/** Quote and gross for any action that names a product or a crop and a quantity. */
function quoteLines(
  choice: GameChoice,
  context: TurnContext,
): ActionSummaryLine[] {
  const quantity = chosenNumber(choice, 'quantity');
  const productId = chosen(choice, 'product');
  if (typeof productId === 'string') {
    const quote = context.marketPrices.find(
      (entry) => entry.productId === productId,
    );
    if (quote !== undefined) {
      const gross =
        quantity === undefined
          ? undefined
          : Math.round(quote.priceCents * quantity);
      return [
        {
          label: 'Market quote',
          value: `${money(quote.priceCents)}${quote.unit === undefined ? '' : `/${quote.unit}`}`,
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
  }
  const cropId = chosen(choice, 'crop');
  if (typeof cropId !== 'string') return [];
  const lots = (context.desks?.sales?.saleableLots ?? []).filter(
    (lot) => lot.cropId === cropId,
  );
  if (lots.length === 0) return [];
  return lots.slice(0, 3).map((lot) => ({
    label: `Lot ${humanLabel(lot.lotId)}`,
    value: [
      `${lot.quantity} ${lot.unit}`,
      `${money(lot.netQuoteCentsPerUnit)}/${lot.unit} net`,
      lot.grade === null ? undefined : `grade ${lot.grade}`,
      lot.moisturePct === null ? undefined : `${lot.moisturePct}% moisture`,
    ]
      .filter(isDefined)
      .join(' · '),
    tone: 'muted' as const,
  }));
}

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function monthDay(value: unknown): string | undefined {
  const record = asRecord(value);
  const month = record['month'];
  const day = record['day'];
  if (typeof month !== 'number' || typeof day !== 'number') return undefined;
  return `${MONTHS[month - 1] ?? month} ${day}`;
}

function dateWindow(value: unknown): string | undefined {
  const record = asRecord(value);
  const start = monthDay(record['start']);
  const end = monthDay(record['end']);
  if (start === undefined && end === undefined) return undefined;
  return `${start ?? '?'} - ${end ?? '?'}`;
}

/**
 * The plant deal: seed cost, cash after and the crop's published windows.
 * Every number is the served product price times the chosen seed units, or a
 * catalog window; nothing is guessed when the engine publishes no price.
 */
function plantLines(
  choice: GameChoice,
  context: TurnContext,
): ActionSummaryLine[] {
  const cropId = chosen(choice, 'crop');
  const crop =
    typeof cropId === 'string'
      ? context.crops
          .map(asRecord)
          .find((entry) => pickString(entry, ['cropId', 'id']) === cropId)
      : undefined;
  const seedUnits =
    chosenNumber(choice, 'seedunits') ?? chosenNumber(choice, 'quantity');
  const productId =
    chosen(choice, 'product') ?? chosen(choice, 'seedlot') ?? chosen(choice, 'seed');
  const product =
    typeof productId === 'string'
      ? productRecord(context, productId)
      : undefined;
  const price =
    product === undefined
      ? undefined
      : pickNumber(product, ['basePriceCents', 'priceCents']);
  const unit =
    product === undefined ? undefined : pickString(product, ['unit']);
  const seedCost =
    price === undefined || seedUnits === undefined
      ? undefined
      : Math.round(price * seedUnits);
  const cash = context.finance?.cashCents;
  const seedProductId = typeof productId === 'string' ? productId : undefined;
  const onHand =
    seedProductId === undefined
      ? undefined
      : context.inventory
          .map(asRecord)
          .filter(
            (entry) =>
              pickString(entry, ['productId', 'product_id', 'id']) ===
              seedProductId,
          )
          .reduce(
            (sum, entry) => sum + (pickNumber(entry, ['quantity']) ?? 0),
            0,
          );
  const fieldId = chosenTarget(choice);
  const field =
    fieldId === undefined
      ? undefined
      : context.fields
          .map(asRecord)
          .find(
            (entry) =>
              pickString(entry, ['fieldId', 'field_id', 'id']) === fieldId,
          );
  const acres = field === undefined ? undefined : pickNumber(field, ['acres']);
  const plantingWindow =
    crop === undefined
      ? undefined
      : dateWindow(asRecord(crop['plantingWindow'])['window']);
  const harvestWindow =
    crop === undefined
      ? undefined
      : dateWindow(asRecord(crop['harvestWindow'])['window']);
  const machineId = chosen(choice, 'machine');
  const machine =
    typeof machineId === 'string'
      ? context.machines.find((entry) => entry.machineId === machineId)
      : undefined;
  const planterCalibration = machine?.calibration?.find((entry) =>
    /planter/i.test(entry.kind),
  );
  return [
    {
      label: 'Crop',
      value:
        crop === undefined
          ? 'Choose a crop to see its planting and harvest windows.'
          : (pickString(crop, ['name']) ?? 'Crop'),
      ...(crop === undefined ? { tone: 'muted' as const } : {}),
    },
    ...(acres === undefined
      ? []
      : [{ label: 'Field size', value: `${acres} ac`, tone: 'muted' as const }]),
    ...(seedUnits === undefined
      ? []
      : [
          {
            label: 'Seed',
            value: `${seedUnits}${unit === undefined ? ' units' : ` ${unit}`}`,
            tone: 'muted' as const,
          },
        ]),
    ...(seedUnits === undefined
      ? []
      : [
          {
            label: 'Seed on hand',
            value:
              onHand === undefined
                ? 'choose a seed product to compare stock'
                : onHand >= seedUnits
                  ? `${onHand}${unit === undefined ? '' : ` ${unit}`} - covers the pass`
                  : `${onHand}${unit === undefined ? '' : ` ${unit}`} - short ${seedUnits - onHand}`,
            tone:
              onHand === undefined
                ? ('muted' as const)
                : onHand >= seedUnits
                  ? ('success' as const)
                  : ('warning' as const),
          },
        ]),
    {
      label: 'Seed cost',
      value:
        seedCost === undefined
          ? 'not published until priced'
          : `${money(seedCost)} est.`,
      tone: 'muted',
    },
    ...(cash === undefined || seedCost === undefined
      ? []
      : [
          {
            label: 'Cash after',
            value: `${money(cash - seedCost)} est.`,
            tone: (cash - seedCost < 0 ? 'danger' : 'muted') as
              | 'danger'
              | 'muted',
          },
        ]),
    ...(plantingWindow === undefined
      ? []
      : [
          {
            label: 'Planting window',
            value: plantingWindow,
            tone: 'muted' as const,
          },
        ]),
    ...(harvestWindow === undefined
      ? []
      : [
          {
            label: 'Harvest window',
            value: harvestWindow,
            tone: 'muted' as const,
          },
        ]),
    ...(planterCalibration === undefined
      ? []
      : [
          {
            label: 'Planter calibration',
            value: planterCalibration.overdue
              ? 'overdue - extra fuel and off-target seeding until recalibrated'
              : planterCalibration.dueDayOrdinal === undefined
                ? 'calibrated'
                : `next due day ${planterCalibration.dueDayOrdinal}`,
            tone: planterCalibration.overdue
              ? ('warning' as const)
              : ('muted' as const),
          },
        ]),
  ];
}

/**
 * The autonomy grant in plain sentences before Grant: the floor, whether
 * auto-verify is on, and exactly what the Night pass may do with them.
 */
function autonomyLines(choice: GameChoice): ActionSummaryLine[] {
  const thresholdEntry = Object.entries(choice.values).find(
    ([key, value]) => /threshold/i.test(key) && typeof value === 'number',
  );
  const raw =
    thresholdEntry === undefined ? undefined : Number(thresholdEntry[1]);
  const pct =
    raw === undefined || !Number.isFinite(raw)
      ? undefined
      : Math.round(raw <= 1 ? raw * 100 : raw);
  const autoEntry = Object.entries(choice.values).find(
    ([key, value]) => /auto/i.test(key) && typeof value === 'boolean',
  );
  const auto = autoEntry === undefined ? undefined : autoEntry[1] === true;
  return [
    {
      label: 'Review floor',
      value:
        pct === undefined
          ? 'not chosen'
          : `${pct}/100 · ${thresholdMeaning(pct / 100)}`,
      tone: pct === undefined ? 'muted' : undefined,
    },
    {
      label: 'Auto-verify',
      value:
        auto === true
          ? 'On: the Night pass may pass work at or above the floor'
          : auto === false
            ? 'Off: every task waits for a person'
            : 'not chosen',
      tone: auto === true ? 'warning' : 'muted',
    },
    {
      label: 'What this grants',
      value:
        'Foremen may auto-verify critical work only at or above the floor; everything else fails closed to review.',
      tone: 'muted',
    },
  ];
}

/**
 * Read-only estimate lines shown above the Review button. Every number is
 * derived from the served context; nothing here promises a settled price.
 */
function repairMachineLines(
  choice: GameChoice,
  context: TurnContext,
): ActionSummaryLine[] {
  const target = chosenTarget(choice);
  if (target === undefined) return [];
  const machine = context.machines.find((row) => row.machineId === target);
  if (machine === undefined) return [];
  return [
    {
      label: 'Condition',
      value: `${Math.round(machine.condition)}%`,
      tone: machine.condition < 40 ? 'warning' : 'muted',
    },
    {
      label: 'Resale value',
      value: money(machine.resaleValueCents),
      tone: 'muted',
    },
    ...(machine.repairTimeDays === undefined
      ? []
      : [
          {
            label: 'Downtime',
            value: `${machine.repairTimeDays} day${machine.repairTimeDays === 1 ? '' : 's'}`,
            tone: 'muted' as const,
          },
        ]),
    ...(machine.outOfService === true
      ? [
          {
            label: 'State',
            value: 'out of service',
            tone: 'warning' as const,
          },
        ]
      : []),
  ];
}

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
    if (action.toolName === 'set_autonomy_policy') return autonomyLines(choice);
    switch (action.id) {
      case 'repair-machine':
        return repairMachineLines(choice, context);
      case 'order-input':
        return orderLines(choice, context);
      case 'plant':
        return plantLines(choice, context);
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
      case 'spray':
        return sprayLines(choice, context);
      case 'harvest':
        return harvestLines(choice, context);
      case 'hire-worker':
        return hireLines(choice, context);
      case 'request-advice':
        return adviceLines(choice, context);
      case 'energy':
      case 'digester':
        return energyLines(action, choice, context);
      default:
        break;
    }
    if (/subscribe/.test(action.toolName)) {
      return subscribeLines(choice, context);
    }
    if (/attend/.test(action.toolName)) return attendLines(choice, context);
    if (/spray/.test(action.toolName)) return sprayLines(choice, context);
    if (/harvest/.test(action.toolName)) return harvestLines(choice, context);
    if (/hire_worker|hire-worker/.test(action.toolName)) return hireLines(choice, context);
    if (/advice|advisor/.test(action.toolName)) {
      return adviceLines(choice, context);
    }
    if (/coop/.test(action.toolName)) return coopLines(context);
    if (/energy|power|digester|biogas/.test(action.toolName)) {
      return energyLines(action, choice, context);
    }
    if (/sell|trade/.test(action.toolName)) return quoteLines(choice, context);
    return [];
  })();
  // A tool with no tailored case still shows every chosen argument, so the
  // deal is never just an empty section before Review. Pure reads keep their
  // inputs in the form instead of calling them a deal.
  const fallback =
    specific.length === 0 && action.readOnly !== true
      ? chosenLines(action, choice)
      : [];
  const amounts = amountLines(action, choice, context);
  const generic = genericSpendLines(choice, context, [
    ...specific,
    ...fallback,
    ...amounts,
  ]);
  return [...targetLines, ...specific, ...fallback, ...amounts, ...generic];
}
