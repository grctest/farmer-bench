import type { EntityRecordView } from '@/api/types.ts';

// @lat: [[web-client#Web client#Game logic#Competitor board]]
type Scalar = string | number | boolean;
type Facts = Readonly<Record<string, Scalar>>;

const COMPETITOR_KIND = /neighbour|neighbor|competitor/i;

function factsOf(record: EntityRecordView): Facts {
  return record.fields ?? {};
}

function toNumber(value: unknown): number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function firstString(facts: Facts, pattern: RegExp): string | undefined {
  for (const [key, value] of Object.entries(facts)) {
    if (!pattern.test(key)) continue;
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

function firstNumber(
  facts: Facts,
  pattern: RegExp,
  exclude?: RegExp,
): number | undefined {
  for (const [key, value] of Object.entries(facts)) {
    if (!pattern.test(key)) continue;
    if (exclude?.test(key) ?? false) continue;
    const parsed = toNumber(value);
    if (parsed !== undefined) return parsed;
  }
  return undefined;
}

export interface CompetitorRow {
  readonly id: string;
  readonly kind: string;
  readonly label?: string;
  readonly navCents?: number;
  readonly standing?: number;
  readonly band?: string;
}

/** Neighbour and competitor records with their published comparison fields. */
export function competitorRows(
  records: readonly EntityRecordView[],
): CompetitorRow[] {
  return records
    .filter((record) => COMPETITOR_KIND.test(record.kind))
    .map((record) => {
      const facts = factsOf(record);
      const navCents = firstNumber(facts, /navCents|netWorthCents/i);
      const standing = firstNumber(facts, /standing|reputation|score/i);
      const band = firstString(facts, /band|rating|tier/i);
      return {
        id: record.id,
        kind: record.kind,
        ...(record.label === undefined ? {} : { label: record.label }),
        ...(navCents === undefined ? {} : { navCents }),
        ...(standing === undefined ? {} : { standing }),
        ...(band === undefined ? {} : { band }),
      };
    });
}

export const UNOFFICIAL_NAV_NOTE =
  'unofficial neighbour estimate for context only; never part of the official score';

export interface RelativeNavRow {
  readonly id: string;
  readonly label?: string;
  readonly navCents?: number;
  readonly deltaCents?: number;
  readonly ratio?: number;
  readonly note: string;
}

/**
 * Neighbour NAV beside the farm's NAV. Every row is labelled unofficial: this
 * is context, never a score, and it is kept out of the official standings.
 */
export function relativeNav(
  rows: readonly CompetitorRow[],
  myNavCents: number | undefined,
): RelativeNavRow[] {
  return rows.map((row) => {
    const base = {
      id: row.id,
      ...(row.label === undefined ? {} : { label: row.label }),
      ...(row.navCents === undefined ? {} : { navCents: row.navCents }),
    };
    if (row.navCents === undefined) {
      return {
        ...base,
        note: `${UNOFFICIAL_NAV_NOTE}; no neighbour NAV published`,
      };
    }
    if (myNavCents === undefined || myNavCents <= 0) {
      return {
        ...base,
        note: `${UNOFFICIAL_NAV_NOTE}; no farm NAV to compare against`,
      };
    }
    return {
      ...base,
      deltaCents: row.navCents - myNavCents,
      ratio: Math.round((row.navCents / myNavCents) * 100) / 100,
      note: UNOFFICIAL_NAV_NOTE,
    };
  });
}

export type CapacityDrawerKind = 'elevator' | 'contractor' | 'broker';

export interface CapacityDrawerRow {
  readonly id: string;
  readonly owner?: string;
  readonly capacity?: number;
  readonly booked?: number;
  /** Units the farm itself reserved; kept apart from the pooled NPC total. */
  readonly farmBooked?: number;
  /** Farm units as a percent of capacity, only when both are reported. */
  readonly playerSharePct?: number;
  readonly available?: number;
  readonly crewDays?: number;
  readonly day?: number;
}

export interface CapacityDrawer {
  readonly kind: CapacityDrawerKind;
  readonly rows: readonly CapacityDrawerRow[];
}

const DRAWER_KINDS: readonly (readonly [CapacityDrawerKind, RegExp])[] = [
  ['elevator', /elevator|slot/i],
  ['contractor', /contractor|crew/i],
  ['broker', /broker/i],
];

/**
 * Capacity records grouped into elevator, contractor and broker drawers.
 * Only drawers with at least one matching record are returned.
 */
export function capacityDrawers(
  records: readonly EntityRecordView[],
): CapacityDrawer[] {
  const drawers: CapacityDrawer[] = [];
  for (const [kind, pattern] of DRAWER_KINDS) {
    const rows = records
      .filter((record) => pattern.test(record.kind))
      .map((record) => {
        const facts = factsOf(record);
        const owner = firstString(facts, /ownerId|owner|competitorId|buyerId/i);
        const capacity = firstNumber(
          facts,
          /capacityUnits|^capacity$|capacity/i,
        );
        const farmBooked = firstNumber(facts, /farmBooked/i);
        const booked = firstNumber(facts, /booked/i, /farm/i);
        const published = firstNumber(facts, /available/i);
        const available =
          published ??
          (capacity === undefined || booked === undefined
            ? undefined
            : Math.max(0, capacity - booked - (farmBooked ?? 0)));
        const playerSharePct =
          capacity === undefined || capacity <= 0 || farmBooked === undefined
            ? undefined
            : Math.round((farmBooked / capacity) * 1000) / 10;
        const crewDays = firstNumber(facts, /crewDays|crew_days/i);
        const day = firstNumber(facts, /^day$|scheduledDay|startDay/i);
        return {
          id: record.id,
          ...(owner === undefined ? {} : { owner }),
          ...(capacity === undefined ? {} : { capacity }),
          ...(booked === undefined ? {} : { booked }),
          ...(farmBooked === undefined ? {} : { farmBooked }),
          ...(playerSharePct === undefined ? {} : { playerSharePct }),
          ...(available === undefined ? {} : { available }),
          ...(crewDays === undefined ? {} : { crewDays }),
          ...(day === undefined ? {} : { day }),
        };
      });
    if (rows.length > 0) drawers.push({ kind, rows });
  }
  return drawers;
}

export interface BasisRow {
  readonly id: string;
  readonly buyer: string;
  readonly basisCents?: number;
  readonly status?: string;
}

/** Basis quotes by buyer, only publishing figures the records carry. */
export function basisPanel(records: readonly EntityRecordView[]): BasisRow[] {
  return records
    .filter(
      (record) =>
        /basis/i.test(record.kind) ||
        Object.keys(record.fields ?? {}).some((key) => /basis/i.test(key)),
    )
    .map((record) => {
      const facts = factsOf(record);
      const basisCents = firstNumber(facts, /basisCents|basis.*cents/i);
      const status = firstString(facts, /status|state/i);
      const buyer =
        firstString(facts, /buyer|counterparty|elevator/i) ??
        record.label ??
        record.id;
      return {
        id: record.id,
        buyer,
        ...(basisCents === undefined ? {} : { basisCents }),
        ...(status === undefined ? {} : { status }),
      };
    });
}

/**
 * Neighbours are seeded actors and the arena clears their supply in aggregate;
 * no per-neighbour bushel contribution is published, so the basis panel says
 * that instead of naming a cause.
 */
export const BASIS_ATTRIBUTION_NOTE =
  'Attribution not reported: neighbours supply the shared arena in aggregate, so no single neighbour is credited with a basis move.';

export interface OwnerCapacityAttribution {
  readonly declaredUnits: number;
  readonly pooledUnits?: number;
  readonly oversubscribed: boolean;
  readonly note: string;
}

/**
 * Owner rows are declared contractor percentages normalised to 100%, not
 * booked units. When their declared total exceeds the pooled booked total the
 * pool is over-subscribed, and the note says so rather than hiding it.
 */
export function ownerCapacityAttribution(
  owners: readonly { readonly bookedUnits: number }[],
  pooledBookedUnits: number | undefined,
): OwnerCapacityAttribution {
  const declaredUnits = owners.reduce(
    (total, owner) => total + owner.bookedUnits,
    0,
  );
  const oversubscribed =
    pooledBookedUnits !== undefined && declaredUnits > pooledBookedUnits;
  return {
    declaredUnits,
    ...(pooledBookedUnits === undefined
      ? {}
      : { pooledUnits: pooledBookedUnits }),
    oversubscribed,
    note: oversubscribed
      ? `Owner shares declare ${declaredUnits} units but the pool books only ${pooledBookedUnits}; the pool is fully claimed.`
      : 'Owner shares are declared contractor percentages, not booked units.',
  };
}

export interface BrokerCapacityStatus {
  readonly modelled: boolean;
  readonly label: string;
}

/**
 * Broker capacity is not modelled by the arena. Say so instead of printing a
 * number; a real broker drawer only appears when a record publishes one.
 */
export function brokerCapacityStatus(
  drawers: readonly CapacityDrawer[],
): BrokerCapacityStatus {
  const modelled = drawers.some(
    (drawer) => drawer.kind === 'broker' && drawer.rows.length > 0,
  );
  return modelled
    ? { modelled, label: 'Broker capacity read from published records.' }
    : {
        modelled,
        label:
          'Broker capacity is not modelled in this run; no broker units are published.',
      };
}
