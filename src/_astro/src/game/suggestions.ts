import { isString, sortBy, take, uniqueBy } from 'remeda';
import type { UnknownRecord } from 'type-fest';
import type { TurnContext } from '@/api/types.ts';
import { apiaryHives, ticksToDays } from './apiary-plan';
import { wildlifeFieldChips } from './pest-plan';
import { humanToolName } from './tool-labels';
import {
  outageRisk,
  powerAlerts,
  powerAssets,
  powerSummary,
} from './power-plan';

// @lat: [[web-client#Web client#Game logic#Farm suggestions]]
export interface GameSuggestion {
  readonly id: string;
  readonly title: string;
  readonly detail: string;
  /** Display alias of `title`, kept for existing panels. */
  readonly label: string;
  /** Display alias of `detail`, kept for existing panels. */
  readonly reason: string;
  readonly actionId?: string;
  readonly priority: number;
}

/**
 * Lower numbers surface first: safety and risk, then time-critical work,
 * then opportunities.
 */
const PRIORITY = {
  risk: 0,
  timely: 1,
  opportunity: 2,
} as const;

const MAX_SUGGESTIONS = 8;

function asRecord(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null
    ? (value as UnknownRecord)
    : {};
}

function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function humanLabel(value: unknown, fallback: string): string {
  if (typeof value !== 'string' || value.trim() === '') return fallback;
  return value.replaceAll('_', ' ');
}

const DEADLINE_TITLES: Readonly<Record<string, string>> = {
  lease_notice: 'Rent notice window closing',
  lease_rent: 'Rent due soon',
  lease_renewal: 'Lease renewal due',
  contract_delivery: 'Contract delivery due',
  contract_payment: 'Contract payment due',
  insurance_premium_due: 'Insurance premium due',
  insurance_sales_closing: 'Insurance sales closing',
  insurance_acreage_report: 'Acreage report due',
  payroll: 'Payroll due',
  tax_return: 'Tax return due',
  estimated_tax_payment: 'Estimated tax payment due',
  labour_filing: 'Labour filing due',
  compliance_filing: 'Compliance filing due',
  safety_inspection: 'Safety inspection due',
  chain_window: 'Chain window closing',
  certification_expiry: 'Certification expires',
  herd_work: 'Herd work due',
  due_service: 'Machine service due',
  generator_refuel: 'Generator refuel due',
};

/** Name a deadline card after its kind, falling back to the generic ask. */
function deadlineTitle(kind: unknown): string {
  if (typeof kind !== 'string') return 'Review a deadline';
  return DEADLINE_TITLES[kind] ?? 'Review a deadline';
}

function availableTool(context: TurnContext, name: string): boolean {
  return context.tools.some((tool) => tool.name === name && tool.available);
}

function looksMature(stage: string): boolean {
  return /(matur|ready|harvest|ripe)/i.test(stage);
}

function makeSuggestion(entry: {
  readonly id: string;
  readonly title: string;
  readonly detail: string;
  readonly priority: number;
  readonly actionId?: string;
}): GameSuggestion {
  return {
    id: entry.id,
    title: entry.title,
    detail: entry.detail,
    label: entry.title,
    reason: entry.detail,
    priority: entry.priority,
    ...(entry.actionId === undefined ? {} : { actionId: entry.actionId }),
  };
}

function normalized(value: string): string {
  return ` ${value.toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `;
}

function alertText(alert: Record<string, unknown>): string {
  return normalized(
    ['id', 'code', 'message']
      .map((key) => alert[key])
      .filter(isString)
      .join(' '),
  );
}

function alertKind(
  alert: Record<string, unknown>,
): 'frost' | 'heat' | 'pest' | undefined {
  const text = alertText(alert);
  if (/\bfrost/.test(text)) return 'frost';
  if (/\bpest/.test(text)) return 'pest';
  if (/\bheat/.test(text)) return 'heat';
  return undefined;
}

function alertDetail(alert: Record<string, unknown>, fallback: string): string {
  const message = alert['message'];
  if (typeof message !== 'string' || message.trim() === '') return fallback;
  const trimmed = message.trim();
  return trimmed.length > 160 ? `${trimmed.slice(0, 157)}...` : trimmed;
}

function weatherAction(kind: 'frost' | 'heat'): string | undefined {
  if (kind === 'frost') return 'spray';
  if (kind === 'heat') return 'irrigate';
  return undefined;
}

