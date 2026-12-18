# Stage 7 — Settlement

Question: do cash, NAV and outcomes match across fidelity levels for the same seed and actions?

## What works

- **No engine consumer of the fidelity level.** A grep of `src/farmbench/engine/` for `.observability` finds only: `facade.ts` lines 160–162 (config pass-through), `facade.ts` line 239 (destructured-and-discarded override), `run-config.ts` lines 214–237 (validation/metadata), `state/invariants-advanced-systems.ts` lines 516–517 (membership check). None is in a settlement, tick, finance or scoring path.
- **Settlement authorities are level-blind.** `engine/scoring.ts#scoreFarmRun` computes holding and forced marks from settled state; `engine/state/nav.ts#navFor`/`#terminalNavCents` tag bases without reading fidelity; `engine/tick.ts#runTick` runs the canonical system set. `lat.md/architecture.md#Run scoring` lines 37–41 and `#Rulesets and comparability` lines 43–52 confirm difficulty changes capital/events/observation, never physics or scoring.
- **Advisory reads cannot settle.** `ADVISORY_PROJECTION_BASIS`/`FORECAST_BASIS` carry `settlementInput: false` (`engine/observe.ts` lines 889–898), and `buildObservation` keeps advisory ids disjoint from `settlementBasis.persistedIds` (line 4693). Fidelity perturbs only the projected copy of these views; the underlying persisted values are unchanged.
- **The `full` level is identity**, so a baseline settlement is the canonical one (`observability.ts#applyObservability` line 190).

## What is broken or missing

- **No cross-level executed settlement comparison** (probes/tests forbidden). Static evidence is strong, but there is no committed `--seed 1` artifact that records equal cash/NAV/outcome across all four levels for identical calls.
- **`reportKey` includes level and seed** (`observability.ts` lines 194, 277–289), so results are *grouped* by fidelity; two otherwise identical runs at different levels are expected to have different report keys, which is correct but means the evidence bundle deliberately separates them.
- **`runScenario` can mislabel the effective level** (F9), so a manifest that reports `observabilityLevel: 'missing'` with `observability: 'full'` could mislead a settlement comparison keyed on the label.

## Evidence

- Grep over `src/farmbench/engine/` for `.observability`: `facade.ts` 160–162, 239; `run-config.ts` 214–237; `state/invariants-advanced-systems.ts` 516–517.
- `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/state/nav.ts#navFor`; `src/farmbench/engine/tick.ts#runTick`.
- `src/farmbench/engine/observe.ts` 889–898, 4693.
- `lat.md/architecture.md#Run scoring` 37–41, `#Rulesets and comparability` 43–52; `lat.md/scoring.md`.

## Fix

None for the settlement path. To convert the static conclusion into observable evidence, commit a fixed-seed cross-level manifest (prohibited from being generated in this audit run).
