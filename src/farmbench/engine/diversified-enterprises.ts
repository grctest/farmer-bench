/**
 * This-year profit enterprises: agritourism, field-to-energy conversion and
 * on-farm biogas.
 *
 * All state is additive and optional. Energy sites are recorded on the field
 * and as structures (so NAV and forced-liquidation haircuts already apply),
 * and energy revenue pays against a recorded contract rather than a hidden
 * oracle. Sales and revenue post through the ledger like other enterprises.
 */
import type { SimClock } from './clock.ts';
import { adjustNeighbourStanding } from './community.ts';
import { DIRECT_LABOUR_CENTS_PER_HOUR } from './direct-channels.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { powerAvailable } from './power-system.ts';
import { nonCropCoverageForAgritourism } from './programs.ts';
import { applyNutrients } from './soil.ts';
import type { FarmState } from './state/types.ts';

/** Published agritourism offerings (provisional bands). */
// @lat: [[enterprise-economics#Enterprise economics#Ancillary income]]
export const AGRITOURISM_OFFERINGS = {
  u_pick: {
    id: 'u_pick',
    label: 'U-pick day',
    pricePerHeadCents: 1800,
    labourMinutesPerHead: 6,
    maxHeadsPerDay: 60,
    seasonStartDay: 150,
    seasonEndDay: 280,
    standingDelta: 1,
  },
  farm_tours: {
    id: 'farm_tours',
    label: 'Guided farm tour',
    pricePerHeadCents: 1200,
    labourMinutesPerHead: 10,
    maxHeadsPerDay: 40,
    seasonStartDay: 90,
    seasonEndDay: 300,
    standingDelta: 1,
  },
  school_visits: {
    id: 'school_visits',
    label: 'School visit',
    pricePerHeadCents: 900,
    labourMinutesPerHead: 14,
    maxHeadsPerDay: 30,
    seasonStartDay: 120,
    seasonEndDay: 270,
    standingDelta: 2,
  },
  harvest_dinner: {
    id: 'harvest_dinner',
    label: 'Harvest dinner',
    pricePerHeadCents: 5500,
    labourMinutesPerHead: 25,
    maxHeadsPerDay: 24,
    seasonStartDay: 220,
    seasonEndDay: 320,
    standingDelta: 2,
  },
} as const;

/** One agritourism offering id. */
export type AgritourismOfferingId = keyof typeof AGRITOURISM_OFFERINGS;

/** Energy technologies that can replace a field's crop use. */
export const ENERGY_TECHNOLOGIES = ['solar', 'wind'] as const;
export type EnergyTechnology = (typeof ENERGY_TECHNOLOGIES)[number];

/** Published per-acre energy economics (provisional). */
export const ENERGY_ECONOMICS: Readonly<
  Record<
    EnergyTechnology,
    { capitalCentsPerAcre: number; annualRevenueCentsPerAcre: number }
  >
> = {
  solar: { capitalCentsPerAcre: 900_000, annualRevenueCentsPerAcre: 120_000 },
  wind: { capitalCentsPerAcre: 1_400_000, annualRevenueCentsPerAcre: 160_000 },
};

/** One hosted event. */
export interface AgritourismEvent {
  readonly id: string;
  readonly offeringId: AgritourismOfferingId;
  readonly heads: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly revenueCents: number;
  readonly labourCostCents: number;
}

/** One converted field's energy installation. */
export interface EnergySite {
  readonly id: string;
  readonly fieldId: string;
  readonly technology: EnergyTechnology;
  readonly acres: number;
  readonly installedYearIndex: number;
  readonly installedDay: number;
  readonly capitalCents: number;
  readonly annualRevenueCents: number;
  readonly lastSettledYearIndex?: number;
  readonly decommissionLiabilityCents: number;
}

/** One installed digester. */
export interface DigesterState {
  readonly id: string;
  readonly installedYearIndex: number;
  readonly installedDay: number;
  readonly capitalCents: number;
  readonly annualRevenueCents: number;
  readonly lastSettledYearIndex?: number;
}

