/** Implements stateless seed-addressed random draws and probability distributions. */
import { blake2b } from '@noble/hashes/blake2.js';

/** Canonical RNG stream names isolating stochastic domains for replay stability. */
export const RNG_STREAMS = [
  'weather',
  'events',
  'markets',
  'agronomy.pest',
  'agronomy.soil_test',
  'agronomy.yield_noise',
  'livestock',
  'dairy',
  'apiary',
  'labor',
  'machinery',
  'contractors',
  'scenario',
  'advice',
  'sensors',
  'trials',
  'marketing',
  'water',
  'land',
  'dairy.pickup',
  'crop.quality',
  'negotiation',
  'delegation',
  'options',
  'competitors',
  'climate',
  'management.zones',
  'genetics',
  'ecosystem.markets',
  'supply.shocks',
  'observability',
  'livestock.condition',
  'livestock.movement',
  'apiary.quality',
  'chain.audit',
  'competitors.elevator',
  'stones.damage',
  'breeding.conception',
  'parasites.resistance',
  'spray.resistance',
  'spray.coverage',
  'irrigation.uniformity',
  'tile.repair',
  'combine.loss',
  'feed.hazard',
  'labour.reliability',
  'apiary.extraction',
  'verification.first_pass',
  'machinery.breakdown',
  'water.curtailment',
  'soil.compaction',
  'nutrients.spill',
  'weeds.seedbank',
  'machinery.auction',
  'health.treatment',
  'labour.reserve',
  'grid.soil',
  'grid.weather_noise',
  'herd.individual',
  'pen.health',
  'disposal.avian',
  'upkeep.neglect',
  'labor.market',
] as const;

/** Union of canonical RNG stream names used to address isolated random draws. */
export type RNGStream = (typeof RNG_STREAMS)[number];

const MAX_POISSON_MEAN = 700;
const MAX_GAMMA_ATTEMPTS = 10_000;

/** Generates a stateless uniform draw addressed by seed, stream, day, phase, and index. */
export function uniform(
  seed: string,
  stream: RNGStream,
  day: number,
  phase: string,
  index: number,
): number {
  return drawUniform(seed, stream, day, phase, index);
}

/** Encodes simulation time and stable entity identity into the phase coordinate. */
export function rngPhaseCoordinate(
  yearIndex: number,
  phase: string,
  entityType: string,
  entityId: string,
): string {
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('year index must be a non-negative safe integer');
  }
  if ([phase, entityType, entityId].some((part) => part.length === 0)) {
    throw new RangeError('RNG phase identity parts must not be empty');
  }
  return JSON.stringify([yearIndex, phase, entityType, entityId]);
}

/** Hashes framed coordinates and converts the high 53 digest bits to a unit interval value. */
function drawUniform(
  seed: string,
  stream: string,
  day: number,
  phase: string,
  index: number,
): number {
  validateCoordinates(seed, stream, day, phase, index);
  const parts = [
    'farmbench-rng-v2-blake2b-64',
    seed,
    stream,
    day.toString(),
    phase,
    index.toString(),
  ];
  const encoder = new TextEncoder();
  const encodedParts = parts.map((part) => encoder.encode(part));
  const inputLength = encodedParts.reduce(
    (total, part) => total + 4 + part.length,
    0,
  );
  const input = new Uint8Array(inputLength);
  const inputView = new DataView(input.buffer);
  let offset = 0;
  for (const part of encodedParts) {
    if (part.length > 0xffff_ffff) {
      throw new RangeError('RNG input part is too large');
    }
    inputView.setUint32(offset, part.length, false);
    offset += 4;
    input.set(part, offset);
    offset += part.length;
  }

  const digest = blake2b(input, { dkLen: 8 });
  const view = new DataView(
    digest.buffer,
    digest.byteOffset,
    digest.byteLength,
  );
  const high53Bits = view.getBigUint64(0, false) >> 11n;
  return Number(high53Bits) / 2 ** 53;
}

/** Produces a normal sample with explicit parameters and no mutable cached state. */
export function normal(
  seed: string,
  stream: RNGStream,
  day: number,
  phase: string,
  index: number,
  mean = 0,
  standardDeviation = 1,
): number {
  return sampleNormal(
    seed,
    stream,
    'normal',
    day,
    phase,
    index,
    mean,
    standardDeviation,
  );
}

