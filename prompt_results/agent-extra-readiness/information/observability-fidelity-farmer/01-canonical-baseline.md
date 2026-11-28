# Stage 1 — Canonical baseline

**Question:** capture canonical state for a fixed `--seed 1` before any fidelity transformation is applied.

## What works

- `src/farmbench/engine/facade.ts#createRun` builds canonical `FarmState` from the catalog and seed; fidelity is not a parameter of run creation. `src/farmbench/engine/scoring.ts#scoreFarmRun` and `ToolEnvelope.navCents`/`stateHash` (`src/farmbench/runner/dispatcher.ts`) are derived from canonical session state. **[source-verified]**

## What is broken / missing

- No runtime baseline was captured this re-run (bun unavailable). The committed `docs/reference/scripted-year-baseline.json` provides fixed-seed canonical NAVs for the scripted driver, but not a fidelity sweep. **[committed-artifact]**

## How to fix

- Add a fixed-seed probe that snapshots canonical hash/NAV once and reuses it as the oracle for the four-level sweep in Stage 8.
