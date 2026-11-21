# Stage 7 — Profit and invariants

**Intended behavior.** Both enterprises must coexist for the whole 365-day season without invariant failures, and a fixed seed should end profitable. Design intent: `lat.md/simulation.md#Simulation core` and `#Farm state and invariants` (one fail-fast gate on every tick), `lat.md/state-model.md#Active domains` and `#Core and extensions`, `lat.md/invariants.md#Invariant hub`, `lat.md/scoring.md#NAV and outcomes`, and `lat.md/validity-evidence.md#Baselines`.

**What works now.**

- **Dual-domain state is valid and legible in probes.** Across seed-1 runs that registered feedlot + beef herds, established/placed an apiary, cut hay, applied manure to soil, created work orders and sold honey, no `assertStateInvariants` failure surfaced. `createRun` and `restoreRun` now compose `assertStateInvariants` **and** `assertDomainCapabilities` (`src/farmbench/engine/facade.ts:154-155,210-211`), so adding a second enterprise cannot run a dependent system without its domain (IE-11 partial FIXED).
- **Adding a domain does not diverge the tick set.** `CANONICAL_SYSTEM_ORDER` is fixed (`src/farmbench/engine/tick.ts:18-35`) and `createStandardSystems` is cached per ruleset in `endPhase` (`src/farmbench/engine/facade.ts:238-262`); the tick system set stays static as `activeDomains` grows. Observation reports the gained domains (`["farm","livestock","apiary","bees","machinery","storage"]` in the probe).
- **Both loops settle real cash.** Feedlot/beef manure, home-grown feed, honey grade and crop work orders all produced persisted ledger/state mutations in probes (stages 2–6). Active-domains capability checks and the per-tick ledger/cash invariant held.
- **Crash classes from v1/v2 remain closed:** unique notice ids, quality clamps, compost N via `applyNutrientFlux`, `GENETICS_LEDGER_CAP`, water-date normalization, and domain-rejection result codes (`lat.md/agent-readiness.md#Post-v2 remediation pass`).

**What is broken or missing now.**

- **IE-8 — High, STILL-OPEN (external data/product decision):** every published seed is unprofitable. Seed 1: opening NAV `26,586,000¢` → terminal `20,951,406¢`, `profitCents -5,634,594`, `profitable:false`; seeds 2/3 are also negative (`docs/reference/scripted-year-baseline.json:14-44`). Fixed-cost/yield calibration and a profitability floor still need external economic data (`lat.md/validity-evidence.md#Baselines`); `scripts/check-reference-year.ts` verifies hashes/NAVs but does not enforce a floor.
- **No two-enterprise driver or baseline.** Only `noop_loop` and `scripted_farm_year` ship in the CLI (`src/farmbench/cli/commands/run.ts:22-23`), and the script is crop+layer. "Ends profitable with two enterprises" is not demonstrated anywhere (IE-8).
- **IE-13 — Medium, STILL-OPEN:** the canonical opening pre-seeds a layer herd, so a strict "exactly two" persona starts with three enterprises unless it divests (no tool exists). See stage 1.
- **IE-10 — Medium, STILL-OPEN:** system order causes a one-tick cross-domain lag and stale trafficability (stage 5). This does not fail an invariant but can mislead the agent's scheduling.
- **NEW IE-18 — Low:** full invariant validation is night-only by default; interactive two-domain phases are only checked at night unless `FARMBENCH_VALIDATE=always` is set (`src/farmbench/engine/facade.ts:268`, `src/farmbench/settings.ts:159`).
- **IE-14 — Low, PARTIAL dead code/doc drift:** `ForageLotRecord.depleted` is now set on consumption (`src/farmbench/engine/forage.ts:353`), but `storedQuantityByUnit`/`storedQuantityInStructure` still ignore `productId` (`src/farmbench/engine/storage-logistics.ts:102-125`), and `applyManureToZones` (`src/farmbench/engine/spatial-nutrients-spray-health.ts:866`) still has no production caller. `lat.md/scheduler.md:3` overstates "single mutation path."

**Exact fixes.**

1. Calibrate fixed costs/yields from external data and add a two-enterprise driver plus a published fixed-seed baseline; enforce a profitability floor in `scripts/check-reference-year.ts` only once a seed clears it (IE-8). This is a data/product decision, not an arbitrary local constant.
2. Add a clean two-enterprise opening scenario or a divest-enterprise tool (IE-13).
3. Move the trafficability write into climate, or document the one-tick lag (IE-10).
4. Set `validateAlways` from run config for dual-domain runs (NEW IE-18); add productId filters to the storage aggregators; wire or delete `applyManureToZones` (IE-14).