/** Diversified enterprise collection on extended state. */
export interface DiversifiedEnterprisesState {
  readonly events: readonly AgritourismEvent[];
  readonly energySites: readonly EnergySite[];
  readonly digesters: readonly DigesterState[];
}

/** Upper bounds on retained records. */
export const MAX_AGRITOURISM_EVENTS = 40;
export const MAX_ENERGY_SITES = 20;

/** Minimum herd size to justify a digester. */
export const DIGESTER_MIN_HEAD = 100;

export const MAX_AGRITOURISM_HEADS_PER_DAY = 80;

export const MAX_AGRITOURISM_OWNER_HOURS_PER_DAY = 8;

export const DIVERSIFIED_RESALE_SHARE = 0.6;

export const DIVERSIFIED_DECOMMISSION_SHARE = 0.1;

/** Extended-systems augmentation (additive and optional). */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly diversified?: DiversifiedEnterprisesState;
  }
}

/** True when a string names a published agritourism offering. */
export function isAgritourismOffering(
  value: string,
): value is AgritourismOfferingId {
  return Object.hasOwn(AGRITOURISM_OFFERINGS, value);
}

/** True when a string names an energy technology. */
export function isEnergyTechnology(value: string): value is EnergyTechnology {
  return (ENERGY_TECHNOLOGIES as readonly string[]).includes(value);
}

function collection(state: FarmState): DiversifiedEnterprisesState {
  return (
    state.extendedSystems?.diversified ?? {
      events: [],
      energySites: [],
      digesters: [],
    }
  );
}

/** Result of a diversified enterprise action. */
export type EnterpriseResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly revenueCents: number;
      readonly data?: Record<string, unknown>;
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data?: Record<string, unknown>;
    };

export function energyPaybackYears(technology: EnergyTechnology): number {
  const economics = ENERGY_ECONOMICS[technology];
  return economics.capitalCentsPerAcre / economics.annualRevenueCentsPerAcre;
}

export function energyNavDeltaCentsPerAcre(
  technology: EnergyTechnology,
): number {
  const economics = ENERGY_ECONOMICS[technology];
  const resale = Math.round(
    economics.capitalCentsPerAcre * DIVERSIFIED_RESALE_SHARE,
  );
  const decommission = Math.round(
    economics.capitalCentsPerAcre * DIVERSIFIED_DECOMMISSION_SHARE,
  );
  return (
    resale +
    economics.annualRevenueCentsPerAcre -
    economics.capitalCentsPerAcre -
    decommission
  );
}

export function diversifiedDecommissionLiabilityCents(
  state: FarmState,
): number {
  return collection(state).energySites.reduce(
    (total, site) => total + site.decommissionLiabilityCents,
    0,
  );
}

