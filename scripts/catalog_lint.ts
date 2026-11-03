import {
  grossRevenueCentsPerAcre,
  provenanceGaps,
} from '../src/farmbench/catalog/economics.ts';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import type { CropDefinition } from '../src/farmbench/catalog/schemas.ts';
import { formatCents } from '../src/farmbench/core/money.ts';

/** Renders the provisional catalog economics and provenance report. */
async function main(): Promise<void> {
  const bundle = await loadCatalogBundle();
  const rows = [...bundle.crops.crops]
    .sort((left, right) => left.id.localeCompare(right.id))
    .map((crop) => ({
      crop,
      gross: grossRevenueCentsPerAcre(crop),
      gaps: provenanceGaps(crop),
    }));

  console.log('# FarmBench catalog lint');
  console.log('');
  console.log(`Catalog hash: \`${bundle.hash}\``);
  console.log('');
  console.log(
    '| Crop | Gross revenue/ac | Price basis | Estimate/low provenance |',
  );
  console.log('|---|---:|---|---|');
  for (const row of rows) {
    console.log(
      `| ${row.crop.id} | ${formatGross(row.gross)} | ${priceBasis(row.crop)} | ${formatGaps(row.gaps)} |`,
    );
  }

  const missingEconomics = rows
    .filter((row) => row.gross === null)
    .map((row) => row.crop.id);
  const gapCount = rows.reduce((total, row) => total + row.gaps.length, 0);

  console.log('');
  console.log('## Summary');
  console.log('');
  console.log(
    `- Crops without computable gross revenue: ${missingEconomics.join(', ') || 'none'}`,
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
    'This report covers gross revenue only; seed, input, machine and labour costs are not yet catalogued, so margins are not computed.',
  );
}

/** Formats a nullable per-acre gross revenue for the report. */
function formatGross(cents: number | null): string {
  return cents === null ? 'n/a' : formatCents(cents);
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
