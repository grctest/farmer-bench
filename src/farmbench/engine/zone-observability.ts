/** Agent I: paginated zone/grid/herd observability + NAV breakdown helpers.
 *
 * Surface-only: no new agronomy, no RNG, no state mutation. All functions are
 * pure readers over A–G truth (zones, gridRef, cohorts/individuals, lots,
 * work orders, treatments). Standard (no zones / herd detail) paths return
 * legacy-identical totals.
 */

import { growingCropValueCents } from './crop-valuation.ts';
import type { CropStand } from './phenology.ts';
import type { FarmState } from './state/types.ts';

/** Max items per paginated observability call (24 §2.4). */
export const OBS_PAGE_MAX = 25;

/** Error codes surfaced by zone/head paginated tools (additive). */
export const OBS_ERRORS = {
  zoneNotFound: 'ZONE_NOT_FOUND',
  unknownZone: 'UNKNOWN_ZONE',
  animalNotFound: 'ANIMAL_NOT_FOUND',
  withdrawalActive: 'WITHDRAWAL_ACTIVE',
  cohortMixedWithdrawal: 'COHORT_MIXED_WITHDRAWAL',
  batchTooLarge: 'BATCH_TOO_LARGE',
  mixedFieldUseZoneTool: 'MIXED_FIELD_USE_ZONE_TOOL',
} as const;

export interface PageResult<T> {
  readonly rows: readonly T[];
  readonly total: number;
  readonly nextCursor: number | null;
  readonly limit: number;
}

/** Cursor pagination over an array; cursor is a numeric offset. */
export function paginate<T>(
  rows: readonly T[],
  cursor = 0,
  limit: number = OBS_PAGE_MAX,
): PageResult<T> {
  const safeCursor = Number.isSafeInteger(cursor) && cursor >= 0 ? cursor : 0;
  const safeLimit =
    Number.isSafeInteger(limit) && limit > 0
      ? Math.min(limit, OBS_PAGE_MAX)
      : OBS_PAGE_MAX;
  const sliced = rows.slice(safeCursor, safeCursor + safeLimit);
  const next =
    safeCursor + sliced.length < rows.length
      ? safeCursor + sliced.length
      : null;
  return {
    rows: sliced,
    total: rows.length,
    nextCursor: next,
    limit: safeLimit,
  };
}

/** Validate pagination args; returns error code or null. */
export function pagingError(cursor: unknown, limit: unknown): string | null {
  if (
    cursor !== undefined &&
    (typeof cursor !== 'number' || !Number.isSafeInteger(cursor) || cursor < 0)
  ) {
    return 'VALIDATION_ERROR';
  }
  if (
    limit !== undefined &&
    (typeof limit !== 'number' || !Number.isSafeInteger(limit) || limit <= 0)
  ) {
    return 'VALIDATION_ERROR';
  }
  if (typeof limit === 'number' && limit > OBS_PAGE_MAX) {
    return OBS_ERRORS.batchTooLarge;
  }
  return null;
}

/** Distribute integer cents across weights preserving the total exactly. */
export function distributeCents(
  totalCents: number,
  weights: readonly number[],
): number[] {
  if (weights.length === 0) return [];
  const totalWeight = weights.reduce((t, w) => t + Math.max(0, w), 0);
  if (totalWeight <= 0 || !Number.isSafeInteger(totalCents)) {
    return weights.map(() => 0);
  }
  const raw = weights.map((w) => (totalCents * Math.max(0, w)) / totalWeight);
  const floored = raw.map((r) => Math.floor(r));
  let remainder = totalCents - floored.reduce((t, v) => t + v, 0);
  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac)
    .map((e) => e.i);
  const out = [...floored];
  for (const idx of order) {
    if (remainder <= 0) break;
    const i = idx as number;
    out[i] = (out[i] ?? 0) + 1;
    remainder -= 1;
  }
  return out;
}

export interface ZoneNavLine {
  readonly fieldId: string;
  readonly zoneId: string;
  readonly acres: number;
  readonly cropId: string | null;
  readonly progressFraction: number;
  readonly valueCents: number;
  readonly cause: string;
}