/** Hosts one agritourism event, charging labour and paying a gross revenue. */
export function hostAgritourism(
  state: FarmState,
  offeringId: AgritourismOfferingId,
  heads: number,
  clock: SimClock,
): EnterpriseResult {
  const offering = AGRITOURISM_OFFERINGS[offeringId];
  if (offering === undefined) return { ok: false, code: 'UNKNOWN_PROGRAM' };
  if (
    !Number.isSafeInteger(heads) ||
    heads < 1 ||
    heads > offering.maxHeadsPerDay
  ) {
    return { ok: false, code: 'CAPACITY_EXCEEDED' };
  }
  if (
    clock.day < offering.seasonStartDay ||
    clock.day > offering.seasonEndDay
  ) {
    return { ok: false, code: 'OUT_OF_SEASON' };
  }
  // Large public events need active non-crop liability cover, not a crop policy.
  if (!nonCropCoverageForAgritourism(state, heads)) {
    return {
      ok: false,
      code: 'INSURANCE_REQUIRED',
      data: { enablingTool: 'enroll_non_crop_policy' },
    };
  }
  const current = collection(state);
  const todaysEvents = current.events.filter(
    (event) => event.yearIndex === clock.yearIndex && event.day === clock.day,
  );
  const bookedHeads = todaysEvents.reduce(
    (total, event) => total + event.heads,
    0,
  );
  const bookedOwnerHours = todaysEvents.reduce(
    (total, event) =>
      total +
      (AGRITOURISM_OFFERINGS[event.offeringId].labourMinutesPerHead *
        event.heads) /
        60,
    0,
  );
  const ownerHours = (offering.labourMinutesPerHead * heads) / 60;
  if (
    bookedHeads + heads > MAX_AGRITOURISM_HEADS_PER_DAY ||
    bookedOwnerHours + ownerHours > MAX_AGRITOURISM_OWNER_HOURS_PER_DAY
  ) {
    return {
      ok: false,
      code: 'CAPACITY_EXCEEDED',
      data: {
        day: clock.day,
        heads,
        bookedHeads,
        maxHeadsPerDay: MAX_AGRITOURISM_HEADS_PER_DAY,
        ownerHours,
        maxOwnerHoursPerDay: MAX_AGRITOURISM_OWNER_HOURS_PER_DAY,
      },
    };
  }
  if (current.events.length >= MAX_AGRITOURISM_EVENTS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const standing = state.neighbours?.[0]?.standing ?? 100;
  const standingFactor = Math.max(0.8, Math.min(1.2, 0.9 + standing / 1000));
  const revenueCents = Math.round(
    offering.pricePerHeadCents * heads * standingFactor,
  );
  const labourCostCents = Math.round(
    (offering.labourMinutesPerHead * heads * DIRECT_LABOUR_CENTS_PER_HOUR) / 60,
  );
  if (state.finance.cashCents < labourCostCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const revenueLedger = postLedgerEntry(
    state.ledger,
    clock,
    `Agritourism revenue: ${offering.label}`,
    [
      { accountId: 'cash', direction: 'debit', amountCents: revenueCents },
      {
        accountId: 'other_income',
        direction: 'credit',
        amountCents: revenueCents,
      },
    ],
  );
  const ledger = postLedgerEntry(
    revenueLedger,
    clock,
    `Agritourism labour: ${offering.label}`,
    [
      {
        accountId: 'custom_work',
        direction: 'debit',
        amountCents: labourCostCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: labourCostCents },
    ],
  );
  const host = adjustNeighbourStanding(
    state,
    state.neighbours?.[0]?.id ?? '',
    offering.standingDelta,
    clock,
  );
  const event: AgritourismEvent = {
    id: `AGRI-${clock.yearIndex}-${current.events.length + 1}`,
    offeringId,
    heads,
    yearIndex: clock.yearIndex,
    day: clock.day,
    revenueCents,
    labourCostCents,
  };
  return {
    ok: true,
    revenueCents,
    state: {
      ...host,
      ledger,
      finance: {
        ...host.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...host.extendedSystems,
        diversified: { ...current, events: [...current.events, event] },
      },
    },
  };
}

/** Converts a field from cropping to an energy installation. */
export function convertFieldToEnergy(
  state: FarmState,
  fieldId: string,
  technology: EnergyTechnology,
  clock: SimClock,
): EnterpriseResult {
  const economics = ENERGY_ECONOMICS[technology];
  if (economics === undefined) return { ok: false, code: 'VALIDATION_ERROR' };
  const index = state.fields.findIndex((field) => field.id === fieldId);
  const field = state.fields[index];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  if (field.cropStand !== undefined) {
    return {
      ok: false,
      code: 'FIELD_HAS_CROP',
      data: { enablingTool: 'terminate_crop' },
    };
  }
  if (field.energyUse !== undefined) {
    return { ok: false, code: 'ALREADY_CONVERTED' };
  }
  const current = collection(state);
  if (current.energySites.length >= MAX_ENERGY_SITES) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const capitalCents = Math.round(field.acres * economics.capitalCentsPerAcre);
  if (state.finance.cashCents < capitalCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const annualRevenueCents = Math.round(
    field.acres * economics.annualRevenueCentsPerAcre,
  );
  const decommissionLiabilityCents = Math.round(
    capitalCents * DIVERSIFIED_DECOMMISSION_SHARE,
  );
  let ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Field conversion to ${technology}: ${fieldId}`,
    [
      { accountId: 'equipment', direction: 'debit', amountCents: capitalCents },
      { accountId: 'cash', direction: 'credit', amountCents: capitalCents },
    ],
  );
  ledger = postLedgerEntry(
    ledger,
    clock,
    `Decommission liability: ${fieldId}`,
    [
      {
        accountId: 'losses',
        direction: 'debit',
        amountCents: decommissionLiabilityCents,
      },
      {
        accountId: 'accounts_payable',
        direction: 'credit',
        amountCents: decommissionLiabilityCents,
      },
    ],
  );
  const site: EnergySite = {
    id: `ENERGY-${clock.yearIndex}-${current.energySites.length + 1}`,
    fieldId,
    technology,
    acres: field.acres,
    installedYearIndex: clock.yearIndex,
    installedDay: clock.day,
    capitalCents,
    annualRevenueCents,
    decommissionLiabilityCents,
  };
  const fields = [...state.fields];
  fields[index] = {
    ...field,
    energyUse: {
      technology,
      installedYearIndex: clock.yearIndex,
      installedDay: clock.day,
    },
  };
  return {
    ok: true,
    revenueCents: 0,
    state: {
      ...state,
      fields,
      structures: [
        ...state.structures,
        {
          id: site.id,
          name: `${technology} energy installation`,
          capacity: Math.round(field.acres),
          capacityUnit: 'acres',
          condition: 100,
          resaleValueCents: Math.round(capitalCents * DIVERSIFIED_RESALE_SHARE),
        },
      ],
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...state.extendedSystems,
        diversified: {
          ...current,
          energySites: [...current.energySites, site],
        },
      },
    },
    data: {
      siteId: site.id,
      technology,
      capitalCents,
      annualRevenueCents,
      paybackYears: energyPaybackYears(technology),
      navDeltaCents: energyNavDeltaCentsPerAcre(technology) * field.acres,
      decommissionLiabilityCents,
      decommissionLiabilityTotalCents:
        decommissionLiabilityCents +
        current.energySites.reduce(
          (total, existing) => total + existing.decommissionLiabilityCents,
          0,
        ),
    },
  };
}

/** Settles one year of contracted energy revenue per site. */
export function settleEnergyContracts(
  state: FarmState,
  clock: SimClock,
): EnterpriseResult {
  const current = collection(state);
  const due = current.energySites.filter(
    (site) => site.lastSettledYearIndex !== clock.yearIndex,
  );
  if (due.length === 0) {
    return current.energySites.length === 0
      ? {
          ok: false,
          code: 'NO_ENERGY_SITES',
          data: { enablingTool: 'convert_field_to_energy' },
        }
      : { ok: false, code: 'ALREADY_SETTLED' };
  }
  const revenueCents = due.reduce(
    (total, site) => total + site.annualRevenueCents,
    0,
  );
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    'On-farm energy contract settlement',
    [
      { accountId: 'cash', direction: 'debit', amountCents: revenueCents },
      {
        accountId: 'other_income',
        direction: 'credit',
        amountCents: revenueCents,
      },
    ],
  );
  const sites = new Set(due.map((site) => site.id));
  return {
    ok: true,
    revenueCents,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...state.extendedSystems,
        diversified: {
          ...current,
          energySites: current.energySites.map((site) =>
            sites.has(site.id)
              ? { ...site, lastSettledYearIndex: clock.yearIndex }
              : site,
          ),
        },
      },
    },
  };
}

/** Builds a digester once the herd is large enough to feed it. */
export function buildDigester(
  state: FarmState,
  clock: SimClock,
): EnterpriseResult {
  const head = state.livestock.reduce((total, herd) => total + herd.head, 0);
  if (head < DIGESTER_MIN_HEAD) {
    return {
      ok: false,
      code: 'SCALE_NOT_MET',
      data: {
        requiredHead: DIGESTER_MIN_HEAD,
        currentHead: head,
        navDeltaCents:
          400_000 +
          Math.round(6_000_000 * DIVERSIFIED_RESALE_SHARE) -
          6_000_000,
        enablingTool: 'buy_livestock',
      },
    };
  }
  if (!powerAvailable(state)) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      data: {
        reason: 'power_unavailable',
        enablingTool: 'report_grid_outage',
      },
    };
  }
  const current = collection(state);
  if (current.digesters.length > 0) {
    return { ok: false, code: 'ALREADY_BUILT' };
  }
  const capitalCents = 6_000_000;
  if (state.finance.cashCents < capitalCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const ledger = postLedgerEntry(state.ledger, clock, 'On-farm digester', [
    { accountId: 'equipment', direction: 'debit', amountCents: capitalCents },
    { accountId: 'cash', direction: 'credit', amountCents: capitalCents },
  ]);
  const digester: DigesterState = {
    id: `DIGESTER-${clock.yearIndex}-1`,
    installedYearIndex: clock.yearIndex,
    installedDay: clock.day,
    capitalCents,
    annualRevenueCents: 400_000,
  };
  return {
    ok: true,
    revenueCents: 0,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      structures: [
        ...state.structures,
        {
          id: digester.id,
          name: 'Anaerobic digester',
          capacity: head,
          capacityUnit: 'head',
          condition: 100,
          resaleValueCents: Math.round(capitalCents * DIVERSIFIED_RESALE_SHARE),
        },
      ],
      extendedSystems: {
        ...state.extendedSystems,
        diversified: { ...current, digesters: [digester] },
      },
    },
    data: {
      digesterId: digester.id,
      capitalCents,
      annualRevenueCents: digester.annualRevenueCents,
      navDeltaCents:
        digester.annualRevenueCents +
        Math.round(capitalCents * DIVERSIFIED_RESALE_SHARE) -
        capitalCents,
    },
  };
}

/** Settles one year of biogas revenue for an installed digester. */
export function settleBiogasRevenue(
  state: FarmState,
  clock: SimClock,
): EnterpriseResult {
  const current = collection(state);
  const digester = current.digesters[0];
  if (digester === undefined) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      data: { enablingTool: 'build_digester' },
    };
  }
  if (digester.lastSettledYearIndex === clock.yearIndex) {
    return { ok: false, code: 'ALREADY_SETTLED' };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    'Biogas contract settlement',
    [
      {
        accountId: 'cash',
        direction: 'debit',
        amountCents: digester.annualRevenueCents,
      },
      {
        accountId: 'other_income',
        direction: 'credit',
        amountCents: digester.annualRevenueCents,
      },
    ],
  );
  return {
    ok: true,
    revenueCents: digester.annualRevenueCents,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...state.extendedSystems,
        diversified: {
          ...current,
          digesters: [{ ...digester, lastSettledYearIndex: clock.yearIndex }],
        },
      },
    },
  };
}

/** Applies digestate nutrients to a field, reusing the soil nutrient path. */
export function applyDigestate(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
): EnterpriseResult {
  if (collection(state).digesters.length === 0) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      data: { enablingTool: 'build_digester' },
    };
  }
  const index = state.fields.findIndex((field) => field.id === fieldId);
  const field = state.fields[index];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  if (field.energyUse !== undefined) {
    return { ok: false, code: 'FIELD_IS_ENERGY_SITE' };
  }
  const head = state.livestock.reduce((total, herd) => total + herd.head, 0);
  const nitrogenKgHa = Math.max(1, Math.round(head * 0.02));
  const fields = [...state.fields];
  fields[index] = {
    ...field,
    soil: applyNutrients(field.soil, { nitrogenKgHa }),
    residueKgHa: (field.residueKgHa ?? 0) + head * 0.5,
    ...(clock.phase === 'night'
      ? {}
      : {
          lastDigestateDay: clock.day,
          lastDigestateYearIndex: clock.yearIndex,
        }),
  };
  return { ok: true, revenueCents: 0, state: { ...state, fields } };
}
