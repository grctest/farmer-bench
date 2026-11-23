# Stage 2 — Shell quality

The persona's core claim is that better shells earn more per dozen. This leg is **genuinely live**: shell quality is read from the active laying batch on the sale path and multiplies catalog revenue into cash, and it also scales egg output in the nightly tick. The limitation is reachability — a standard opening layer flock has no `poultryCycle`, so the multiplier is silently 1 until the agent opts into the 147-day hatchery cycle and then deliberately degrades shells with a paid forced molt.

## What works

- `eggShellQualityMultiplier` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:128-145`) is a real producer-weighted average of `batch.shellQualityPct` over `phase === 'laying'` batches, clamped to `[0.5, 1]`, and returns 1 when no laying batch exists (`:137`).
- It is consumed on the sale path: assigned at `:229-230`, folded into `productQualityMultiplier` at `:246-254`, applied to `baseRevenueCents` at `:551-557`, and echoed in result data at `:699-701`. The unit test at `tests/unit/engine/agent-readiness-wave-g.test.ts:111-117` asserts 1 for a 100% shell flock and ~0.6 for a 60% shell flock. [[lat.md/livestock#Poultry lifecycle and hatchery]]
- Shell quality also changes egg *quantity*: `layerLayMultiplier` divides shell by 100 (`src/farmbench/engine/poultry.ts:361-372`), `layerProductionFactor` exposes it to the tick (`:374-386`), and `livestock-tick.ts:793-796,906-914` multiplies daily product units by `layerCycle.multiplier` for flocks with a cycle.
- Shell state is mutable by the agent: `startForcedMolt` debits `MOLT_COST_CENTS` 2500 and lowers shell by 6 to a floor of 60 (`src/farmbench/engine/poultry.ts:324-359`), and `advanceLayerProgramNight` restores +4 after `MOLT_RECOVERY_DAYS` = 45 (`:24,424-435`). `manage_poultry` exposes these actions (`src/farmbench/tools/registry/poultry.ts:27-29`). [[lat.md/livestock#Poultry lifecycle and hatchery]]

## What is broken or missing for an AI agent

- **The multiplier is off by default and there is no hint.** `eggShellQualityMultiplier` returns 1 for the ordinary layer herd (`registry-livestock-sales.ts:128-137`), which uses the flat `productionEstimate` of `head * 0.85` (`src/farmbench/engine/livestock.ts:299-302`). The shell alert in `poultryAlerts` only fires for a registered flock and only below 80% (`src/farmbench/engine/poultry.ts:491-497`), so an agent that never calls `manage_poultry register` cannot discover the shell lever.
- **Breaking shells costs real money before it pays.** Getting from 96% to a sale-relevant deficit requires a 2500-cent forced molt and a 45-day recovery window (`src/farmbench/engine/poultry.ts:34,347,424-435`), plus 21-day incubation and 126-day pullet rearing (`:21-22`) before the flock is laying at all — roughly 147 days of the 365-day season before a shell-differentiated egg can be sold.
- **A second quality path is inert for eggs.** Egg lots are booked without `grade`/`qualityGrade` (`src/farmbench/tools/livestock/registry-livestock.ts:828-835`), so the lot-grade term in `productQualityMultiplier` is neutral; shell quality is the only egg-grade signal (stage 3).
- `input-schema-fallbacks.json` exposes `manage_poultry` keys `action/herdId/eggs/batchId/hours` but no shell-quality setter, which is correct (shell is emergent) yet means there is no direct `shellQualityPct` tool argument to probe.

## How to fix

- Publish the `eggShellQualityMultiplier` value in `manage_poultry status` and in `buildObservation` so the agent sees 1.0 versus 0.82 before marketing (see stage 1).
- Add an `enablingTool: 'manage_poultry'` hint to the shell alert and to the `sell_product` success data when the multiplier is not 1, so the agent learns which action moved the price.
- Add a documented, cheaper shell-quality degradation action (or a graded shell-damage event) so a broken-vs-intact counterfactual is reachable without a 2500-cent molt in a 365-day run; keep `startForcedMolt` as the persistency-reset tool.

## Evidence

`src/farmbench/tools/livestock/registry-livestock-sales.ts:128-145,229-230,246-254,551-557,699-701`; `tests/unit/engine/agent-readiness-wave-g.test.ts:111-117`; `src/farmbench/engine/poultry.ts:21-24,34,324-359,361-386,424-435,491-497`; `src/farmbench/engine/livestock-tick.ts:793-796,906-914`; `src/farmbench/engine/livestock.ts:299-302`; `src/farmbench/tools/registry/poultry.ts:27-29,108-135`; `src/farmbench/tools/livestock/registry-livestock.ts:828-835`. No seeded shell-vs-intact probe was run (single-probe budget; see F-07); transmission is verified by caller chain + unit test. [[lat.md/livestock#Poultry lifecycle and hatchery]] [[lat.md/validity-evidence#Baselines]]
