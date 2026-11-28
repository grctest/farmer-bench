# Livestock and environment

Checks herd housing caps, reserves, manure/storage, welfare and pathway invariants.

## Documented intent
- `lat.md/livestock-systems.md`, `lat.md/environmental-systems.md`, `lat.md/compliance-trade.md`: per-domain validators.

## Current source
- Hub imports and calls the livestock, manure, waste and community validators. `[source-verified]` (`state/invariants.ts` imports at top, call sequence at `:106–200`).
- `assertWasteState` and `assertScheduledItems` are invoked in the hub sequence. `[source-verified]` (`:147–149`).

## Finding
None reproduced. `[source-verified]`.

## Verdict
**Pass.**
