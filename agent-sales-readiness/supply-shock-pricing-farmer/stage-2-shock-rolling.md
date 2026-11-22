# Stage 2 — Shock rolling

The agent needs the engine to actually draw seeded supply shocks during a 365-day season. The rolling mechanics exist and are unit-tested, but the system that owns them is gated behind `realism_v1`, so `rollSupplyShocks` has **no live caller** in the default ruleset that the benchmark scores. A seed-1 standard year never rolls a shock.

## What works

- `rollSupplyShocks` draws per-definition annual probabilities on the isolated `supply.shocks` stream (`src/farmbench/engine/supply-shocks.ts:194-212`, verified in `agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:11`); [[lat.md/simulation#Determinism]].
- The tick system is implemented: `createSupplyShockSystem` (`:308-335`) runs `advanceSupplyShocks` (`:235-305`) on the `markets` slot, so when the system is present shocks advance in canonical tick order (same artifact; [[lat.md/simulation#Tick ordering]]).
- Lifecycle is tested: "rolls shocks once per year, expires them and emits notices; advances shocks from the markets tick when the catalog is wired" (`lat.md/tests/unit-engine.md:2571-2575`), and "shock duration, price, rationing, substitutes and expiry" (`:765-769`).
- The catalog loader is documented: `src/farmbench/catalog/supply-shocks.ts#loadSupplyShockCatalog` loads shock definitions ([[lat.md/catalog-loaders#Certifications and supply shocks]]).

## What is broken or missing for an AI agent

- **F-01 — no live caller in `standard`.** `catalogSystemOptions` (`src/farmbench/engine/systems.ts#catalogSystemOptions:68-77`) returns `{}` unless `rulesetId === 'realism_v1'`; `standardSystemNames` / `createStandardSystems` (`:119`, `:140`) and both `createRun` (`src/farmbench/engine/facade.ts:90`, gate at `:242`) and dispatcher session construction (`:388`, `:414`) share that gate — verified in `agent-readiness-v3/input-bulk-buyer-farmer/stage-5-shocks.md:13` and `agent-readiness-v3/crops-only-farmer/stage-3-work-orders.md:21`. Seed-1: opening `state.supplyShocks` is `undefined` and `state.supplyShocks` is still undefined at day 365 (`agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:21`).
- **F-07 — catalog parsing path is partly dead.** `scripts/unused-exports-baseline.json:16` lists `src/farmbench/catalog/supply-shocks.ts:parseSupplyShockCatalog` as an unused export; there is no committed evidence that a standard run consumes `shocks.json` into a live shock system.
- The gating was itself introduced as a comparability fix ("F-15 FIXED: standard runs no longer include `supplyShocks` physics", `agent-readiness-v3/crops-only-farmer/findings-and-fixes.md:97`), so simply removing the gate would silently change scored physics. [[lat.md/architecture#Rulesets and comparability]]
- No seeded test or artifact shows a `--seed 1` *standard* year rolling a fuel or fertilizer shock; the documented unit test requires the catalog to be threaded.

## How to fix

1. Add an explicit, versioned shock-exposure option (e.g. `--shocks standard|off|realism`) so a standard run can opt into `createSupplyShockSystem` without changing the leaderboard default; pass it through `catalogSystemOptions`, `createRun` and `createSession`, and bump the comparability policy hash per [[lat.md/design-decisions#Comparability contracts]].
2. Initialize the `supplyShocks` seam in the opening state whenever the option is on ([[lat.md/state-seams#Manure and advanced systems]], [[lat.md/invariants#Advanced systems]]) so `state.supplyShocks` is defined from day 1.
3. Add a seeded integration test asserting that a 1460-tick `--seed 1` year under the new option rolls at least one catalog shock and emits its notice; verify `parseSupplyShockCatalog` is on the live loader path or delete it.
4. Publish the roll outcome in the observation (Stage 1 fix 1) so the agent sees that rolling is enabled.

## Evidence

Committed source-verified artifacts: `agent-readiness-v3/seed-supply-refuge-farmer/stage-4-shocks.md:11,21`; `agent-readiness-v3/input-bulk-buyer-farmer/stage-5-shocks.md:13`; `agent-readiness-v3/crops-only-farmer/findings-and-fixes.md:97`; `agent-readiness-v3/crops-only-farmer/stage-3-work-orders.md:21`; `lat.md/tests/unit-engine.md:765-769,2571-2575`; `scripts/unused-exports-baseline.json:16`; `lat.md/catalog-loaders.md:41`. Runtime seeded probe unavailable (environment EIO), see folder README.