/** Per-zone growing-crop values summing to the field growing total.
 *
 * When a field has no zones, emits one legacy-identical line (zoneId = fieldId).
 * When zones carry per-zone crop truth (Agent D extension with cropStand),
 * values each zone stand directly; otherwise apportions the field stand by
 * acres × yieldPotentialPct so the sum equals the legacy field value.
 */
export function zoneGrowingLines(state: FarmState): {
  readonly lines: readonly ZoneNavLine[];
  readonly totalCents: number;
} {
  const lines: ZoneNavLine[] = [];
  for (const field of state.fields) {
    const stand = field.cropStand;
    const zones = (field.zones ?? []) as readonly {
      readonly id: string;
      readonly acres: number;
      readonly cropId?: string;
      readonly yieldPotentialPct?: number;
      readonly cropStand?: CropStand;
    }[];
    // Zone stands are the finer truth when present (D): value them directly
    // even if no field-level stand exists. Standard (no zones) is untouched.
    // Stands without valuation terms (never produced by the planting tools)
    // contribute zero rather than throwing inside a read-only report.
    const zoneStands = zones.filter(
      (z) =>
        z.cropStand !== undefined &&
        z.cropStand.stage !== 'failed' &&
        z.cropStand.valuation !== undefined,
    );
    if (stand === undefined && zoneStands.length === 0) continue;
    if (stand === undefined) {
      for (const z of zoneStands) {
        const zs = z.cropStand as CropStand;
        const progress = Math.min(1, zs.gddAccrued / zs.gddTarget);
        lines.push({
          fieldId: field.id,
          zoneId: z.id,
          acres: z.acres,
          cropId: zs.cropId,
          progressFraction: Math.round(progress * 1000) / 1000,
          valueCents: growingCropValueCents(zs, z.acres),
          cause: `zone stand ${zs.cropId} ${zs.stage} gdd ${Math.round(zs.gddAccrued)}/${zs.gddTarget} q=${zs.cumulativeQuality.toFixed(3)}`,
        });
      }
      continue;
    }
    const fieldTotal = growingCropValueCents(stand, field.acres);
    if (zones.length === 0) {
      const progress = Math.min(1, stand.gddAccrued / stand.gddTarget);
      lines.push({
        fieldId: field.id,
        zoneId: field.id,
        acres: field.acres,
        cropId: stand.cropId,
        progressFraction: Math.round(progress * 1000) / 1000,
        valueCents: fieldTotal,
        cause: `field stand ${stand.cropId} ${stand.stage} gdd ${Math.round(stand.gddAccrued)}/${stand.gddTarget} q=${stand.cumulativeQuality.toFixed(3)}`,
      });
      continue;
    }
    // Per-zone stands when present; otherwise apportion field total.
    const perZoneDirect = zones.map((z) => {
      const zs = z.cropStand;
      if (zs === undefined || zs.stage === 'failed') return null;
      if (zs.valuation === undefined) return null;
      return growingCropValueCents(zs, z.acres);
    });
    if (perZoneDirect.every((v) => v !== null)) {
      for (let i = 0; i < zones.length; i += 1) {
        const z = zones[i] as (typeof zones)[number];
        const zs = z.cropStand as typeof stand;
        const progress = Math.min(1, zs.gddAccrued / zs.gddTarget);
        lines.push({
          fieldId: field.id,
          zoneId: z.id,
          acres: z.acres,
          cropId: zs.cropId,
          progressFraction: Math.round(progress * 1000) / 1000,
          valueCents: perZoneDirect[i] as number,
          cause: `zone stand ${zs.cropId} ${zs.stage} gdd ${Math.round(zs.gddAccrued)}/${zs.gddTarget} q=${zs.cumulativeQuality.toFixed(3)}`,
        });
      }
      continue;
    }
    const weights = zones.map(
      (z) => z.acres * ((z.yieldPotentialPct ?? 100) / 100),
    );
    const split = distributeCents(fieldTotal, weights);
    const progress = Math.min(1, stand.gddAccrued / stand.gddTarget);
    for (let i = 0; i < zones.length; i += 1) {
      const z = zones[i] as (typeof zones)[number];
      lines.push({
        fieldId: field.id,
        zoneId: z.id,
        acres: z.acres,
        cropId: z.cropStand?.cropId ?? z.cropId ?? stand.cropId,
        progressFraction: Math.round(progress * 1000) / 1000,
        valueCents: split[i] as number,
        cause: `apportioned field stand ${stand.cropId} ${stand.stage} by zone acres×yieldPotential`,
      });
    }
  }
  return {
    lines,
    totalCents: lines.reduce((t, l) => t + l.valueCents, 0),
  };
}

