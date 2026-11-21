# Stage 7 — Outcome

## Intended behavior

Multiple domains must coexist in state, invariants must hold each tick, NAV/cash must be positive on a fixed seed after switch costs, and `farmPlanVariance` must reflect the changed plan. Outcomes must be comparable across bases and rulesets. Intent: `lat.md/state-model.md#Active domains`, `lat.md/invariants.md`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/architecture.md#Rulesets and comparability`.

## What works now

- **Coexistence and invariants verified (seed 1):** after adding bees, a second layer herd, a bought field, a lease, a hired worker and a machine, `assertStateInvariants(state)` returned OK and the clock advanced to day 4 with no throw. `activeDomains` reported `farm|livestock|apiary|bees|machinery|storage`. The invariant hub is presence-agnostic (`src/farmbench/engine/state/invariants.ts`, `lat.md/invariants.md`) and the tick-system set never diverged (`src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/systems.ts#createStandardSystems`).
- **FIXED (S7 structural):** `computeNav` now carries NAV buckets for `automationAssets`, `sensors` and `waterRights` (`src/farmbench/engine/scoring.ts:46-50,91-107,129-155,216-217,247-249,325-360,479-481`). Seed-1 probe: buying a `security_camera` for 400,000¢ moved `automationAssets` NAV 0→400,000¢ while cash fell 10,000,000¢→9,537,653¢; invariants held. v2's "capital debited but valued at 0¢" is fixed. Dual-basis `scoreFarmRun` still always returns both holding and forced-liquidation bases (`lat.md/scoring.md#NAV and outcomes`).
- `get_farm_plan_variance` honours `planId` and returns ledger-derived actuals (stage 1), so a selected revision can be compared — provided the plan can survive a tick (see N3).

## What is broken / missing now

- **Profitability is still unproven (S7 economic, STILL OPEN).** `docs/reference/scripted-year-baseline.json` shows the scripted driver losing on all three seeds: seed 1 opening NAV 26,586,000¢ → terminal 20,951,406¢ (`profitCents: -5,634,594`, `profitable: false`); seeds 2 and 3 lose 5,100,325¢ and 4,928,778¢. `README.md:3,5` and `lat.md/agent-readiness.md:27,35` frame the run as not reliably profitable; `scripts/check-reference-year.ts` enforces no profitability floor. No adaptive multi-domain profitable reference exists. This needs external economic calibration, not a code fix.
- **NEW CRITICAL (N3) blocks the variance half of this stage:** a re-baselined plan crashes the next tick (`src/farmbench/engine/state/invariants-extra.ts:1325` vs `src/farmbench/engine/farm-plan.ts:112-145`). So "farmPlanVariance reflects the changed plan" cannot be satisfied end-to-end today.
- **S9 run-config gaps (STILL OPEN):** `buildOpeningState` is referenced only by tests (`src/farmbench/engine/state/opening-scenarios.ts:71`), while `createRun` calls `buildStartingState` directly, so seed 1 always uses the canonical opening; `resolveRunConfig` stores `shockFrequencyMultiplier` only when `<= 1` (`src/farmbench/engine/run-config.ts:240-242`) and `shockFrequencyMultiplierFor` falls back to constants (`:252-264`), dropping catalog multipliers >1. A future tool mutating `rulesetId` could swap systems silently via the facade cache keyed on `rulesetId`.
- Mixed-domain comparability under both rulesets is sound today because no tool writes `rulesetId` and `parseRulesetId` fails closed (`src/farmbench/engine/run-config.ts`, `lat.md/architecture.md#Rulesets and comparability`).

## Exact fixes

1. Fix the invariant/plan conflict (N3, stage 1) so an amended plan survives a tick and variance can re-baseline.
2. Do **not** invent arbitrary profitability constants; publish at least one fixed-seed adaptive reference only after fixed-cost/yield calibration supplies real data, then add a profitability floor.
3. Thread `--opening <id>` through the run CLI → `createRun({ openingId })` → `buildOpeningState`; store the raw shock multiplier and clamp only in the consumer; freeze `runConfig` and reject tool states whose `rulesetId` changes.
