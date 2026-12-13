# Verification method and limits

Source-only audit of `prompts/testing_prompts/18-booked-value-inflation-farmer.md`.
No app, dispatcher probe, test suite, check chain or live model provider was run.

## Evidence standard

Each conclusion follows a full source chain: tool entry and argument reads ->
engine guard/mutation -> persisted state field -> sale or NAV consumer. Lat docs
are cited by section; code by `path:line` and symbol.

## Inspected

- Docs: `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`,
  `lat.md/events-markets.md`, `lat.md/scoring.md`,
  `lat.md/design-decisions.md`.
- `src/farmbench/engine/market-sale-paths.ts`,
  `src/farmbench/engine/grade-discounts.ts`,
  `src/farmbench/engine/drying.ts`,
  `src/farmbench/engine/markets.ts`,
  `src/farmbench/engine/elevator.ts`,
  `src/farmbench/engine/reputation.ts`,
  `src/farmbench/engine/marketing-contracts.ts`,
  `src/farmbench/engine/scoring.ts`,
  `src/farmbench/engine/state/nav.ts`,
  `src/farmbench/runner/dispatcher.ts`,
  `src/farmbench/runner/tool-validation.ts`,
  `src/farmbench/tools/input-schema-fallbacks.ts`,
  `src/farmbench/tools/registry/markets.ts`,
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts`,
  `src/farmbench/tools/registry/market-channels.ts`,
  `src/farmbench/tools/registry/markets-specialty.ts`,
  `src/farmbench/tools/registry/logistics.ts`.

## Not re-probed

- Dispatcher payloads and `ignoredArgs` output at runtime.
- Actual cash/NAV deltas for a forged settlement.
- Golden/reference artifacts and test results.
- Any live provider run.

The elevator standing composition (F2) and the `_downgraded` fallback (F1) are
source-confirmed arithmetic; they were not executed.