export interface LotNavLine {
  readonly lotId: string;
  readonly productId: string;
  readonly fieldId: string | null;
  readonly zoneId: string | null;
  readonly quantity: number;
  readonly unit: string;
  readonly grade: string | null;
  readonly moisturePct: number | null;
  readonly valueCents: number;
}

/** Per-lot inventory lines (grade/moisture/dock already in valueCents). */
export function lotNavLines(state: FarmState): {
  readonly lines: readonly LotNavLine[];
  readonly totalCents: number;
} {
  const lines: LotNavLine[] = state.inventory.map((lot) => {
    const rec = lot as typeof lot & {
      readonly fieldId?: string;
      readonly zoneId?: string;
    };
    return {
      lotId: lot.id,
      productId: lot.productId,
      fieldId: rec.fieldId ?? null,
      zoneId: rec.zoneId ?? null,
      quantity: lot.quantity,
      unit: lot.unit,
      grade: lot.grade ?? null,
      moisturePct: lot.moisturePct ?? null,
      valueCents: lot.valueCents,
    };
  });
  return {
    lines,
    totalCents: lines.reduce((t, l) => t + l.valueCents, 0),
  };
}

export interface HeadNavLine {
  readonly herdId: string;
  readonly cohortId: string | null;
  readonly animalId: string | null;
  readonly head: number;
  readonly valueCents: number;
  readonly basis: string;
}

/** Per-head (individual) or per-cohort-mean livestock lines summing to herd value. */
export function livestockNavLines(state: FarmState): {
  readonly lines: readonly HeadNavLine[];
  readonly totalCents: number;
} {
  const lines: HeadNavLine[] = [];
  for (const herd of state.livestock) {
    const individuals = (herd.individuals ?? []) as readonly {
      readonly id: string;
      readonly cohortId?: string;
      readonly healthStatus?: string;
      readonly bodyConditionScore?: number;
      readonly lactationDay?: number;
      readonly status?: string;
    }[];
    const active = individuals.filter(
      (a) => (a.status ?? 'active') === 'active',
    );
    if (active.length > 0) {
      const weights = active.map((a) => {
        let w = 1;
        if (a.healthStatus === 'dead') w = 0;
        else if (a.healthStatus === 'infected') w = 0.6;
        else if (a.healthStatus === 'treated' || a.healthStatus === 'exposed')
          w = 0.85;
        else if (a.healthStatus === 'recovered') w = 0.95;
        const bcs =
          typeof a.bodyConditionScore === 'number' ? a.bodyConditionScore : 3;
        w *= 0.8 + Math.max(1, Math.min(5, bcs)) * 0.08;
        if (herd.speciesId === 'dairy_cow' && a.lactationDay !== undefined) {
          w *= a.lactationDay > 305 || a.lactationDay < 0 ? 0.7 : 1;
        }
        return w;
      });
      const split = distributeCents(herd.valueCents, weights);
      for (let i = 0; i < active.length; i += 1) {
        const a = active[i] as (typeof active)[number];
        lines.push({
          herdId: herd.id,
          cohortId: a.cohortId ?? null,
          animalId: a.id,
          head: 1,
          valueCents: split[i] as number,
          basis: `per-head health=${a.healthStatus ?? 'healthy'} bcs=${a.bodyConditionScore ?? 3}${herd.speciesId === 'dairy_cow' ? ` lact=${a.lactationDay ?? 0}` : ''}`,
        });
      }
      continue;
    }
    const cohorts = (herd.cohorts ?? []) as readonly {
      readonly id: string;
      readonly head: number;
      readonly healthPct?: number;
    }[];
    if (cohorts.length > 0) {
      const weights = cohorts.map(
        (c) => c.head * ((c.healthPct ?? herd.healthPct ?? 100) / 100),
      );
      const split = distributeCents(herd.valueCents, weights);
      for (let i = 0; i < cohorts.length; i += 1) {
        const c = cohorts[i] as (typeof cohorts)[number];
        lines.push({
          herdId: herd.id,
          cohortId: c.id,
          animalId: null,
          head: c.head,
          valueCents: split[i] as number,
          basis: `cohort mean health=${c.healthPct ?? herd.healthPct ?? 100}`,
        });
      }
      continue;
    }
    lines.push({
      herdId: herd.id,
      cohortId: null,
      animalId: null,
      head: herd.head,
      valueCents: herd.valueCents,
      basis: `herd mean health=${herd.healthPct ?? 100}`,
    });
  }
  return {
    lines,
    totalCents: lines.reduce((t, l) => t + l.valueCents, 0),
  };
}

