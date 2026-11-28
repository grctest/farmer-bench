/** Lints the catalog economics and provenance report for missing gaps. */
import {
  cropEconomicIndicators,
  provenanceGaps,
} from '../src/farmbench/catalog/economics.ts';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import type { CropDefinition } from '../src/farmbench/catalog/schemas.ts';
import {
  assertSourceRegister,
  SOURCE_REGISTER,
} from '../src/farmbench/catalog/source-register.ts';
import { formatCents } from '../src/farmbench/core/money.ts';

/** Renders the provisional catalog economics and provenance report. */
async function main(): Promise<void> {
  assertSourceRegister(SOURCE_REGISTER);
  const bundle = await loadCatalogBundle();
  const rows = [...bundle.crops.crops]
    .sort((left, right) => left.id.localeCompare(right.id))
    .map((crop) => ({
      crop,
      indicators: cropEconomicIndicators(
        crop,
        bundle.products,
        bundle.equipment,
      ),
      gaps: provenanceGaps(crop),
    }));

  console.log('# FarmBench catalog lint');
  console.log('');
  console.log(`Catalog hash: \`${bundle.hash}\``);
  console.log('');
  console.log(
    '| Crop | Gross/ac | Seed/ac | N/ac | Gross margin/ac | Break-even yield | Seed share | Machine h/ha | Price basis | Estimate/low provenance |',
  );
  console.log('|---|---:|---:|---:|---:|---:|---:|---:|---|---|');
  for (const row of rows) {
    const { indicators } = row;
    console.log(
      `| ${row.crop.id} | ${formatGross(indicators.grossRevenueCentsPerAcre)} | ${formatGross(indicators.seedCostCentsPerAcre)} | ${formatGross(indicators.nitrogenCostCentsPerAcre)} | ${formatGross(indicators.grossMarginCentsPerAcre)} | ${formatBreakEven(indicators.breakEvenYield)} | ${formatShare(indicators.seedCostShare)} | ${formatHours(indicators.machineHoursPerHa)} | ${priceBasis(row.crop)} | ${formatGaps(row.gaps)} |`,
    );
  }

  const missingEconomics = rows
    .filter((row) => row.indicators.grossRevenueCentsPerAcre === null)
    .map((row) => row.crop.id);
  const missingMargins = rows
    .filter((row) => row.indicators.grossMarginCentsPerAcre === null)
    .map((row) => row.crop.id);
  const negativeMargins = rows
    .filter(
      (row) =>
        row.indicators.grossMarginCentsPerAcre !== null &&
        row.indicators.grossMarginCentsPerAcre < 0,
    )
    .map((row) => row.crop.id);
  const gapCount = rows.reduce((total, row) => total + row.gaps.length, 0);

  console.log('');
  console.log('## Summary');
  console.log('');
  console.log(
    `- Crops without computable gross revenue: ${missingEconomics.join(', ') || 'none'}`,
  );
  console.log(
    `- Crops without computable gross margin: ${missingMargins.join(', ') || 'none'}`,
  );
  console.log(
    `- Crops with negative provisional gross margin: ${negativeMargins.join(', ') || 'none'}`,
  );
  console.log(`- Provenance rows tagged estimate/low: ${gapCount}`);
  console.log(
    `- Unpriced product requirements tracked: ${bundle.products.unpriced_requirements.length}`,
  );
  console.log(
    `- Equipment machines: ${bundle.equipment.machines.length} (starting fleet ${bundle.equipment.starting_fleet.length})`,
  );
  console.log(`- Parcel listings: ${bundle.parcels.parcels.length}`);
  for (const requirement of bundle.products.unpriced_requirements) {
    console.log(`  - ${requirement.id} (${requirement.category})`);
  }
  console.log('');
  console.log(
    'Margins subtract catalog seed and nitrogen cost only; machinery, crop protection and labour remain outside this provisional table.',
  );
}

/** Formats a nullable per-acre cents value for the report. */
function formatGross(cents: number | null): string {
  return cents === null ? 'n/a' : formatCents(cents);
}

/** Formats the break-even yield with its catalog unit. */
function formatBreakEven(
  value: { readonly quantity: number; readonly unit: string } | null,
): string {
  return value === null
    ? 'n/a'
    : `${value.quantity.toFixed(2)} ${value.unit}/ac`;
}

/** Formats a seed-cost share as a percentage. */
function formatShare(value: number | null): string {
  return value === null ? 'n/a' : `${(value * 100).toFixed(1)}%`;
}

/** Formats machine hours per hectare to one decimal place. */
function formatHours(value: number | null): string {
  return value === null ? 'n/a' : value.toFixed(2);
}

/** Shows the crop's price basis or a missing marker. */
function priceBasis(crop: CropDefinition): string {
  return crop.base_price?.basis ?? 'missing';
}

/** Shows provenance gaps as a compact field list. */
function formatGaps(gaps: ReturnType<typeof provenanceGaps>): string {
  return gaps.length === 0
    ? 'none'
    : gaps
        .map((gap) => `${gap.field}(${gap.source}/${gap.confidence})`)
        .join(', ');
}

await main();