export function buildSuggestions(
  context: TurnContext | undefined,
  limit = MAX_SUGGESTIONS,
): GameSuggestion[] {
  if (context === undefined) return [];
  const suggestions: GameSuggestion[] = [];
  const fields = context.fields.map(asRecord);
  const herds = context.herds.map(asRecord);
  const alerts = context.alerts.map(asRecord);
  const deadlines = context.deadlines.map(asRecord);
  const workers = (context.workers ?? []).map(asRecord);
  const lots = (context.desks?.storage?.lots ?? []).map(asRecord);
  const marketEvents = (context.desks?.market?.events ?? []).map(asRecord);
  const weatherDays = context.desks?.weather?.days ?? [];
  const neighbours = context.desks?.community?.neighbours;
  const sprayer = context.desks?.sprayerHygiene;
  const seedLots = context.desks?.seed?.lots ?? [];

  const matureFields = fields.filter((field) => {
    const stage = field['stage'] ?? field['growthStage'];
    return typeof stage === 'string' && looksMature(stage);
  });
  const mature = matureFields[0];
  if (mature !== undefined && availableTool(context, 'harvest_field')) {
    const fieldId = String(
      mature['fieldId'] ?? mature['field_id'] ?? mature['id'] ?? 'A field',
    );
    const crop = mature['cropId'] ?? mature['crop'];
    suggestions.push(
      makeSuggestion({
        id: 'harvest',
        title: 'Harvest a field',
        detail: `${fieldId} looks ready${typeof crop === 'string' ? ` (${humanLabel(crop, crop)})` : ''}${matureFields.length > 1 ? `; ${matureFields.length} fields are ready in all` : ''}.`,
        actionId: 'harvest',
        priority: PRIORITY.timely,
      }),
    );
  }

  const bare = fields.find(
    (field) => field['cropId'] === undefined && field['crop'] === undefined,
  );
  if (bare !== undefined && availableTool(context, 'plant_field')) {
    suggestions.push(
      makeSuggestion({
        id: 'plant',
        title: 'Plant a crop',
        detail: `${String(bare['fieldId'] ?? bare['field_id'] ?? 'A field')} is empty.`,
        actionId: 'plant',
        priority: PRIORITY.opportunity,
      }),
    );
  }

  if (herds.length > 0 && availableTool(context, 'manage_livestock')) {
    suggestions.push(
      makeSuggestion({
        id: 'feed',
        title: 'Feed a herd',
        detail: `${herds.length} herd${herds.length === 1 ? '' : 's'} on the farm.`,
        actionId: 'feed',
        priority: PRIORITY.opportunity,
      }),
    );
  }

  const FORAGE_CROP = /alfalfa|cover ?mix|hay|forage|silage/i;
  const forageField = fields.find((field) => {
    const crop = field['cropId'] ?? field['crop'];
    return typeof crop === 'string' && FORAGE_CROP.test(crop);
  });
  if (
    forageField !== undefined &&
    availableTool(context, 'start_work_order')
  ) {
    const fieldId = String(
      forageField['fieldId'] ?? forageField['field_id'] ?? 'A field',
    );
    suggestions.push(
      makeSuggestion({
        id: 'forage-mow',
        title: 'Put up forage',
        detail: `${fieldId} is in a forage crop; mow, rake and bale it while the weather holds.`,
        actionId: 'mow-forage',
        priority: PRIORITY.opportunity,
      }),
    );
  }

  const forageLot = lots.find((lot) => {
    const productId = lot['productId'];
    const quantity = lot['quantity'];
    return (
      typeof productId === 'string' &&
      /hay|forage|silage|straw/i.test(productId) &&
      typeof quantity === 'number' &&
      quantity > 0
    );
  });
  if (forageLot !== undefined && availableTool(context, 'sell_forage')) {
    suggestions.push(
      makeSuggestion({
        id: 'forage-sale',
        title: 'Sell stored forage',
        detail: `${String(forageLot['quantity'])} ${String(forageLot['unit'] ?? 'unit')} of ${String(forageLot['productId'])} is in store; check the forage bid before it weathers.`,
        actionId: 'sell-forage',
        priority: PRIORITY.opportunity,
      }),
    );
  }

  const seenWeather = new Set<string>();
  const seenPest = new Set<string>();
  for (const alert of alerts) {
    const kind = alertKind(alert);
    if (kind === 'pest') {
      if (seenPest.has('pest')) continue;
      seenPest.add('pest');
      suggestions.push(
        makeSuggestion({
          id: 'pest-scout',
          title: 'Scout the field',
          detail: alertDetail(
            alert,
            'Pest pressure is building; scout the field before it spreads.',
          ),
          actionId: 'scout',
          priority: PRIORITY.risk,
        }),
      );
      continue;
    }
    if (kind !== 'frost' && kind !== 'heat') continue;
    if (seenWeather.has(kind)) continue;
    seenWeather.add(kind);
    const actionId = weatherAction(kind);
    suggestions.push(
      makeSuggestion({
        id: `weather-${kind}`,
        title: `Protect the crop from ${kind}`,
        detail: alertDetail(
          alert,
          kind === 'frost'
            ? 'A frost warning is active; protect the crop before the next cold night.'
            : 'A heat warning is active; protect the crop before the next hot day.',
        ),
        priority: PRIORITY.risk,
        ...(actionId === undefined ? {} : { actionId }),
      }),
    );
  }

  const riskyLot = lots.find(
    (lot) =>
      lot['holdingWindowExceeded'] === true || lot['siloHeatingRisk'] === true,
  );
  if (riskyLot !== undefined) {
    const lotId =
      typeof riskyLot['lotId'] === 'string'
        ? riskyLot['lotId']
        : 'A stored lot';
    const reasons: string[] = [];
    if (riskyLot['holdingWindowExceeded'] === true) {
      reasons.push('is past its safe holding window');
    }
    if (riskyLot['siloHeatingRisk'] === true) {
      reasons.push('shows a silo heating risk');
    }
    suggestions.push(
      makeSuggestion({
        id: 'bin-heating',
        title: 'A lot is heating',
        detail: `${lotId} ${reasons.join(' and ')}. Dry or aerate it before it spoils.`,
        actionId: 'dry-grain',
        priority: PRIORITY.risk,
      }),
    );
  }

  const riskyHerd = herds.find((herd) => {
    const withdrawal = asRecord(herd['withdrawal']);
    return (
      herd['heatDanger'] === true ||
      herd['beddingDry'] === false ||
      withdrawal['blocked'] === true
    );
  });
  if (riskyHerd !== undefined) {
    const herdId =
      typeof riskyHerd['herdId'] === 'string'
        ? riskyHerd['herdId']
        : typeof riskyHerd['id'] === 'string'
          ? riskyHerd['id']
          : 'A herd';
    const heatDanger = riskyHerd['heatDanger'] === true;
    const staleBedding = riskyHerd['beddingDry'] === false;
    const thi = finiteNumber(riskyHerd['thi']);
    const actionId = heatDanger
      ? 'water'
      : staleBedding
        ? 'husbandry-bedding'
        : 'herd-status';
    const detail = heatDanger
      ? `${herdId} is showing heat stress${thi === undefined ? '' : ` at THI ${thi.toFixed(0)}, above the engine's 80 danger line`}; give shade and water now.`
      : staleBedding
        ? `${herdId} has stale bedding.`
        : `${herdId} is under a withdrawal block.`;
    suggestions.push(
      makeSuggestion({
        id: 'herd-risk',
        title: 'Check the herd',
        detail,
        actionId,
        priority: PRIORITY.risk,
      }),
    );
  }

  const layingHerd = herds.find((herd) => {
    const eggs = asRecord(herd['eggLay']);
    return (
      typeof eggs['uncollectedEggs'] === 'number' &&
      eggs['uncollectedEggs'] > 0
    );
  });
  if (
    layingHerd !== undefined &&
    availableTool(context, 'perform_species_chore')
  ) {
    const eggs = asRecord(layingHerd['eggLay']);
    suggestions.push(
      makeSuggestion({
        id: 'poultry-eggs',
        title: 'Collect eggs',
        detail: `${String(eggs['uncollectedEggs'])} egg(s) are waiting in the nest; collect them before they crack or the hens go broody.`,
        actionId: 'species-chore',
        priority: PRIORITY.timely,
      }),
    );
  }

  if (Array.isArray(neighbours) && neighbours.length > 0) {
    suggestions.push(
      makeSuggestion({
        id: 'neighbour-visit',
        title: 'Visit a neighbour',
        detail: `${neighbours.length} neighbour farm${neighbours.length === 1 ? '' : 's'} on the board; a visit builds standing and can surface local deals.`,
        priority: PRIORITY.opportunity,
      }),
    );
  }

  const todayWind = weatherDays[0]?.windMs;
  const tomorrowWind = weatherDays[1]?.windMs;
  const complaintWindLimit =
    context.desks?.community?.complaintWindThresholdMs;
  const driftWindLimit = complaintWindLimit ?? 8;
  if (
    todayWind !== undefined &&
    tomorrowWind !== undefined &&
    tomorrowWind >= driftWindLimit &&
    tomorrowWind > todayWind
  ) {
    suggestions.push(
      makeSuggestion({
        id: 'wind-shift',
        title: 'Spray window is closing',
        detail: `Wind rises from ${todayWind.toFixed(1)} to ${tomorrowWind.toFixed(1)} m/s, past the engine's ${driftWindLimit} m/s drift limit; spray today or wait for calm.`,
        actionId: 'spray',
        priority: PRIORITY.timely,
      }),
    );
  }

  const complainedNeighbours = Array.isArray(neighbours)
    ? neighbours.filter(
        (entry) => (finiteNumber(asRecord(entry)['complaints']) ?? 0) > 0,
      )
    : [];
  if (
    complainedNeighbours.length > 0 &&
    todayWind !== undefined &&
    complaintWindLimit !== undefined &&
    todayWind >= complaintWindLimit
  ) {
    suggestions.push(
      makeSuggestion({
        id: 'complaint-threshold',
        title: 'Complaint threshold reached',
        detail: `${complainedNeighbours.length} neighbour${complainedNeighbours.length === 1 ? '' : 's'} already complained and the wind is ${todayWind.toFixed(1)} m/s, at the engine's ${complaintWindLimit} m/s complaint threshold; hold the sprayer until it drops.`,
        actionId: 'spray',
        priority: PRIORITY.risk,
      }),
    );
  }

  const staleWildlife = wildlifeFieldChips(context.fields).find(
    (chip) => chip.stale,
  );
  if (staleWildlife !== undefined && availableTool(context, 'scout_wildlife')) {
    suggestions.push(
      makeSuggestion({
        id: 'wildlife-scout',
        title: 'Scout the wildlife again',
        detail: `${staleWildlife.fieldId} has a stale wildlife observation; installing a control is blocked until you scout.`,
        actionId: 'scout-wildlife',
        priority: PRIORITY.risk,
      }),
    );
  }

  const hives = apiaryHives(context);
  const needyHive = hives.find(
    (hive) =>
      hive.mite?.treatmentWindowOpen === true ||
      hive.waterStressed ||
      hive.splitReady ||
      (hive.starvationTicks ?? 0) > 0 ||
      (hive.winterFeedDeficitKg ?? 0) > 0,
  );
  if (needyHive !== undefined && availableTool(context, 'manage_bees')) {
    const need =
      (needyHive.starvationTicks ?? 0) > 0
        ? `no forage for ${needyHive.starvationTicks ?? 0} ticks; ${needyHive.syrupReserveKg ?? 0} kg of syrup is in reserve`
        : (needyHive.winterFeedDeficitKg ?? 0) > 0
          ? `${needyHive.winterFeedDeficitKg ?? 0} kg short of winter feed`
          : needyHive.mite?.treatmentWindowOpen === true
            ? 'the mite treatment window is open'
            : needyHive.waterStressed
              ? 'the hive is short of water'
              : 'a split is ready';
    suggestions.push(
      makeSuggestion({
        id: 'apiary-care',
        title: 'Check the hives',
        detail: `${needyHive.colonyId} needs attention: ${need}.`,
        actionId: 'manage-bees',
        priority: PRIORITY.opportunity,
      }),
    );
  }

  const sessionDay = context.session?.day;
  // Expiring information references (advice signals, subscriptions): the
  // record projection carries the expiry day, so the card can name the days
  // left instead of leaving staleness to a tooltip in another desk.
  const expiringReference =
    sessionDay === undefined
      ? undefined
      : context.records
          .flatMap((record) => {
            if (!/advice|advisory|signal|subscription/i.test(record.kind)) {
              return [];
            }
            const fields = asRecord(record.fields);
            const expiresDay = finiteNumber(
              fields['expiresDay'] ??
                fields['expiryDay'] ??
                fields['endDay'] ??
                fields['expires'],
            );
            if (expiresDay === undefined) return [];
            const daysLeft = expiresDay - sessionDay;
            if (daysLeft < 0 || daysLeft > 14) return [];
            return [
              {
                kind: record.kind,
                label: record.label ?? humanLabel(record.kind, 'reference'),
                daysLeft,
              },
            ];
          })
          .sort((left, right) => left.daysLeft - right.daysLeft)[0];
  if (expiringReference !== undefined) {
    suggestions.push(
      makeSuggestion({
        id: 'expiring-reference',
        title: 'An information reference expires soon',
        detail: `${expiringReference.label} (${humanLabel(expiringReference.kind, 'reference')}) expires in ${expiringReference.daysLeft} day(s); renew it before it lapses so its readings do not go stale.`,
        priority: PRIORITY.timely,
      }),
    );
  }
  const bloomWindow = hives
    .flatMap((hive) => hive.bloomCalendar)
    .filter(
      (window) =>
        !window.active &&
        sessionDay !== undefined &&
        window.startDay > sessionDay &&
        window.startDay - sessionDay <= 7,
    )
    .sort((left, right) => left.startDay - right.startDay)[0];
  if (
    bloomWindow !== undefined &&
    sessionDay !== undefined &&
    availableTool(context, 'manage_bees')
  ) {
    const days = bloomWindow.startDay - sessionDay;
    suggestions.push(
      makeSuggestion({
        id: 'apiary-bloom',
        title: 'A bloom is about to open',
        detail: `Bloom opens in ${days} day${days === 1 ? '' : 's'} and runs to day ${bloomWindow.endDay}; ${hives.length} hive${hives.length === 1 ? '' : 's'} are on the farm - check water and mite treatment before it starts.`,
        actionId: 'manage-bees',
        priority: PRIORITY.timely,
      }),
    );
  }

  const readyPond = (context.desks?.ponds ?? []).find(
    (pond) => pond.harvestReady,
  );
  if (readyPond !== undefined && availableTool(context, 'harvest_fish_pond')) {
    suggestions.push(
      makeSuggestion({
        id: 'pond-harvest',
        title: 'Harvest the fish pond',
        detail: `${readyPond.id} is harvest ready${
          readyPond.grade === undefined ? '' : ` at grade ${readyPond.grade}`
        }; open the harvest work order and bring the fish in.`,
        actionId: 'harvest-fish-pond',
        priority: PRIORITY.opportunity,
      }),
    );
  }

  const dirtySprayer = sprayer?.machines.find(
    (machine) => machine.residueProductId !== undefined,
  );
  if (dirtySprayer !== undefined && availableTool(context, 'manage_sprayer')) {
    suggestions.push(
      makeSuggestion({
        id: 'sprayer-residue',
        title: 'Clean the sprayer',
        detail: `${dirtySprayer.machineId} carries ${dirtySprayer.residueProductId ?? 'chemical'} residue; clean before the next load.`,
        actionId: 'tool:manage_sprayer',
        priority: PRIORITY.risk,
      }),
    );
  }

  const expiredNotice = sprayer?.notices.find((notice) => notice.expired);
  if (expiredNotice !== undefined && availableTool(context, 'manage_sprayer')) {
    suggestions.push(
      makeSuggestion({
        id: 'pollinator-notice-expired',
        title: 'Renotify the apiary',
        detail: `${expiredNotice.fieldId} has an expired notice; notify again before a bloom spray.`,
        actionId: 'tool:manage_sprayer',
        priority: PRIORITY.risk,
      }),
    );
  }

  const savedSeedLot = seedLots.find((lot) => lot.savedSeed);
  if (savedSeedLot !== undefined && availableTool(context, 'relicense_seed')) {
    suggestions.push(
      makeSuggestion({
        id: 'saved-seed',
        title: 'Saved seed is licence-blocked',
        detail: `${savedSeedLot.lotId}: planting is refused until the lot is relicensed or certified seed is bought.`,
        actionId: 'tool:relicense_seed',
        priority: PRIORITY.risk,
      }),
    );
  }

  const shortIsolation = seedLots.find((lot) => lot.isolationMet === false);
  if (
    shortIsolation !== undefined &&
    availableTool(context, 'record_isolation')
  ) {
    suggestions.push(
      makeSuggestion({
        id: 'seed-isolation-short',
        title: 'Isolation is short',
        detail: `${shortIsolation.lotId}: ${shortIsolation.isolationMeasuredM ?? '?'} m of ${shortIsolation.isolationRequiredM ?? '?'} m; file evidence or move the block.`,
        actionId: 'tool:record_isolation',
        priority: PRIORITY.timely,
      }),
    );
  }

  const readyHerd = herds.find((herd) => {
    const nutrition = asRecord(asRecord(herd['detail'])['nutrition']);
    return nutrition['readyForMarket'] === true;
  });
  if (readyHerd !== undefined) {
    const head = finiteNumber(readyHerd['head']);
    const weight = finiteNumber(readyHerd['avgWeightKg']);
    suggestions.push(
      makeSuggestion({
        id: 'herd-ready',
        title: 'A pen is ready to sell',
        detail: `${String(readyHerd['herdId'] ?? readyHerd['id'] ?? 'A herd')} is at market weight${weight === undefined ? '' : ` (${weight.toFixed(0)} kg average)`}${head === undefined ? '' : `, ${head} head`}; book a sale.`,
        actionId: 'sell-livestock',
        priority: PRIORITY.opportunity,
      }),
    );
  }

  const wetLot = lots.find((lot) => {
    const hours = finiteNumber(lot['wetHoldingHours']);
    const limit = finiteNumber(lot['wetHoldingLimitHours']);
    return (
      hours !== undefined &&
      limit !== undefined &&
      limit > 0 &&
      hours >= limit * 0.8
    );
  });
  if (wetLot !== undefined && availableTool(context, 'manage_storage')) {
    const hours = finiteNumber(wetLot['wetHoldingHours']) ?? 0;
    const limit = finiteNumber(wetLot['wetHoldingLimitHours']) ?? 0;
    suggestions.push(
      makeSuggestion({
        id: 'wet-lot',
        title: 'Wet grain is running out of holding time',
        detail: `${String(wetLot['lotId'] ?? 'A lot')} has held ${hours.toFixed(1)} of ${limit.toFixed(1)} allowed wet hours; dry or aerate it before it spoils.`,
        actionId: 'dry-grain',
        priority: PRIORITY.risk,
      }),
    );
  }

  const perishableLot = lots.find((lot) => {
    const left = finiteNumber(lot['vaseLifeDaysRemaining']);
    const total = finiteNumber(lot['initialVaseLifeDays']);
    return (
      left !== undefined && total !== undefined && total > 0 && left <= total * 0.3
    );
  });
  if (perishableLot !== undefined) {
    const left = finiteNumber(perishableLot['vaseLifeDaysRemaining']) ?? 0;
    const total = finiteNumber(perishableLot['initialVaseLifeDays']) ?? 0;
    suggestions.push(
      makeSuggestion({
        id: 'lot-perishable',
        title: 'Cut flowers are near the end of vase life',
        detail: `${String(perishableLot['lotId'] ?? 'A lot')} has ${left.toFixed(1)} of ${total.toFixed(1)} vase-life days left; sell or cool it now.`,
        actionId: 'sell-spot',
        priority: PRIORITY.timely,
      }),
    );
  }

  const flowerCrop = context.desks?.flowerEnterprise?.byCrop.find(
    (crop) => crop.headroomBunches > 0 || crop.cullSharePct > 0,
  );
  if (flowerCrop !== undefined) {
    suggestions.push(
      makeSuggestion({
        id: 'flower-margin',
        title:
          flowerCrop.cullSharePct > 0
            ? 'Flower culls are eating the margin'
            : 'Flowers have market headroom',
        detail: `${flowerCrop.cropId}: ${flowerCrop.bunchesOnHand} bunch(es) on hand, ${flowerCrop.headroomBunches} before the demand cap, ${flowerCrop.cullSharePct.toFixed(0)}% culled.`,
        priority: PRIORITY.opportunity,
      }),
    );
  }

  const power = context.desks?.infrastructure?.power;
  const fuelDesk = context.desks?.equipment?.fuel;
  const tomorrow = weatherDays[1];
  const roughNight =
    tomorrow !== undefined &&
    (tomorrow.precipMm >= 10 || tomorrow.windMs >= 12);
  const lowGenerator =
    power !== null &&
    power !== undefined &&
    (power.gridUp === false || power.generatorReserveHours < 12);
  const lowFuel = fuelDesk !== undefined && fuelDesk.lowReserveCount > 0;
  if ((roughNight || lowGenerator) && (lowGenerator || lowFuel)) {
    const parts: string[] = [];
    if (power !== null && power !== undefined) {
      parts.push(
        power.gridUp
          ? `the generator has ${power.generatorReserveHours.toFixed(0)} h of fuel`
          : `the grid is down for ${power.outageDaysRemaining} day(s) and the generator has ${power.generatorReserveHours.toFixed(0)} h left`,
      );
    }
    if (fuelDesk !== undefined) {
      parts.push(
        `${fuelDesk.yardDieselL.toFixed(0)} L in the yard tank, ${fuelDesk.lowReserveCount} machine(s) low`,
      );
    }
    suggestions.push(
      makeSuggestion({
        id: 'power-reserve',
        title: roughNight
          ? 'Storm coming - check power and fuel'
          : 'Power reserve is thin',
        detail: `${roughNight && tomorrow !== undefined ? `${tomorrow.precipMm.toFixed(0)} mm and ${tomorrow.windMs.toFixed(0)} m/s are forecast tomorrow. ` : ''}${parts.join('; ')}.`,
        actionId: 'refuel',
        priority: PRIORITY.risk,
      }),
    );
  }

  const closingBatch = context.desks?.transplants?.batches.find(
    (batch) => batch.readyNow && batch.windowDaysRemaining <= 3,
  );
  if (
    closingBatch !== undefined &&
    availableTool(context, 'plant_transplants')
  ) {
    suggestions.push(
      makeSuggestion({
        id: 'transplant-window',
        title: 'A transplant window is closing',
        detail: `${closingBatch.batchId} (${closingBatch.cropId}) is ready with ${closingBatch.windowDaysRemaining} day(s) left in its window${closingBatch.expectedEstablishmentPct === undefined ? '' : `, about ${closingBatch.expectedEstablishmentPct.toFixed(0)}% expected establishment`}.`,
        actionId: 'plant-transplants',
        priority: PRIORITY.timely,
      }),
    );
  }

  const wetField = fields.find((field) => {
    const drainage = asRecord(field['drainage']);
    const wet = finiteNumber(drainage['wetSpotFraction']);
    return drainage['tileInstalled'] !== true && wet !== undefined && wet >= 0.15;
  });
  if (wetField !== undefined && availableTool(context, 'install_tile')) {
    const wet = finiteNumber(asRecord(wetField['drainage'])['wetSpotFraction']);
    suggestions.push(
      makeSuggestion({
        id: 'field-drainage',
        title: 'A field stays wet',
        detail: `${String(wetField['fieldId'] ?? wetField['field_id'] ?? wetField['id'] ?? 'A field')} has ${Math.round((wet ?? 0) * 100)}% wet spots and no tile; install drainage so it reopens sooner.`,
        actionId: 'install-tile',
        priority: PRIORITY.timely,
      }),
    );
  }

  const calendar = context.calendar;
  if (calendar !== undefined) {
    const todayOrdinal = calendar.yearIndex * 365 + calendar.day;
    const plantBack = fields.find((field) => {
      const untilDay = finiteNumber(field['plantBackUntilDay']);
      if (untilDay === undefined) return false;
      const untilYear =
        finiteNumber(field['plantBackUntilYear']) ?? calendar.yearIndex;
      return untilYear * 365 + untilDay > todayOrdinal;
    });
    if (plantBack !== undefined) {
      const untilDay = finiteNumber(plantBack['plantBackUntilDay']) ?? 0;
      const untilYear =
        finiteNumber(plantBack['plantBackUntilYear']) ?? calendar.yearIndex;
      const daysLeft = untilYear * 365 + untilDay - todayOrdinal;
      const interval = finiteNumber(plantBack['plantBackRequiredDays']);
      suggestions.push(
        makeSuggestion({
          id: 'plant-back',
          title: 'Planting is still blocked by a label',
          detail: `${String(plantBack['fieldId'] ?? plantBack['field_id'] ?? plantBack['id'] ?? 'A field')} cannot be planted for ${daysLeft} more day(s)${interval === undefined ? '' : ` (a ${interval}-day plant-back interval)`}.`,
          priority: PRIORITY.timely,
        }),
      );
    }
  }

  const weedyField = fields.find((field) => {
    const bank = finiteNumber(field['weedSeedbank']);
    return bank !== undefined && bank >= 0.3;
  });
  if (weedyField !== undefined && availableTool(context, 'weed_hoe')) {
    const bank = finiteNumber(weedyField['weedSeedbank']) ?? 0;
    suggestions.push(
      makeSuggestion({
        id: 'weed-pressure',
        title: 'Weed pressure is building',
        detail: `${String(weedyField['fieldId'] ?? weedyField['field_id'] ?? weedyField['id'] ?? 'A field')} carries a ${Math.round(bank * 100)}% weed seedbank; the engine docks up to 20% yield at full pressure. Hoe or spray before it sets seed.`,
        actionId: 'weed-hoe',
        priority: PRIORITY.opportunity,
      }),
    );
  }

  const pestRows = context.desks?.pest?.fieldPests ?? [];
  const pestWindow = (() => {
    for (const field of fields) {
      const fieldId = field['fieldId'] ?? field['field_id'] ?? field['id'];
      const stage = field['stage'] ?? field['growthStage'];
      if (typeof fieldId !== 'string' || typeof stage !== 'string') continue;
      const lowered = stage.toLowerCase();
      const row = pestRows.find((candidate) => candidate.fieldId === fieldId);
      const profile = row?.profiles.find((entry) =>
        (entry.susceptibleStages ?? []).some((susceptible) =>
          lowered.includes(susceptible.toLowerCase()),
        ),
      );
      if (row !== undefined && profile !== undefined) {
        return { fieldId, profile };
      }
    }
    return undefined;
  })();
  if (pestWindow !== undefined && availableTool(context, 'scout')) {
    suggestions.push(
      makeSuggestion({
        id: 'pest-window',
        title: 'A pest is in its susceptible window',
        detail: `${pestWindow.fieldId}: the crop is at a stage ${humanLabel(pestWindow.profile.name, 'a pest')} attacks; scout before the population builds past its action threshold.`,
        actionId: 'scout',
        priority: PRIORITY.opportunity,
      }),
    );
  }

  const marketPrices = (context.marketPrices ?? []).map(asRecord);
  const riskyMarketLot = lots.find((lot) => {
    const risky =
      lot['holdingWindowExceeded'] === true || lot['siloHeatingRisk'] === true;
    const productId = lot['productId'];
    return (
      risky &&
      typeof productId === 'string' &&
      marketPrices.some((price) => price['productId'] === productId)
    );
  });
  if (riskyMarketLot !== undefined) {
    const productId = String(riskyMarketLot['productId']);
    const price = marketPrices.find((row) => row['productId'] === productId);
    const priceCents = finiteNumber(price?.['priceCents']);
    const unit = typeof price?.['unit'] === 'string' ? price['unit'] : 'unit';
    suggestions.push(
      makeSuggestion({
        id: 'lot-disposition',
        title: 'Decide: dry, store or sell a lot',
        detail: `${String(riskyMarketLot['lotId'] ?? 'A lot')} is at risk; the ${humanLabel(productId, productId)} bid is ${priceCents === undefined ? 'not published' : `$${(priceCents / 100).toFixed(2)}/${unit}`}. Drying keeps it, selling clears it.`,
        actionId: 'sell-spot',
        priority: PRIORITY.timely,
      }),
    );
  }

  const waitingOrder = (context.workOrders ?? []).find(
    (order) => (order.fairness?.waitTicks ?? 0) > 0,
  );
  if (waitingOrder !== undefined && waitingOrder.fairness !== undefined) {
    const waitedDays = ticksToDays(waitingOrder.fairness.waitTicks);
    suggestions.push(
      makeSuggestion({
        id: 'work-queue-age',
        title: 'A work order is waiting',
        detail: `${humanLabel(waitingOrder.operation, waitingOrder.operation)} for ${waitingOrder.fieldId} has waited ${waitedDays.toFixed(1)} day(s)${waitingOrder.fairness.longestWaiting ? ' and is the oldest in the queue' : ''}.`,
        priority: PRIORITY.timely,
      }),
    );
  }

  const capacity = context.capacity;
  if (
    capacity !== undefined &&
    capacity.queued > 0 &&
    capacity.serviceableTrucks <= 1
  ) {
    suggestions.push(
      makeSuggestion({
        id: 'truck-shortage',
        title: 'Haul capacity is short',
        detail: `${capacity.queued} order(s) queued with ${capacity.serviceableTrucks} serviceable truck(s); hire or buy another truck.`,
        actionId: 'hire-market',
        priority: PRIORITY.opportunity,
      }),
    );
  }

  const contractorQuote =
    context.desks?.contractor?.quotes?.combineHarvest ??
    context.desks?.contractor?.quotes?.spraying;
  if (
    contractorQuote !== undefined &&
    contractorQuote.peakWeek !== undefined &&
    contractorQuote.nextAvailableWeek !== undefined &&
    contractorQuote.nextAvailableWeek !== null &&
    contractorQuote.nextAvailableWeek >= contractorQuote.peakWeek
  ) {
    suggestions.push(
      makeSuggestion({
        id: 'contractor-peak',
        title: 'Contractor capacity is near its peak',
        detail: `The next free week is ${contractorQuote.nextAvailableWeek}, at or past the seasonal peak (week ${contractorQuote.peakWeek}); book early or plan your own machine.`,
        priority: PRIORITY.opportunity,
      }),
    );
  }

  const expiringEvent = marketEvents.find((event) => {
    const expiresDay = finiteNumber(event['expiresDay']);
    return (
      expiresDay !== undefined &&
      sessionDay !== undefined &&
      expiresDay > sessionDay &&
      expiresDay - sessionDay <= 1
    );
  });
  if (expiringEvent !== undefined) {
    suggestions.push(
      makeSuggestion({
        id: 'market-event-closing',
        title: 'A market event closes tomorrow',
        detail: `${humanLabel(expiringEvent['name'], 'A market event')} expires after today; finish or price your sales before it turns.`,
        priority: PRIORITY.timely,
      }),
    );
  }

  const calibration = context.desks?.market?.forecastCalibration;
  if (
    calibration !== undefined &&
    calibration.count > 0 &&
    calibration.resolvedCount === 0
  ) {
    suggestions.push(
      makeSuggestion({
        id: 'forecast-unresolved',
        title: 'No forecast has resolved yet',
        detail: `${calibration.count} forecast subject(s) are open and none has resolved, so the spread is not published; treat the forecast as default quality until one settles.`,
        priority: PRIORITY.opportunity,
      }),
    );
  }

  const marketEvent = marketEvents[0];
  if (marketEvent !== undefined) {
    const name =
      typeof marketEvent['name'] === 'string'
        ? marketEvent['name']
        : 'A market event';
    suggestions.push(
      makeSuggestion({
        id: 'market-event',
        title: 'A market event is active',
        detail: `${name} is moving prices; review sales before it expires.`,
        priority: PRIORITY.timely,
      }),
    );
  }

  const fatiguedWorker = workers.find(
    (worker) =>
      typeof worker['fatigue'] === 'number' && worker['fatigue'] >= 70,
  );
  if (fatiguedWorker !== undefined) {
    suggestions.push(
      makeSuggestion({
        id: 'crew-rest',
        title: 'Rest the crew',
        detail: 'A worker is badly fatigued; rest them before the next shift.',
        priority: PRIORITY.risk,
      }),
    );
  }

  const seenAlertTools = new Set<string>();
  alerts.forEach((alert, index) => {
    const message = alert['message'];
    const enabling = alert['enablingTool'];
    if (typeof message !== 'string' || typeof enabling !== 'string') return;
    const tool = enabling.split(/\s/)[0] ?? enabling;
    if (!availableTool(context, tool)) return;
    if (seenAlertTools.has(tool)) return;
    seenAlertTools.add(tool);
    suggestions.push(
      makeSuggestion({
        id: `alert-${index}`,
        title: humanToolName(tool),
        detail: message.slice(0, 140),
        priority: PRIORITY.timely,
      }),
    );
  });

  const soon = deadlines.find(
    (deadline) =>
      typeof deadline['daysUntil'] === 'number' && deadline['daysUntil'] <= 7,
  );
  if (soon !== undefined) {
    const amount = finiteNumber(soon['amountCents']);
    suggestions.push(
      makeSuggestion({
        id: 'deadline',
        title: deadlineTitle(soon['kind']),
        detail: `${humanLabel(soon['kind'], 'A deadline')} is due in ${String(soon['daysUntil'])} day(s)${amount === undefined ? '' : ` for $${(amount / 100).toFixed(2)}`}.`,
        priority: PRIORITY.timely,
      }),
    );
  }

  // Power reserve: the same assessment the Power panel shows, surfaced as a
  // suggestion so a low reserve or an open alert is visible before a night run.
  const powerReadout = powerSummary(
    powerAssets(context.machines ?? [], context.records ?? []),
  );
  const powerRisk = outageRisk(powerReadout, powerAlerts(context.records ?? []));
  if (powerRisk !== 'ok') {
    suggestions.push(
      makeSuggestion({
        id: 'power-risk',
        title:
          powerRisk === 'risk'
            ? 'Power supply is at risk'
            : 'Check the power reserve',
        detail:
          powerRisk === 'risk'
            ? 'A high-severity power alert is open; refuel or confirm backup before the next night run.'
            : 'The fuel reserve is low or no backup is reported; refuel before an outage strands automation.',
        actionId: 'refuel',
        priority: powerRisk === 'risk' ? PRIORITY.risk : PRIORITY.timely,
      }),
    );
  }

  suggestions.push(
    makeSuggestion({
      id: 'advance',
      title: 'Finish the phase',
      detail: 'Nothing urgent is waiting.',
      actionId: 'advance-phase',
      priority: PRIORITY.opportunity,
    }),
  );

  return take(
    uniqueBy(
      sortBy(suggestions, (suggestion) => suggestion.priority),
      (suggestion) => suggestion.id,
    ),
    Math.max(0, Math.min(limit, MAX_SUGGESTIONS)),
  );
}
