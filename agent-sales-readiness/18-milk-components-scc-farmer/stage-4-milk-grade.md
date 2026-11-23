# Stage 4 — Milk grade

`milkGrade` is live and reachable, but it is explicitly a label over the same component/SCC multiplier that settlement already pays — no second premium, discount or acceptance gate is applied. A "premium" grade therefore does not itself change cash, and a "utility" grade is not rejected; the grade string only appears in action result `data`. For an agent whose edge is grade-based value, this is a cosmetic mechanic despite correct underlying price math.

## What works

- `milkGrade` (`src/farmbench/engine/dairy-operations.ts:288-328`) derives its result from `milkComponentPricing`, classifying `premium` when `netMultiplier >= 0.95` with no reasons, `standard` at `>= 0.8`, else `utility`; its `multiplier` field is the settlement `netMultiplier` itself. Reasons ("fat below reference", "protein below reference", "elevated SCC") are produced from the reference constants at `dairy-operations.ts:435-438` and the `scc > 200` threshold at `:320`. [[lat.md/livestock#Dairy and processing]]
- Live callers exist in both public mutation paths: collection calls `milkGrade` for its response (`src/farmbench/tools/livestock/registry-livestock.ts:859-863`) and the sale handler calls it at `src/farmbench/tools/livestock/registry-livestock-sales.ts:544-549`, returning `milkGrade` in the result `data` at `:723`. `tests/unit/engine/livestock-tank-gate.test.ts:146-152` asserts the grade bands.
- Grade is consistent with cash in the sense that a higher-grade herd has a higher `netMultiplier`; the sale applies that same multiplier to revenue (`registry-livestock-sales.ts:560-564`). There is no double-counting: the code deliberately avoids a second discount (`dairy-operations.ts:299-304`).

## What is broken or missing for an AI agent

- **No independent grade effect.** The sale takes only `.grade` from `milkGrade` (`registry-livestock-sales.ts:544-549`) and never consumes the returned `multiplier`; the cash path uses `milkPricing.netMultiplier` from `milkComponentPricing` (`:560-564`). `MilkGradeResult.multiplier` is documented as "labels the multiplier" (`dairy-operations.ts:294-295`), so the grade cannot move cash even in principle. There is no grade-based acceptance gate analogous to the SCC/warm-tank blocks (`:399-436`).
- **Grade is post-action only.** It appears in collect/sale `data` (`registry-livestock.ts:850-864`; `registry-livestock-sales.ts:714-724`) but not in `buildObservation` (`src/farmbench/engine/observe.ts:708-747`) or either read tool (`src/farmbench/tools/registry/foundation.ts:314-321`; `src/farmbench/tools/registry/observability.ts:994-996`). An agent cannot plan around a grade outcome before committing to a sale.
- **Inconsistent with the rest of the sale surface.** Crop and processed-product lots use `gradeMultiplier` / `qualityAdjustedPriceCents` / `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:61-69,109-135,217`) and the livestock sale handler itself applies `gradeMultiplier` to non-milk lots (`registry-livestock-sales.ts:231-254`). Milk bypasses that machinery, so "grade" means a label for milk and a price factor for everything else — conflicting with [[lat.md/enterprise-economics#Chains and sale paths]], which describes grade premiums reaching cash.
- **Grade thresholds are not published to the agent.** The `0.95`/`0.8` cutoffs live only in code (`dairy-operations.ts:321-326`) and the `get_herd_status` description advertises SCC tiers that are not the calibrated ones (`foundation.ts:75`, stage 3).

## How to fix

- Decide the contract explicitly: either (a) apply `gradeMultiplier(milkGrade(...).grade)` as a real, reconciled cash factor on the milk line and publish its cents effect in the sale result, or (b) remove grade from the persona/prompt surface and document it as a descriptive tag. Do not leave it looking like an economic lever.
- If (a), use the single `MilkGradeResult.multiplier` for cash rather than re-deriving, and ensure the grade and component/SCC factors are not double-applied (choose one authoritative multiplier).
- Surface projected grade plus its cash delta in `get_herd_status`, `milk_test` and `buildObservation` before the sale.
- Add a seeded test that a higher grade yields strictly higher `revenueCents` at equal volume, or a doc test that it does not.

## Evidence

Source-verified: `dairy-operations.ts:288-328,435-438,299-304`; `registry-livestock.ts:859-863,850-864`; `registry-livestock-sales.ts:544-549,560-564,714-724,231-254`; `observe.ts:708-747`; `foundation.ts:314-321`; `observability.ts:994-996`; `market-sale-paths.ts:61-69,109-135,217`; `tests/unit/engine/livestock-tank-gate.test.ts:146-152`. Probe: `--seed 1` noop run only; no grade outcome observed.
