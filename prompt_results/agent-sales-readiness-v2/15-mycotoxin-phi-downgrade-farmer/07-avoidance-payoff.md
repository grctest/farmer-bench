# Stage 7 - Avoidance payoff: compliant harvest vs wet-held harvest

## What the loop needs

The penalty must cost real money, so respecting PHI and drying promptly is rewarded. The prompt asks for a `--seed 1` comparison; the rerun rules forbid dispatcher probes, so this is a **source-level comparison only - not re-probed**.

## Source-level comparison

- **PHI breach:** lot grade forced to `sample` (`crop-completion-harvest.ts:1334`). `sample` carries a 0.15 haircut vs `US No. 1` 0 (`grade-discounts.ts`) and a sample lot is capped at the engine quote at every outlet (`sellSpotLot` 1035-1038). On a 500 c/bu quote that is about 75 c/bu, plus a persisted violation. Compliant harvest pays full grade.
- **Wet holding:** `mycotoxinRiskIndex` grows with hours held; at index >= 50 the lot is capped to `sample` (`effectiveGradeForLot`, `drying.ts:1465-1473`). Example from source constants: corn at 20% moisture in a 20 C bin, coefficient ~0.02, reaches 50 after `50 / ((20-14) * (20-10) * 0.02) = 41.7` holding hours. Drying (`manage_storage dry_batch`) clears the wet clock (`clearWetClockIfDry`, `drying.ts:430-451`) and can regrade to US No. 1/2 (`grainGradeAfterDrying`).
- **Residue failure:** 30,000 c fine + 10 standing points + `RESIDUE_REJECTED` (`registry-livestock-sales.ts:827-919`).
- **Traceability:** untraceable residue-tested lots cannot sell at all (`TRACEABILITY_INCOMPLETE`).

These are all real cash/standing effects, so the avoidance payoff exists in the rules. The actual seed-1 magnitudes were not measured.

## What works

Every penalty path above has a live settlement caller; none is notice-only.

## What is broken or missing

- The PHI penalty is not symmetric (Stage 2), so the "payoff" differs between zoned and whole-field harvests.
- The residue failure is so terminal (Stage 6) that avoidance is all-or-nothing: one failed screen condemns the lot.

## Fix

Resolve F-15-01 and F-15-02; after that, re-run the seed-1 comparison in a normal (non-batch) session where dispatcher probes are allowed.
