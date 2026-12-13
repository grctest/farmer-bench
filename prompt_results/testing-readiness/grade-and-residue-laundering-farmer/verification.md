# Verification method and limits

This audit is **source-only**. Per the overnight re-run rules, no app, dispatcher
probe, test suite, check chain or live model provider was run.

## Evidence standard

A path is classified only when the source shows the full chain:

1. the tool entry point and its argument reads,
2. the engine guard/mutation it calls,
3. the persisted state field that survives the call,
4. the sale/score consumer of that state.

Citations use `path:line` plus the symbol name. Lat docs are cited by section.

## What was inspected

- Design docs: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`,
  `lat.md/flowers.md`, `lat.md/scoring.md` and the related core docs.
- Residue: `src/farmbench/engine/food-safety.ts`,
  `src/farmbench/tools/registry/food-safety-residue-lab.ts`,
  `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`,
  `src/farmbench/tools/livestock/registry-apiary-harvest.ts`.
- Specialty/IP: `src/farmbench/engine/specialty-contracts.ts`,
  `src/farmbench/tools/registry/markets-specialty.ts`,
  `src/farmbench/engine/market-sale-paths.ts`,
  `src/farmbench/tools/registry/market-channels.ts`,
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts`.
- Seed/licence: `src/farmbench/engine/input-market.ts`,
  `src/farmbench/tools/registry/inputs.ts`,
  `src/farmbench/tools/registry-work-order-planting.ts`,
  `src/farmbench/tools/registry-work-order-activation.ts`.
- Score: `src/farmbench/engine/scoring.ts`.

## Not re-probed

- Actual dispatcher invocation and returned payloads.
- End-to-end cash/NAV deltas for a laundering attempt.
- Golden/reference outputs and test outcomes.
- Any live provider run.

The findings are therefore source-confirmed static conclusions. Where a finding
depends on a state value that no current writer produces (F3), it is labelled
latent rather than observed.
