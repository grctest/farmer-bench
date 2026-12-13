# Stage 7 - Profit

Does a fixed-seed 365-day year reward moisture-aware rainfed decisions and punish
exposure at sensitive stages, or is drought cosmetic?

**Status: the mechanism can move profit; the magnitude was not measured.**

## Source trace

- Yield loss flows into lot quantity and therefore revenue (stage 6).
- Cost side: planting, field work and harvest orders post ledger entries; a failed or
  thin stand still spends seed, fuel and labour.
- Timing: `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor`,
  `#floweringHeatFactor` and the frost curves interact with the drought window.
- Season driver: `farmbench run --driver scripted_farm_year` with
  `docs/reference/scripted-year-baseline.json`; not run here.

## What works

- Drought at a sensitive stage cuts yield and revenue, so a moisture-aware planting and
  an early harvest decision can change the outcome.
- The stage table makes the penalty physiologically shaped rather than flat.

## Caveats

- D-1 distorts the marginal value of water by stage, so an agent optimizing against the
  current numbers may over-value flowering water and under-value early water.
- D-5: the default no-op driver means a naive `farmbench run` produces no stand, so a
  student can see zero stress simply because nothing was planted.
- The prompt's post-remediation note records that profit in the scripted driver remains
  largely a fertility proxy; this audit did not measure a drought-attributable profit
  delta.

## Verdict

Consequential by construction, not yet measured. A runtime pass should compare a
moisture-aware and a moisture-blind fixed-seed season after D-1 is fixed.
