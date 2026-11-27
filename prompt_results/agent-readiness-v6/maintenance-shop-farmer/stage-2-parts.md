# Stage 2 — Parts (maintenance-shop farmer)

**Stage verdict: Fully functional (technical).** Part IDs are catalog-authoritative, quantities are floored to integers, cost and lead days come from `SHOP_PARTS`, and line caps/cash gates return specific rejection codes. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_shop action=order partId=... quantity=...` | `partId`/`part_id`, `quantity`; aliases via fallback keys | `shopToolEntries` :22 | `orderParts(state, partId, quantity, clock)` `src/farmbench/engine/shop.ts:124` | `addInfoDays` computes `arrivesDay`/`arrivesYearIndex`; Night materializes arrivals and debits cash | `UNKNOWN_PRODUCT`, `VALIDATION_ERROR`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `NOT_FOUND` | source-verified |
| `onHandParts` | engine read | called by shop status handler | `src/farmbench/engine/shop.ts:182` | — | on-hand gating for repair jobs | source-verified |

## Complete trace

`orderParts` checks `Object.hasOwn(SHOP_PARTS, partId)` part authority, rejects non-finite or sub-1 quantities with `Math.floor(quantity) < 1`, caps distinct lines with `MAX_PARTS_LINES`, computes `costCents = profile.costCents * Math.floor(quantity)`, and checks cash before writing. Reorders of an existing part accumulate quantity while preserving the first `arrivesDay`/`arrivesYearIndex`. Arrival arithmetic uses `addInfoDays`, so a lead day that crosses the year boundary is handled by the shared day helper. Rejection paths return the original `state`, so a failed order leaves no partial debit or ledger row. `onHandParts` is the single stock authority consumed by repair-job gating.

## Findings raised in this stage

- None. Parts are a complete technical loop; economics remain unproven at stage 7.