/** Produces a log-normal sample whose parameters describe its underlying normal distribution. */
export function logNormal(
  seed: string,
  stream: RNGStream,
  day: number,
  phase: string,
  index: number,
  logMean = 0,
  logStandardDeviation = 1,
): number {
  const sample = Math.exp(
    sampleNormal(
      seed,
      stream,
      'log-normal',
      day,
      phase,
      index,
      logMean,
      logStandardDeviation,
    ),
  );
  return validateDistributionParameter(sample, 'log-normal sample');
}

/** Samples a Bernoulli event with a validated probability in the closed unit interval. */
export function bernoulli(
  probability: number,
  seed: string,
  stream: RNGStream,
  day: number,
  phase: string,
  index: number,
): boolean {
  validateCoordinates(seed, stream, day, phase, index);
  validateProbability(probability);
  return (
    probability === 1 ||
    (probability > 0 &&
      drawUniform(seed, `${stream}/bernoulli`, day, phase, index) < probability)
  );
}

/** Selects one defined element uniformly from a non-empty candidate array. */
export function choice<T>(
  candidates: readonly T[],
  seed: string,
  stream: RNGStream,
  day: number,
  phase: string,
  index: number,
): T {
  validateCoordinates(seed, stream, day, phase, index);
  if (candidates.length === 0) {
    throw new RangeError('choice requires at least one candidate');
  }
  const selectedIndex = Math.floor(
    drawUniform(seed, `${stream}/choice`, day, phase, index) *
      candidates.length,
  );
  const selected = candidates[selectedIndex];
  if (selected === undefined && !Object.hasOwn(candidates, selectedIndex)) {
    throw new RangeError('choice candidate array contains a hole');
  }
  return selected as T;
}

/** Samples a Poisson count by inverse CDF for numerically supported non-negative means. */
export function poisson(
  mean: number,
  seed: string,
  stream: RNGStream,
  day: number,
  phase: string,
  index: number,
): number {
  validateCoordinates(seed, stream, day, phase, index);
  validateDistributionParameter(mean, 'Poisson mean');
  if (mean < 0 || mean > MAX_POISSON_MEAN) {
    throw new RangeError(
      `Poisson mean must be between 0 and ${MAX_POISSON_MEAN}`,
    );
  }
  if (mean === 0) {
    return 0;
  }

  const threshold = drawUniform(seed, `${stream}/poisson`, day, phase, index);
  let probability = Math.exp(-mean);
  let cumulativeProbability = probability;
  let outcome = 0;
  while (threshold > cumulativeProbability) {
    outcome += 1;
    probability *= mean / outcome;
    const nextCumulativeProbability = cumulativeProbability + probability;
    if (
      probability === 0 ||
      nextCumulativeProbability === cumulativeProbability ||
      outcome > Math.ceil(mean + 16 * Math.sqrt(mean) + 128)
    ) {
      throw new RangeError(
        'Poisson inverse CDF did not converge at this precision',
      );
    }
    cumulativeProbability = nextCumulativeProbability;
  }
  return outcome;
}

/** Samples a gamma variate with Marsaglia-Tsang rejection and a shape-below-one lift. */
export function gamma(
  shape: number,
  scale: number,
  seed: string,
  stream: RNGStream,
  day: number,
  phase: string,
  index: number,
): number {
  return sampleGamma(shape, scale, seed, stream, day, phase, index);
}

/** Samples a beta variate as the ratio of independent unit-scale gamma variates. */
export function beta(
  alpha: number,
  betaShape: number,
  seed: string,
  stream: RNGStream,
  day: number,
  phase: string,
  index: number,
): number {
  validateCoordinates(seed, stream, day, phase, index);
  validateDistributionParameter(alpha, 'beta alpha');
  validateDistributionParameter(betaShape, 'beta beta');
  if (alpha <= 0 || betaShape <= 0) {
    throw new RangeError('beta shape parameters must be positive');
  }
  const alphaSample = sampleGamma(
    alpha,
    1,
    seed,
    `${stream}/beta/alpha`,
    day,
    phase,
    index,
  );
  const betaSample = sampleGamma(
    betaShape,
    1,
    seed,
    `${stream}/beta/beta`,
    day,
    phase,
    index,
  );
  const total = alphaSample + betaSample;
  if (total === 0 || !Number.isFinite(total)) {
    throw new RangeError('beta samples could not be normalized safely');
  }
  return alphaSample / total;
}

