# Stage 1 — Canonical baseline

Capture canonical state for a fixed `--seed 1` before any fidelity transformation.

## What works

- `createRun` (`src/farmbench/engine/facade.ts`) builds opening state from `run-config` + catalog; `resolveRunSettings` (`src/farmbench/settings.ts:317`) defaults observability to `full`, so an unconfigured run's view equals canonical. **[source-verified]**
- `snapshot`/`stateHash` use the non-cached canonical hash (`src/farmbench/core/canonical.ts#canonicalHash`), so in-place mutation cannot fake a baseline digest. **[source-verified]**
- Fidelity is a view knob only: `applyObservability` (`src/farmbench/runner/observability.ts:185`) takes `Observation` and returns `ObservabilityReport`, never `FarmState`; there is no import of engine state mutation. **[source-verified]**

## What is broken / missing

- No provider-free `--seed 1` driver publishes a canonical baseline hash alongside a projected view, so the audit cannot point to an observed pre-projection digest. **[source-verified]**
- No runtime probe was run (`bun` unavailable). **[environment-verified]**

## Fix

Emit `canonicalStateHash` in the run report for fixed seeds and add a scripted check asserting it is identical across `--observability full|noisy|delayed|missing`.
