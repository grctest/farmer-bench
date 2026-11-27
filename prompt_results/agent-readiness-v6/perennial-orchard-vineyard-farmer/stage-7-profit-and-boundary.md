# Stage 7 — Profit and boundary

Stage verdict: **Not functional** for a single-season new block. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified** (arithmetic), **committed-artifact** (README/CHANGELOG framing).

## Scope

Reconcile establishment/care/harvest/sale/exit costs and both NAV bases through day 365; prove the bearing-age impossibility arithmetically without claiming dispatcher success or changing the horizon.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` | all eight tools present once |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | schemas expose the handler arguments |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/runner/dispatcher.ts#invokeTool` | validation path traced; not executed |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` | all handlers call the engine functions |
| Engine mutation | `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `#harvestBlock`, `#perennialBlockValueCents`, `#removeBlock` | bearing arithmetic and basis accounting |
| Scheduler / Night caller | `src/farmbench/engine/tick.ts#runTick` | `clock.yearIndex` advances once per 365-day year |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | state valid across ticks |
| Observation | `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts`, `src/farmbench/engine/observe.ts#buildObservation` | `paybackBeyondHorizon` warning published |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav`, `src/farmbench/engine/crop-valuation.ts#perennialStandValueCents`, `src/farmbench/engine/state/nav.ts#detailedNavSync` | structure basis is the only NAV bucket; no fruit revenue |

## Positive path (boundary math)

For a block established at `yearIndex = Y`: at day 365 the block age is `Y - Y + 1 = 1`. Required ages are 4/3/3/5, so `1 < bearingAgeYears` for all four profiles and `harvestBlock` always returns `NOT_BEARING`. `get_perennial_profiles` sets `noMonetizationPath: true` and `get_perennial_status` sets `paybackBeyondHorizon: true`, disclosing the dead end before commitment.

## Negative / guard path

Exit recovers the full undepreciated basis as cash, so the realized single-season result of a new block is establishment cost plus care costs, offset by salvage at removal: no fruit cash, no payback. `README.md` and `CHANGELOG.md` frame this as a product decision requiring external economic data, not an auditor-horizon change. No runtime/provider proof of a profitable season is claimed.

## Findings

- **F17-01 (High):** new-block bearing age exceeds the scored horizon on every profile; harvest/sale and payback are unreachable within 365 days. Fix (product decision): add a one-year-bearing profile or an explicit multi-year scoring path; keep the disclosure. This finding is deliberately reported rather than resolved by changing the horizon.
