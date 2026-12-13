# Stage 7 - Mitigation payoff

Question: under `--seed 1`, compare a stony uncaught-rock year with a clean year; cash must differ.

## Constraint

No dispatcher probe was run in this batch (source-only audit; batch rules forbid runtime probes and the full check chain). The comparison below is a source-level derivation, not a measured run. Runtime numbers are **not re-probed**.

## Evidence chain

- Stone load is fixed at scenario build from texture and one seeded draw (`scenario.ts:713`), so it is deterministic per seed but not agent-controllable at creation.
- The only in-run mitigation is the stone-pick pass: `src/farmbench/tools/registry-work-orders.ts:515-527` refuses a pick when `stoneLoad <= stoneCeilingByCrop(cropId)` and otherwise creates a `stone_pick` order; `src/farmbench/engine/crop-operations.ts:2030-2070` removes exactly one load class per pass (`stoneLoad - 1`), may trample a young stand, and adds compaction on saturated/frozen ground.
- With `stoneLoad` reduced to 0: `stoneDockage` is 0 (`crop-completion-harvest.ts:693-698`), `stoneQualityFactor` is 1 (`soil-grading.ts:263`), `rockPresent` is false (`crop-completion-harvest.ts:864`), so `rockIngestionOutcome` returns zero (`harvest.ts:521-523`) and no damage roll runs (`crop-completion-harvest.ts:268`).
- Cost side of a pick: a real work order consumes fuel, wear, operator hours and a machine pass (scheduler capacity/machine capability paths); compaction can cut yield (`soil-grading.ts#compactionYieldFactor`).

## What works

A clean field provably differs from a stony one in cash terms: dockage and repair are multiplicative/additive functions of `stoneLoad`, all else equal. The direction is unambiguous from the code even without a run: pick-to-zero strictly removes the stone haircut and the ingestion bill.

## What is broken or missing

- **The trap comparison cannot be made.** The "caught rock" arm of the comparison (engaged trap) is unreachable (stage 4). Only the pick arm is testable.
- No stone-specific settlement line exists to attribute the cash delta (see stage 8), so a probe would have to diff total cash/NAV, which also moves with market prices.

## Agent impact

The economically correct policy is: pick root-crop fields to zero before lifting, respecting the trampling/compaction penalties; never rely on a trap. The agent can derive this from published ceilings and risks.

## Fix

- If the trap is kept as a mechanic, add its writer and a probe that compares trap vs no trap on the same seed.
- Add a per-field `stoneLossCents` to the harvest summary so the payoff is measurable without a whole-farm diff.
