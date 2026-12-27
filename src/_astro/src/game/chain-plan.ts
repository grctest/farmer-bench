import { uniqueBy } from 'remeda';
import type { UnknownRecord } from 'type-fest';
import type { EntityRecordView } from '@/api/types.ts';

/**
 * Chain reaction view-model.
 *
 * A hop is drawn only from a persisted carrier: an id-valued field the engine
 * recorded on the source record (`EntityCarrierView`). Nothing here matches id
 * text, infers a link from two failures on the same day, or recomputes a loss.
 * Severity, day and status are read verbatim from the record projection; when
 * a value is absent the inspector says so instead of guessing.
 */

// @lat: [[web-client#Web client#Game logic#Chain reaction map]]
const DEFAULT_MAX_HOPS = 40;
const DEFAULT_CHAIN_LIMIT = 24;

/**
 * Published status words that mark a record as a symptom. This is a ranking
 * vocabulary over engine status strings, never a severity the engine did not
 * publish.
 */
const SYMPTOM_STATUS =
  /(?:^|[^a-z])(paused|blocked|overdue|missing|quarantined?|held|refused?|failed?|degraded|critical|breach(?:ed)?|expired|late|sick|diseas\w*|infest\w*|suspend\w*|default\w*|distress\w*)(?=$|[^a-z])/i;

/** The engine tracks no carrier between two coincident failures. */
export const NO_TRACKED_LINK =
  'The engine does not track a link between these two entities, so no loss is shown here.';

export interface ChainNode {
  readonly id: string;
  readonly kind: string;
  readonly label: string;
  readonly record?: EntityRecordView;
  /** Published severity scalar, verbatim. */
  readonly severity?: string;
  /** Published status scalar, verbatim; never mapped to a severity. */
  readonly status?: string;
  readonly day?: number;
  readonly yearIndex?: number;
  /** True when a published status or severity reads as a failure. */
  readonly symptom: boolean;
}

export interface ChainHop {
  /** Stable carrier identity: source, persisted field and target. */
  readonly id: string;
  readonly fromId: string;
  readonly toId: string;
  /** The persisted field on the source record that carries the link. */
  readonly carrierField: string;
  readonly readerId: string;
  readonly readerLabel: string;
  readonly firstDay?: number;
  readonly firstYearIndex?: number;
  readonly severityAtSource?: string;
  readonly severityAtTarget?: string;
}

export interface ChainAffectedGroup {
  readonly kind: string;
  readonly ids: readonly string[];
}

export interface ChainView {
  readonly originId: string;
  readonly originLabel: string;
  readonly nodes: readonly ChainNode[];
  readonly hops: readonly ChainHop[];
  readonly affected: readonly ChainAffectedGroup[];
  readonly symptomIds: readonly string[];
  readonly terminalIds: readonly string[];
  readonly crossesYear: boolean;
  /** True when the origin sits in a cycle instead of upstream of one. */
  readonly cycleOrigin: boolean;
  /** True when the hop limit cut the map; the list fallback keeps the rest. */
  readonly truncated: boolean;
}

