/** Loads and validates water-right, well-capacity and irrigation-energy sources. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { type WaterCatalog, WaterCatalogSchema } from './schemas.ts';

const validate = new Ajv({ allErrors: true }).compile(WaterCatalogSchema);

/** Loads the bundled water-source catalog. */
export async function loadWaterCatalog(): Promise<WaterCatalog> {
  const dir = fileURLToPath(new URL('./data/water/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'water.json')).json();
  return parseWaterCatalog(catalog);
}

/** Validates raw water data and returns its typed catalog representation. */
export function parseWaterCatalog(value: unknown): WaterCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map(
          (error) =>
            `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid water catalog: ${details}`);
  }
  const catalog = value as WaterCatalog;
  const ids = new Set<string>();
  for (const [index, source] of catalog.sources.entries()) {
    if (ids.has(source.id)) {
      throw new TypeError(
        `water.sources[${index}].id duplicates "${source.id}"`,
      );
    }
    ids.add(source.id);
  }
  return catalog;
}

/** Finds a water source by id. */
export function waterSourceById(
  catalog: WaterCatalog,
  sourceId: string,
): WaterCatalog['sources'][number] | undefined {
  return catalog.sources.find((source) => source.id === sourceId);
}

/** Expected available flow after published source reliability. */
export function waterSourceReliableFlowLpm(
  source: WaterCatalog['sources'][number],
  reliabilityFactor = 1,
): number {
  if (!Number.isFinite(reliabilityFactor) || reliabilityFactor < 0) {
    throw new RangeError('reliability factor must be finite and non-negative');
  }
  return Math.max(0, Math.min(1, reliabilityFactor) * source.max_flow_lpm);
}

/**
 * Surface rights carry a drought-stage cutoff; wells keep pumping (at lower
 * efficiency). Returns 0..1 availability for the current drought severity.
 */
export function waterSourceDroughtAvailability(
  source: WaterCatalog['sources'][number],
  droughtSeverity = 0,
): number {
  if (
    !Number.isFinite(droughtSeverity) ||
    droughtSeverity < 0 ||
    droughtSeverity > 1
  ) {
    throw new RangeError('drought severity must be between 0 and 1');
  }
  if (source.source_type === 'well') return 1 - droughtSeverity * 0.25;
  if (source.source_type === 'reclaimed') return 1 - droughtSeverity * 0.1;
  const reliability = source.reliability_pct / 100;
  const cutoff = 0.35 + (1 - reliability) * 0.5;
  return droughtSeverity >= cutoff ? 0 : 1 - droughtSeverity / cutoff;
}

/** Energy + purchase cost of moving a volume from a source, cents. */
export function waterSourceCostCents(
  source: WaterCatalog['sources'][number],
  volumeMl: number,
): number {
  if (!Number.isFinite(volumeMl) || volumeMl < 0) {
    throw new RangeError('water volume must be finite and non-negative');
  }
  return Math.round(
    volumeMl * source.energy_kwh_per_ml * source.energy_cost_cents_per_kwh,
  );
}

/**
 * Chooses the cheapest source that can physically deliver the required annual
 * volume, preferring reliable wells when costs are close.
 */
export function selectWaterSource(input: {
  readonly catalog: WaterCatalog;
  readonly requiredMl: number;
  readonly droughtSeverity?: number;
}): WaterCatalog['sources'][number] | undefined {
  if (!Number.isFinite(input.requiredMl) || input.requiredMl < 0) {
    throw new RangeError('required volume must be finite and non-negative');
  }
  const severity = Math.max(0, Math.min(1, input.droughtSeverity ?? 0));
  return [...input.catalog.sources]
    .filter(
      (source) =>
        source.annual_limit_ml >= input.requiredMl &&
        waterSourceDroughtAvailability(source, severity) > 0,
    )
    .sort(
      (left, right) =>
        waterSourceCostCents(left, input.requiredMl) -
          waterSourceCostCents(right, input.requiredMl) ||
        right.reliability_pct - left.reliability_pct ||
        left.id.localeCompare(right.id),
    )[0];
}
