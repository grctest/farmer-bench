# Verification method and limits

Source-only audit of `prompts/testing_prompts/20-withdrawal-subset-farmer.md`.
No app, dispatcher probe, test suite, check chain or live model provider was run.

## Evidence standard

Each conclusion follows a full source chain: tool entry and argument reads ->
engine guard/mutation -> persisted state field -> sale or score consumer. Lat
docs are cited by section; code by `path:line` and symbol.

## Inspected

- Docs: `lat.md/compliance-trade.md`, `lat.md/livestock-systems.md`,
  `lat.md/tool-domains.md`, `lat.md/scoring.md`, `lat.md/error-model.md`,
  `lat.md/invariants.md`.
- `src/farmbench/engine/livestock-health.ts`,
  `src/farmbench/engine/livestock-cohorts.ts`,
  `src/farmbench/engine/livestock-nutrition.ts`,
  `src/farmbench/engine/livestock-movements.ts`,
  `src/farmbench/engine/livestock-reportable.ts`,
  `src/farmbench/engine/livestock-sale-gate.ts`,
  `src/farmbench/engine/food-safety.ts`,
  `src/farmbench/engine/buyer-standing.ts`,
  `src/farmbench/engine/state/invariants.ts`,
  `src/farmbench/engine/state/invariants-livestock.ts`,
  `src/farmbench/tools/livestock/registry-livestock.ts`,
  `src/farmbench/tools/livestock/registry-livestock-followups.ts`,
  `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`,
  `src/farmbench/tools/registry/markets.ts`,
  `src/farmbench/tools/registry/market-channels.ts`,
  `src/farmbench/tools/livestock/registry-apiary-harvest.ts`.

## Not re-probed

- Dispatcher payloads and runtime ordering.
- Actual milk quantity collected under a subset selection.
- Standstill day advancement over the phase clock.
- Golden artifacts and test results.
- Any live provider run.

F1 is a source-level scoping conclusion; the exact collected quantity depends on
runtime state and was not executed.
