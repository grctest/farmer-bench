/** Inventories provisional estimates with an owner and issue per number. */

export interface ProvisionalEstimate {
  readonly constantId: string;
  readonly value: string;
  readonly owner: string;
  readonly issue: string;
  readonly tolerancePct: number | null;
}

export interface ProvisionalGap {
  readonly total: number;
  readonly tagged: number;
  readonly untagged: readonly string[];
}

/**
 * Known provisional numbers shipped in code and catalogs. Every entry names
 * its owner area and tracking issue so no estimate stays untagged.
 */
export const PROVISIONAL_REGISTER: readonly ProvisionalEstimate[] = [
  {
    constantId: 'tile-install-cost-cents-per-acre',
    value: '95000/ac',
    owner: 'agronomy',
    issue: 'M2-14',
    tolerancePct: 50,
  },
  {
    constantId: 'tile-drainage-coefficient-mm-day',
    value: '12',
    owner: 'agronomy',
    issue: 'M2-14',
    tolerancePct: 50,
  },
  {
    constantId: 'planting-loss-per-day',
    value: '0.002-0.009 by crop',
    owner: 'agronomy',
    issue: 'M2-14',
    tolerancePct: 50,
  },
  {
    constantId: 'corn-mrtn-band-lb-n-ac',
    value: '140-200 by rotation',
    owner: 'agronomy',
    issue: 'M2-14',
    tolerancePct: 10,
  },
  {
    constantId: 'pasture-growth-kg-ha-day',
    value: '45 peak',
    owner: 'livestock',
    issue: 'M2-14',
    tolerancePct: 50,
  },
  {
    constantId: 'driver-nav-band-ratio',
    value: '0.5-3 by driver',
    owner: 'scoring',
    issue: 'M2-14',
    tolerancePct: null,
  },
  {
    constantId: 'revenue-guardrail-cents-ac',
    value: '2500-1000000',
    owner: 'scoring',
    issue: 'M2-14',
    tolerancePct: null,
  },
  {
    constantId: 'mature-soybean-moisture-model',
    value: 'neutral VPD fallback',
    owner: 'agronomy',
    issue: 'M2-14',
    tolerancePct: null,
  },
];

/** Validates one register row before it is accepted. */
export function assertProvisionalEstimate(estimate: ProvisionalEstimate): void {
  if (estimate.constantId.length === 0) {
    throw new TypeError('provisional constant id must be non-empty');
  }
  if (estimate.value.length === 0) {
    throw new TypeError(`provisional ${estimate.constantId} needs its value`);
  }
  if (estimate.owner.length === 0 || estimate.issue.length === 0) {
    throw new TypeError(
      `provisional ${estimate.constantId} needs an owner and issue`,
    );
  }
  if (
    estimate.tolerancePct !== null &&
    (!Number.isFinite(estimate.tolerancePct) || estimate.tolerancePct < 0)
  ) {
    throw new TypeError(
      `provisional ${estimate.constantId} tolerance is out of range`,
    );
  }
}

/** Validates a register: rows valid and constant IDs unique. */
export function assertProvisionalRegister(
  records: readonly ProvisionalEstimate[],
): void {
  const seen = new Set<string>();
  for (const record of records) {
    assertProvisionalEstimate(record);
    if (seen.has(record.constantId)) {
      throw new TypeError(
        `provisional register duplicates ${record.constantId}`,
      );
    }
    seen.add(record.constantId);
  }
}

/** Reports untagged constants from a required set against the register. */
export function untaggedProvisional(
  records: readonly ProvisionalEstimate[],
  requiredConstantIds: readonly string[],
): ProvisionalGap {
  const tagged = new Set(records.map((record) => record.constantId));
  const untagged = requiredConstantIds.filter((id) => !tagged.has(id));
  return { total: requiredConstantIds.length, tagged: tagged.size, untagged };
}