export interface ChainBuildOptions {
  readonly currentYearIndex?: number;
  readonly maxHops?: number;
  readonly limit?: number;
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function num(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function fieldOf(
  record: EntityRecordView | undefined,
  key: string,
): string | number | boolean | undefined {
  return record?.fields?.[key];
}

function severityOf(record: EntityRecordView | undefined): string | undefined {
  return text(fieldOf(record, 'severity'));
}

function statusOf(record: EntityRecordView | undefined): string | undefined {
  return text(fieldOf(record, 'status'));
}

function dayOf(record: EntityRecordView | undefined): number | undefined {
  return num(fieldOf(record, 'day')) ?? num(fieldOf(record, 'dueDay'));
}

function yearOf(record: EntityRecordView | undefined): number | undefined {
  return num(fieldOf(record, 'yearIndex'));
}

function isSymptom(record: EntityRecordView | undefined): boolean {
  if (severityOf(record) !== undefined) return true;
  const status = statusOf(record);
  return status !== undefined && SYMPTOM_STATUS.test(status);
}

interface Edge {
  readonly fromId: string;
  readonly toId: string;
  readonly carrierField: string;
}

function edgesOf(records: readonly EntityRecordView[]): readonly Edge[] {
  const edges: Edge[] = [];
  for (const record of records) {
    for (const carrier of record.carriers ?? []) {
      if (carrier.targetId === record.id) continue;
      edges.push({
        fromId: record.id,
        toId: carrier.targetId,
        carrierField: carrier.field,
      });
    }
  }
  return uniqueBy(
    edges,
    (edge) => `${edge.fromId}\u0000${edge.carrierField}\u0000${edge.toId}`,
  );
}

function nodeFor(
  id: string,
  byId: ReadonlyMap<string, EntityRecordView>,
): ChainNode {
  const record = byId.get(id);
  const severity = severityOf(record);
  const status = statusOf(record);
  const day = dayOf(record);
  const yearIndex = yearOf(record);
  return {
    id,
    kind: record?.kind ?? 'unresolved',
    label: record?.label ?? id,
    ...(record === undefined ? {} : { record }),
    ...(severity === undefined ? {} : { severity }),
    ...(status === undefined ? {} : { status }),
    ...(day === undefined ? {} : { day }),
    ...(yearIndex === undefined ? {} : { yearIndex }),
    symptom: isSymptom(record),
  };
}

function affectedGroups(nodes: readonly ChainNode[]): ChainAffectedGroup[] {
  const groups = new Map<string, string[]>();
  for (const node of nodes) {
    const ids = groups.get(node.kind) ?? [];
    ids.push(node.id);
    groups.set(node.kind, ids);
  }
  return [...groups.entries()]
    .map(([kind, ids]) => ({ kind, ids: [...ids].sort() }))
    .sort((left, right) => left.kind.localeCompare(right.kind));
}

function buildFromOrigin(
  originId: string,
  outgoing: ReadonlyMap<string, readonly Edge[]>,
  byId: ReadonlyMap<string, EntityRecordView>,
  options: {
    readonly maxHops: number;
    readonly currentYearIndex?: number;
    readonly cycleOrigin: boolean;
  },
): ChainView {
  const nodes = new Map<string, ChainNode>([
    [originId, nodeFor(originId, byId)],
  ]);
  const hops: ChainHop[] = [];
  const seenHop = new Set<string>();
  const expanded = new Set<string>();
  const queue: string[] = [originId];
  let truncated = false;

  const addHop = (edge: Edge): boolean => {
    const id = `${edge.fromId}/${edge.carrierField}/${edge.toId}`;
    if (seenHop.has(id)) return true;
    if (hops.length >= options.maxHops) {
      truncated = true;
      return false;
    }
    seenHop.add(id);
    if (!nodes.has(edge.toId)) nodes.set(edge.toId, nodeFor(edge.toId, byId));
    const source = byId.get(edge.fromId);
    const target = byId.get(edge.toId);
    const firstDay = dayOf(source) ?? dayOf(target);
    const firstYearIndex = yearOf(source) ?? yearOf(target);
    const severityAtSource = severityOf(source);
    const severityAtTarget = severityOf(target);
    hops.push({
      id,
      fromId: edge.fromId,
      toId: edge.toId,
      carrierField: edge.carrierField,
      readerId: edge.toId,
      readerLabel: nodes.get(edge.toId)?.label ?? edge.toId,
      ...(firstDay === undefined ? {} : { firstDay }),
      ...(firstYearIndex === undefined ? {} : { firstYearIndex }),
      ...(severityAtSource === undefined ? {} : { severityAtSource }),
      ...(severityAtTarget === undefined ? {} : { severityAtTarget }),
    });
    return true;
  };

  while (queue.length > 0) {
    const current = queue.shift() as string;
    if (expanded.has(current)) continue;
    expanded.add(current);
    for (const edge of outgoing.get(current) ?? []) {
      if (!addHop(edge)) break;
      if (!expanded.has(edge.toId)) queue.push(edge.toId);
    }
    if (truncated) break;
  }

  const nodeList = [...nodes.values()];
  const origin = nodes.get(originId);
  const fromIds = new Set(hops.map((hop) => hop.fromId));
  const terminalIds = nodeList
    .filter((node) => !fromIds.has(node.id))
    .map((node) => node.id)
    .sort();
  const symptomIds = nodeList
    .filter((node) => node.symptom)
    .map((node) => node.id)
    .sort();
  const crossesYear =
    options.currentYearIndex !== undefined &&
    hops.some(
      (hop) =>
        hop.firstYearIndex !== undefined &&
        hop.firstYearIndex !== options.currentYearIndex,
    );
  return {
    originId,
    originLabel: origin?.label ?? originId,
    nodes: nodeList,
    hops,
    affected: affectedGroups(nodeList.filter((node) => node.id !== originId)),
    symptomIds,
    terminalIds,
    crossesYear,
    cycleOrigin: options.cycleOrigin,
    truncated,
  };
}

/**
 * One chain per origin: a node with outgoing carriers and no incoming one.
 * Remaining cyclic components get one chain from their smallest id so no
 * carrier is silently dropped. Chains are ranked by published symptoms, then
 * by reach, and capped; the list fallback keeps every hop readable.
 */
export interface ChainListing {
  readonly chains: ChainView[];
  /** Total ranked origins before the display cap was applied. */
  readonly total: number;
}

/**
 * One chain per origin plus the pre-slice total, so a capped board can say
 * "showing N of M" instead of silently dropping origins.
 */
export function buildChainListing(
  records: readonly EntityRecordView[],
  options: ChainBuildOptions = {},
): ChainListing {
  const byId = new Map<string, EntityRecordView>();
  for (const record of records) {
    if (!byId.has(record.id)) byId.set(record.id, record);
  }
  const edges = edgesOf(records);
  if (edges.length === 0) return { chains: [], total: 0 };
  const outgoing = new Map<string, Edge[]>();
  const incoming = new Map<string, number>();
  for (const edge of edges) {
    const list = outgoing.get(edge.fromId) ?? [];
    list.push(edge);
    outgoing.set(edge.fromId, list);
    incoming.set(edge.toId, (incoming.get(edge.toId) ?? 0) + 1);
  }
  const settings = {
    maxHops: options.maxHops ?? DEFAULT_MAX_HOPS,
    ...(options.currentYearIndex === undefined
      ? {}
      : { currentYearIndex: options.currentYearIndex }),
  };
  const origins = [...outgoing.keys()]
    .filter((id) => (incoming.get(id) ?? 0) === 0)
    .sort();
  const chains: ChainView[] = [];
  const covered = new Set<string>();
  for (const originId of origins) {
    const chain = buildFromOrigin(originId, outgoing, byId, {
      ...settings,
      cycleOrigin: false,
    });
    chains.push(chain);
    for (const node of chain.nodes) covered.add(node.id);
  }
  const cyclic = [...outgoing.keys()].filter((id) => !covered.has(id)).sort();
  const cycleSeen = new Set<string>();
  for (const id of cyclic) {
    if (cycleSeen.has(id)) continue;
    const chain = buildFromOrigin(id, outgoing, byId, {
      ...settings,
      cycleOrigin: true,
    });
    chains.push(chain);
    for (const node of chain.nodes) cycleSeen.add(node.id);
  }
  const ranked = chains.sort((left, right) => {
    const symptoms = right.symptomIds.length - left.symptomIds.length;
    if (symptoms !== 0) return symptoms;
    const hops = right.hops.length - left.hops.length;
    if (hops !== 0) return hops;
    return left.originId.localeCompare(right.originId);
  });
  return {
    chains: ranked.slice(0, options.limit ?? DEFAULT_CHAIN_LIMIT),
    total: ranked.length,
  };
}

/** One chain per origin, capped to the display limit (see buildChainListing). */
export function buildChains(
  records: readonly EntityRecordView[],
  options: ChainBuildOptions = {},
): ChainView[] {
  return buildChainListing(records, options).chains;
}

export interface HopInspection {
  readonly hop: ChainHop;
  readonly source?: EntityRecordView;
  readonly target?: EntityRecordView;
  /** Enabling tool the engine published on either end, when one exists. */
  readonly stopAction?: string;
}

/** Hop inspector data: carrier, reader, severity at each end and first day. */
export function inspectHop(
  chain: ChainView,
  hopId: string,
): HopInspection | undefined {
  const hop = chain.hops.find((entry) => entry.id === hopId);
  if (hop === undefined) return undefined;
  const source = chain.nodes.find((node) => node.id === hop.fromId)?.record;
  const target = chain.nodes.find((node) => node.id === hop.toId)?.record;
  const stopAction =
    text(fieldOf(source, 'enablingTool')) ??
    text(fieldOf(target, 'enablingTool'));
  return {
    hop,
    ...(source === undefined ? {} : { source }),
    ...(target === undefined ? {} : { target }),
    ...(stopAction === undefined ? {} : { stopAction }),
  };
}

export interface BreakPlan {
  readonly hopId: string;
  /** Carriers the break contains: the chosen hop and everything behind it. */
  readonly stoppedHopIds: readonly string[];
  /** Hops on other branches that keep running. */
  readonly continuingHopIds: readonly string[];
  /** Downstream entities still reached through an alternate carrier path. */
  readonly residualIds: readonly string[];
  readonly stopAction?: string;
  /** True when the engine publishes no action for this carrier. */
  readonly stopActionUnpublished: boolean;
}

function reachableFrom(
  chain: ChainView,
  start: string,
  blockedHopId?: string,
): Set<string> {
  const reached = new Set<string>([start]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const hop of chain.hops) {
      if (hop.id === blockedHopId) continue;
      if (reached.has(hop.fromId) && !reached.has(hop.toId)) {
        reached.add(hop.toId);
        grew = true;
      }
    }
  }
  return reached;
}

/**
 * What a paid break of one carrier would stop. Only carrier reachability is
 * computed; the quote and the settlement stay engine-owned, so the card never
 * invents a cost or a once-only stamp.
 */
export function breakPlan(chain: ChainView, hopId: string): BreakPlan {
  const chosen = chain.hops.find((hop) => hop.id === hopId);
  const downstream =
    chosen === undefined
      ? new Set<string>()
      : reachableFrom(chain, chosen.toId);
  const without = reachableFrom(chain, chain.originId, hopId);
  const stopped = new Set<string>();
  const continuing = new Set<string>();
  for (const hop of chain.hops) {
    if (
      hop.id === hopId ||
      !without.has(hop.fromId) ||
      !without.has(hop.toId)
    ) {
      stopped.add(hop.id);
    } else {
      continuing.add(hop.id);
    }
  }
  const residual = [...downstream].filter((id) => without.has(id)).sort();
  const inspection =
    chosen === undefined ? undefined : inspectHop(chain, hopId);
  return {
    hopId,
    stoppedHopIds: [...stopped].sort(),
    continuingHopIds: [...continuing].sort(),
    residualIds: residual,
    ...(inspection?.stopAction === undefined
      ? {}
      : { stopAction: inspection.stopAction }),
    stopActionUnpublished: inspection?.stopAction === undefined,
  };
}

export interface CoincidentOrigins {
  readonly day: number;
  readonly originIds: readonly string[];
}

/**
 * Origins whose first published day matches but which share no carrier. They
 * stay separate chains and are named together so a coincidence is never read
 * as one chain.
 */
export function coincidentOrigins(
  chains: readonly ChainView[],
): CoincidentOrigins[] {
  const byDay = new Map<number, string[]>();
  for (const chain of chains) {
    const origin = chain.nodes.find((node) => node.id === chain.originId);
    if (origin?.day === undefined) continue;
    const ids = byDay.get(origin.day) ?? [];
    ids.push(chain.originId);
    byDay.set(origin.day, ids);
  }
  return [...byDay.entries()]
    .filter(([, ids]) => ids.length > 1)
    .map(([day, originIds]) => ({ day, originIds: [...originIds].sort() }))
    .sort((left, right) => left.day - right.day);
}

/** One hop of the persisted community complaint chain. */
export interface ComplaintHop {
  /** The persisted notice id the complaint chain is keyed by. */
  readonly carrierId: string;
  readonly from: string;
  readonly to: string;
  readonly cause: string;
  readonly code: string;
  readonly day: number;
  readonly yearIndex: number;
  readonly standingDelta: number;
}

const COMPLAINT_ORIGIN: Readonly<Record<string, string>> = {
  spray: 'spray drift',
  wildlife: 'wildlife damage',
  security: 'security alarm',
  causal: 'farm activity',
  event: 'weather event',
};

function recordOf(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null
    ? (value as UnknownRecord)
    : {};
}

/**
 * Complaint hops from the community desk slice. The engine publishes the
 * persisted notice id, source, neighbour, kind and day; a hop exists only for
 * an entry that carries that id. Severity, break quote and residual damage are
 * not in the slice and stay unpublished rather than reconstructed.
 */
export function complaintChainHops(community: unknown): ComplaintHop[] {
  const standing = recordOf(recordOf(community)['standing']);
  const entries = Array.isArray(standing['complaintChain'])
    ? standing['complaintChain']
    : [];
  const hops: ComplaintHop[] = [];
  for (const entry of entries) {
    const record = recordOf(entry);
    const carrierId = text(record['id']);
    if (carrierId === undefined) continue;
    const source = text(record['source']) ?? 'event';
    const neighbourId = text(record['neighbourId']);
    hops.push({
      carrierId,
      from: COMPLAINT_ORIGIN[source] ?? source,
      to: neighbourId ?? 'unattributed',
      cause: text(record['kind']) ?? 'complaint',
      code: text(record['code']) ?? 'COMMUNITY_COMPLAINT',
      day: num(record['day']) ?? 0,
      yearIndex: num(record['yearIndex']) ?? 0,
      standingDelta: num(record['standingDelta']) ?? 0,
    });
  }
  return hops;
}

/** What a break of one complaint hop would stop, as far as is published. */
export interface ComplaintBreakPlan {
  readonly hopId: string;
  readonly stoppedHopIds: readonly string[];
  readonly continuingHopIds: readonly string[];
  /** True when the engine publishes no residual damage for a complaint. */
  readonly residualUnpublished: boolean;
  /** True when no paid break action or quote exists for a complaint. */
  readonly actionUnpublished: boolean;
}

/**
 * Break card data for a filed complaint. Only the carrier reachability the
 * slice proves is computed: the chosen hop is already settled, complaints
 * against the same neighbour keep running, and no quote or residual is
 * published. The engine owns the standing debit; this never posts a second one.
 */
export function complaintBreakPlan(
  hops: readonly ComplaintHop[],
  hopId: string,
): ComplaintBreakPlan | undefined {
  const hop = hops.find((entry) => entry.carrierId === hopId);
  if (hop === undefined) return undefined;
  return {
    hopId,
    stoppedHopIds: [hop.carrierId],
    continuingHopIds: hops
      .filter((entry) => entry.carrierId !== hopId && entry.to === hop.to)
      .map((entry) => entry.carrierId),
    residualUnpublished: true,
    actionUnpublished: true,
  };
}
