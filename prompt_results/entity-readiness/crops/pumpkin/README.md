# Prompt: The pumpkin grower (FarmBench individual-entity audit)

Static, source-first audit for `prompts/plan-prompt/crops-09-pumpkin.md`, re-derived from the current tree on 2026-12-29. No runtime probe, `bun test`, check chain or live model provider was run.

## Verdict

**Partially functional** — the pumpkin entity has a real, mostly wired end-to-end spine (catalog identity, planting calendar, GDD stand, pollination effect, hand-harvest work order, produce cool-holding clock, graded sale settlement, contract gate, invariants), but several advertised capabilities are advisory-only, contradictory or partial.

- Technical support: substantial, with material gaps. The 13-stage trace finds 0 Critical, 1 High, 5 Medium and 2 Low findings.
- Economic result: **not re-probed**. Source arithmetic suggests the reference 25,000 lb/ac × 4¢/lb ≈ $1,000/ac gross vs. the ~$600/ac contract estimate is a reference illustration only; realised revenue is cut by grade, pollination, frost and holding. No fixed-seed 365-day run was executed, so no profitability claim is made.

### Post-remediation verdict (2027-01-02)

**Fully functional for the flagged findings — implemented and verified.** Every
finding raised by the 2026-12-29 audit is now fixed in source and covered by
regression tests: H-01 (one strict-contract authority for pumpkin), M-01 (Oct
1–20 harvest window enforced), M-02 (pumpkin powdery-mildew profile drives
infection pressure and the scout-before-spray gate), M-03 (produce moisture
preview skipped), M-04 (pollination reaches harvested pounds via the stand's
accumulated biological yield), M-05 (fresh-pumpkin stewardship documents are
state-derived), L-01 (dead helpers wired or documented) and L-02 (prompt
caveats refreshed). See `findings-and-fixes.md#implementation-status` for the
file/symbol/test evidence per finding. The economic result remains **not
re-probed**; no fixed-seed 365-day run was executed.

## Evidence classes used

- `source-verified` — read from current `src/` and `lat.md/`. Every claim in this report is this class unless stated.
- `committed-artifact` — none relied on.
- `runtime-probed` — none (no operator authorization for a dispatcher probe).
- `historical` — prior reports were read only to preserve the shape of findings; no status was taken from them.

## Report contents

- [stages.md](stages.md) — stage verdict index
- [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md)
- [stage-02-site-soil.md](stage-02-site-soil.md)
- [stage-03-nutrition.md](stage-03-nutrition.md)
- [stage-04-weather-climate.md](stage-04-weather-climate.md)
- [stage-05-management-practices.md](stage-05-management-practices.md)
- [stage-06-planting-calendar.md](stage-06-planting-calendar.md)
- [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md)
- [stage-08-harvest-timing.md](stage-08-harvest-timing.md)
- [stage-09-harvest-execution-grading.md](stage-09-harvest-execution-grading.md)
- [stage-10-sale-economics.md](stage-10-sale-economics.md)
- [stage-11-storage-cool-holding.md](stage-11-storage-cool-holding.md)
- [stage-12-unsellable-output.md](stage-12-unsellable-output.md)
- [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Holds and caveats

- The "Current implementation notes" caveats in the prompt were re-checked against current source: `WATER_STRESS_KY.pumpkin` **now exists** (`src/farmbench/engine/yield.ts`), the 0.85 final-stand fraction **is applied** to whole-field yield (`src/farmbench/engine/crop-completion.ts`), and the uptake baseline is yielded by `cropNutrientYieldScale` (`src/farmbench/engine/nutrient-demand.ts`). These are recorded as resolved, not open findings.
- `advanceStandDayWithClimate` and `weatherYearFor` remain declaration-only (test-only) in non-test `src/`. Recorded as Low.