/** Derives a standard-normal value on a domain-separated pair of counter draws. */
function sampleNormal(
  seed: string,
  stream: string,
  distribution: string,
  day: number,
  phase: string,
  index: number,
  mean: number,
  standardDeviation: number,
): number {
  validateCoordinates(seed, stream, day, phase, index);
  validateDistributionParameter(mean, 'normal mean');
  validateDistributionParameter(standardDeviation, 'normal standard deviation');
  if (standardDeviation < 0) {
    throw new RangeError('normal standard deviation must not be negative');
  }
  const namespace = `${stream}/${distribution}`;
  const radiusUniform =
    1 - drawUniform(seed, `${namespace}/radius`, day, phase, index);
  const angleUniform = drawUniform(
    seed,
    `${namespace}/angle`,
    day,
    phase,
    index,
  );
  const standardNormal =
    Math.sqrt(-2 * Math.log(radiusUniform)) *
    Math.cos(2 * Math.PI * angleUniform);
  return validateDistributionParameter(
    mean + standardDeviation * standardNormal,
    'normal sample',
  );
}

/** Implements gamma sampling and reserves independent counters for retries. */
function sampleGamma(
  shape: number,
  scale: number,
  seed: string,
  stream: string,
  day: number,
  phase: string,
  index: number,
): number {
  validateCoordinates(seed, stream, day, phase, index);
  validateDistributionParameter(shape, 'gamma shape');
  validateDistributionParameter(scale, 'gamma scale');
  if (shape <= 0 || scale < 0) {
    throw new RangeError('gamma shape must be positive and scale non-negative');
  }
  if (scale === 0) {
    return 0;
  }
  if (shape < 1) {
    const liftedSample = sampleGamma(
      shape + 1,
      1,
      seed,
      `${stream}/lift`,
      day,
      phase,
      index,
    );
    const boost = drawUniform(seed, `${stream}/boost`, day, phase, index);
    return validateDistributionParameter(
      scale * liftedSample * boost ** (1 / shape),
      'gamma sample',
    );
  }

  // Marsaglia-Tsang setup (single-letter paper notation scoped to this loop):
  // `shapeOffset`/`proposalScale` shape the normal proposal, `proposalDraw`
  // is the truncated normal sample and `proposalCube` its cubed transform.
  const shapeOffset = shape - 1 / 3;
  const proposalScale = 1 / Math.sqrt(9 * shapeOffset);
  for (let attempt = 0; attempt < MAX_GAMMA_ATTEMPTS; attempt += 1) {
    const attemptStream = `${stream}/attempt/${attempt}`;
    const proposalDraw = sampleNormal(
      seed,
      attemptStream,
      'gamma-normal',
      day,
      phase,
      index,
      0,
      1,
    );
    const proposalBase = 1 + proposalScale * proposalDraw;
    if (proposalBase <= 0) {
      continue;
    }
    const proposalCube = proposalBase ** 3;
    const acceptanceUniform = drawUniform(
      seed,
      `${attemptStream}/accept`,
      day,
      phase,
      index,
    );
    if (
      acceptanceUniform < 1 - 0.0331 * proposalDraw ** 4 ||
      Math.log(acceptanceUniform) <
        0.5 * proposalDraw ** 2 +
          shapeOffset * (1 - proposalCube + Math.log(proposalCube))
    ) {
      return validateDistributionParameter(
        scale * shapeOffset * proposalCube,
        'gamma sample',
      );
    }
  }
  throw new RangeError('gamma rejection sampler exceeded its attempt limit');
}

/** Checks shared counter coordinates before any distribution consumes them. */
function validateCoordinates(
  seed: string,
  stream: string,
  day: number,
  phase: string,
  index: number,
): void {
  if (seed.length === 0) {
    throw new RangeError('seed must not be empty');
  }
  if (stream.length === 0) {
    throw new RangeError('stream must not be empty');
  }
  if (phase.length === 0) {
    throw new RangeError('phase must not be empty');
  }
  if (!Number.isSafeInteger(day) || day < 0) {
    throw new RangeError('day must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(index) || index < 0) {
    throw new RangeError('index must be a non-negative safe integer');
  }
}

/** Validates a finite scalar parameter used by a probability distribution. */
function validateDistributionParameter(value: number, name: string): number {
  if (!Number.isFinite(value)) {
    throw new RangeError(`${name} must be finite`);
  }
  return value;
}

/** Enforces the probability bounds shared by Bernoulli sampling. */
function validateProbability(probability: number): void {
  if (!Number.isFinite(probability) || probability < 0 || probability > 1) {
    throw new RangeError('probability must be finite and between 0 and 1');
  }
}
