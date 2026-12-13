# Verification method and limits

Source-only audit of `prompts/testing_prompts/19-partial-delivery-farmer.md`.
No app, dispatcher probe, test suite, check chain or live model provider was run.

## Evidence standard

Each conclusion follows a full source chain: tool entry and argument reads ->
engine guard/mutation -> persisted state field -> sale or score consumer. Lat
docs are cited by section; code by `path:line` and symbol.

## Inspected

- Docs: `lat.md/livestock-systems.md`, `lat.md/community-welfare.md`,
  `lat.md/finance.md`, `lat.md/invariants.md`, `lat.md/error-model.md`,
  `lat.md/scoring.md`.
- `src/farmbench/engine/livestock-value.ts`,
  `src/farmbench/engine/livestock-cohorts.ts`,
  `src/farmbench/engine/livestock-health.ts`,
  `src/farmbench/engine/livestock-nutrition.ts`,
  `src/farmbench/engine/livestock-sale-gate.ts`,
  `src/farmbench/engine/livestock-movements.ts`,
  `src/farmbench/engine/livestock-reportable.ts`,
  `src/farmbench/engine/food-safety.ts`,
  `src/farmbench/engine/buyer-standing.ts`,
  `src/farmbench/engine/reputation.ts`,
  `src/farmbench/engine/ledger.ts`,
  `src/farmbench/engine/state/invariants.ts`,
  `src/farmbench/runner/dispatcher.ts`,
  `src/farmbench/tools/livestock/registry-livestock.ts`,
  `src/farmbench/tools/livestock/registry-livestock-sales.ts`,
  `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`,
  `src/farmbench/tools/registry/markets.ts`,
  `src/farmbench/tools/registry/market-channels.ts`,
  `src/farmbench/tools/registry/logistics.ts`,
  `src/farmbench/tools/registry/advanced-systems.ts`,
  `src/farmbench/tools/tool-codes.ts`.

## Not re-probed

- Dispatcher payloads and code ordering at runtime.
- Cash/ledger deltas for an accepted partial delivery.
- Whether the dairy draw is physically per-cow in the UI.
- Golden artifacts and test results.
- Any live provider run.

F1 is a source-level scoping conclusion; the exact collected milk quantity
depends on runtime state and was not executed.
