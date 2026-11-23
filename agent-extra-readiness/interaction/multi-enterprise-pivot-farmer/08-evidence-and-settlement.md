# Stage 8 — Evidence and settlement

## Question

Does the fixed-seed probe show domain growth, a fixed system set and a clean re-baseline at settlement, or is the pivot cosmetic?

## Intended contract (docs)

`lat.md/glossary.md#Simulation terms`: one tick is one phase, a day has four phases, a crop year is 365 days / 1460 ticks. `lat.md/architecture.md#Run lifecycle` (lines 15–19): each phase ends via `endPhase` → `runTick` → snapshot. `lat.md/simulation.md#Farm state and invariants` and `lat.md/design-decisions.md#Determinism first` require seed-addressed, bit-identical replay.

## What works

The full seed-1 probe advanced from day 180 to `yearIndex:1, day:1, morning, ticks:1460` (186 additional `advance_one_day` calls), with no bankruptcy stop. Observed at settlement:

- Domains persisted: `[farm, livestock, apiary, bees, machinery, storage]` at day 300 and at year end — the bee growth survived the season.
- Systems fixed: `finalSystems === finalExpected === systemsAtOpening` (12 names, including `competitors` from the catalog), `assertSameSystemSetAtEnd: "ok"`.
- Re-baseline queryable: `get_farm_plan_status` / `get_farm_plan_variance` resolve `FARMPLAN-0-2`; the amended plan remained the current baseline.
- State valid: `year.validityAtEnd = {invariants:"ok", capabilities:"ok"}`.
- Cash moved through the season: 9,630,244c at day 180 → 2,369,244c immediately after the four purchases → 1,981,478c at year end. The purchases are not notice-only.
- Determinism: two identical seed-1 runs (plan + bees + land + 40 phase advances) produced the same state hash `fcb504b8e8e8433caaca1b752bf9e0a0fdccfa4993ddfce2dafbb609afd85c63` and the same system set.
- Opportunity rotation is live at settlement: the observation slice reorders to put `bees` first once the apiary exists (`opportunities-probe`), contradicting the stale "never rotates" note in `lat.md/agent-readiness.md:83`.

The pivot is therefore **not cosmetic**: it mutates ledger/cash/field/herd/apiary state, grows two domains, holds the system set, and re-baselines the plan. What remains partial is domain coverage (no land domain), agent discoverability (text prompt slice), and observation completeness (no capability/plan field).

## What is broken or missing for an AI agent

- Domain growth is limited to `apiary`/`bees` under seed 1 because livestock, machinery and storage are already active at opening and land has no domain representation (stages 3–4).
- The agent cannot self-verify the settlement facts above from the observation alone: `domains` is present, but `capabilities` and `farmPlan` are not, and the plan query tools are hidden from the text prompt (stages 1, 7).
- Opportunity slice size is 8 (`src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES:45`), while `lat.md/tools.md#Observations` says "up to four" — a documentation drift that understates what the agent sees.

## Fix

1. Add the land domain and a capability/plan view to observation (stages 1 and 4 fixes), then re-run this probe and assert the post-settlement `domains` includes `land`.
2. Correct `lat.md/tools.md#Observations` to say eight opportunities (or reduce `MAX_OBSERVED_OPPORTUNITIES` to four, whichever the product contract intends).
3. Keep the existing 1460-tick, invariant and determinism checks as regression gates; they already prove system-set invariance and clean re-baselining at settlement.

## Evidence citations

`src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES:45`, `#buildObservation:1223`; `src/farmbench/engine/facade.ts#endPhase:232-289`; `src/farmbench/engine/tick.ts#runTick:72-98`; `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR` (via `lat.md/core-primitives.md#Calendar`); probe fields `year.*`, `determinism.*`, `opportunities-probe.after`, `domainGrowth.gained`.
