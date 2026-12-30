/**
 * Fast pure-engine corroboration probe for the stored-quality arithmetic.
 * No season simulation; runs in ms.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/17-stored-quality-aging-farmer/probes/probe-quality-arithmetic.ts
 */
import {
  grainGradeAfterDrying,
  grainGradeAfterStorageDays,
} from '../../../../src/farmbench/engine/crop-quality.ts';
import { qualityAdjustedPriceCents } from '../../../../src/farmbench/engine/market-sale-paths.ts';
import { gradeDiscountResolution } from '../../../../src/farmbench/engine/grade-discounts.ts';

const gradeLadder: Record<string, unknown> = {};
for (const day of [0, 30, 39, 40, 60, 79, 80, 100, 159, 160, 239, 240]) {
  gradeLadder[`corn_day_${day}`] = grainGradeAfterStorageDays('US No. 1', day, true);
}
for (const day of [0, 59, 60, 120, 180, 240]) {
  gradeLadder[`ordinary_day_${day}`] = grainGradeAfterStorageDays('US No. 1', day, false);
}
for (const day of [0, 119, 120, 179, 180, 243, 244]) {
  gradeLadder[`malting_day_${day}`] = grainGradeAfterStorageDays('malting', day, true);
}

const dryingOutcomes = {
  aged_us3_to_12pct: grainGradeAfterDrying('US No. 3', 12),
  aged_sample_to_12pct: grainGradeAfterDrying('sample', 12),
  high_moisture_to_12pct_sorghum: grainGradeAfterDrying('high moisture', 12, 14),
  high_moisture_to_16pct: grainGradeAfterDrying('high moisture', 16),
  high_moisture_to_19pct: grainGradeAfterDrying('high moisture', 19),
  malting_to_12pct: grainGradeAfterDrying('malting', 12),
};

const priceAt460: Record<string, unknown> = {};
for (const grade of ['US No. 1', 'US No. 2', 'US No. 3', 'sample', 'feed', 'high moisture']) {
  const resolution = gradeDiscountResolution(grade);
  priceAt460[grade] = {
    rate: resolution.rate,
    netCentsPerBu: qualityAdjustedPriceCents(460, grade),
  };
}

console.log(
  JSON.stringify({ gradeLadder, dryingOutcomes, priceAt460 }, null, 2),
);