export interface ZoneAlert {
  readonly id: string;
  readonly type:
    | 'ZONE_COMPLETE'
    | 'ZONE_STRESS_ALERT'
    | 'PEN_HEALTH_ALERT'
    | 'WITHDRAWAL_ACTIVE';
  readonly severity: 'info' | 'warn' | 'critical';
  readonly message: string;
  readonly causeChain: readonly string[];
}

/** Briefing deltas with cause chains (05 transparency rule). Read-only. */
export function buildZoneAlerts(state: FarmState): readonly ZoneAlert[] {
  const alerts: ZoneAlert[] = [];
  for (const order of state.workOrders) {
    const o = order as typeof order & {
      readonly zones?: readonly { readonly id: string }[];
      readonly zoneProgress?: Readonly<Record<string, number>>;
      readonly zoneId?: string;
    };
    if (o.zoneProgress !== undefined) {
      for (const [zoneId, pct] of Object.entries(o.zoneProgress)) {
        if (pct >= 100) {
          alerts.push({
            id: `ZONE_COMPLETE:${o.id}:${zoneId}`,
            type: 'ZONE_COMPLETE',
            severity: 'info',
            message: `Zone ${zoneId} complete on ${o.id} (${o.operation} ${o.fieldId}).`,
            causeChain: [
              `order ${o.id} ${o.operation} on ${o.fieldId}`,
              `zone ${zoneId} progress ${Math.round(pct)}%`,
              o.pausedReason !== null && o.pausedReason !== undefined
                ? `order note: ${o.pausedReason}`
                : 'coverage truth from work-order progress',
            ],
          });
        }
      }
    }
    void o.zoneId;
  }
  for (const field of state.fields) {
    const zones = (field.zones ?? []) as readonly {
      readonly id: string;
      readonly pestLevel?: number;
      readonly diseaseLevel?: number;
      readonly sprayDamage?: number;
      readonly lastScoutedYearIndex?: number;
      readonly lastScoutedDay?: number;
    }[];
    for (const zone of zones) {
      const stress = Math.max(
        zone.pestLevel ?? 0,
        zone.diseaseLevel ?? 0,
        zone.sprayDamage ?? 0,
      );
      if (stress >= 0.4) {
        alerts.push({
          id: `ZONE_STRESS_ALERT:${field.id}:${zone.id}`,
          type: 'ZONE_STRESS_ALERT',
          severity: stress >= 0.7 ? 'critical' : 'warn',
          message: `Zone ${zone.id} on ${field.id} stressed (pest ${zone.pestLevel ?? 0}, disease ${zone.diseaseLevel ?? 0}, spray ${zone.sprayDamage ?? 0}).`,
          causeChain: [
            `zone ${zone.id} stress max=${Math.round(stress * 100)}%`,
            zone.lastScoutedDay !== undefined
              ? `last scouted y${zone.lastScoutedYearIndex ?? 0}d${zone.lastScoutedDay}`
              : 'no zone scout on record; field scouting age applies',
            'sensor noise preserved; only sensor-covered zones tighten reads',
          ],
        });
      }
    }
  }
  for (const herd of state.livestock) {
    const cohorts = (herd.cohorts ?? []) as readonly {
      readonly id: string;
      readonly healthPct?: number;
    }[];
    for (const cohort of cohorts) {
      const hp = cohort.healthPct ?? herd.healthPct ?? 100;
      if (hp < 70) {
        alerts.push({
          id: `PEN_HEALTH_ALERT:${herd.id}:${cohort.id}`,
          type: 'PEN_HEALTH_ALERT',
          severity: hp < 40 ? 'critical' : 'warn',
          message: `Pen ${cohort.id} (${herd.id}) health ${hp}%.`,
          causeChain: [
            `cohort ${cohort.id} head report`,
            `herd ${herd.id} health ${herd.healthPct ?? 100}`,
            (herd.treatments ?? []).length > 0
              ? `${(herd.treatments ?? []).length} treatment(s) on record`
              : 'no treatment on record; isolate + treat per head',
          ],
        });
      }
    }
    const individuals = (herd.individuals ?? []) as readonly {
      readonly id: string;
      readonly healthStatus?: string;
      readonly withdrawalUntilYearIndex?: number;
      readonly withdrawalUntilDay?: number;
    }[];
    const blocked = individuals.filter(
      (a) =>
        a.withdrawalUntilDay !== undefined ||
        a.healthStatus === 'treated' ||
        a.healthStatus === 'infected',
    );
    if (blocked.length > 0 && individuals.length > 0) {
      const sample = blocked.slice(0, 3).map((a) => a.id);
      alerts.push({
        id: `WITHDRAWAL_ACTIVE:${herd.id}`,
        type: 'WITHDRAWAL_ACTIVE',
        severity: 'warn',
        message: `Withdrawal active on ${blocked.length}/${individuals.length} head in ${herd.id}.`,
        causeChain: [
          `treated/isolated head: ${sample.join(', ')}${blocked.length > 3 ? ` +${blocked.length - 3} more` : ''}`,
          'sale of blocked head rejected with WITHDRAWAL_ACTIVE / COHORT_MIXED_WITHDRAWAL',
          'select clean animalIds explicitly to sell; blocked head stays until tick clears',
        ],
      });
    } else {
      const legacyBlocked = (herd.treatments ?? []).length;
      if (legacyBlocked > 0 && individuals.length === 0) {
        alerts.push({
          id: `WITHDRAWAL_ACTIVE:${herd.id}`,
          type: 'WITHDRAWAL_ACTIVE',
          severity: 'warn',
          message: `Withdrawal active on herd ${herd.id} (${legacyBlocked} treatment record(s)).`,
          causeChain: [
            'group-level treatment record present',
            'sale blocked with WITHDRAWAL_BLOCKED until ticks clear',
            'per-head isolation available when individuals are tracked',
          ],
        });
      }
    }
  }
  return alerts;
}

/** Sensor scoping note: sensors improve only covered zones/cells (HM-25 lite). */
export function sensorScopeNote(
  sensors: readonly { readonly fieldId: string | null }[] | undefined,
  fieldId: string,
  zoneId?: string,
): {
  readonly scoped: boolean;
  readonly note: string;
} {
  const list = sensors ?? [];
  if (list.length === 0) {
    return {
      scoped: false,
      note: 'no sensors: reads carry full sampling noise; zone/cell detail unchanged',
    };
  }
  const covering = list.filter(
    (s) => s.fieldId === null || s.fieldId === fieldId,
  );
  if (covering.length === 0) {
    return {
      scoped: false,
      note: `no sensor covers ${fieldId}${zoneId === undefined ? '' : `/${zoneId}`}: full noise applies`,
    };
  }
  return {
    scoped: true,
    note: `sensor-covered ${fieldId}${zoneId === undefined ? '' : `/${zoneId}`}: noise tightened on covered zones/cells only; uncovered zones keep full noise; raw RNG never exposed`,
  };
}
