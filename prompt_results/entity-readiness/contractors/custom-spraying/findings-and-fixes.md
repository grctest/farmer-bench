# Findings and fixes — `spraying` custom hire

Source-only; all findings **source-verified** against current `src/farmbench`. No runtime probe.

## SP-01 — High: immediate hire performs an ungated chemical application
**Where.** `tools/registry/machinery.ts:2802-2864` builds `WO-CONTRACTOR-SPRAY` and calls `applySprayWorkOrder` (`engine/crop-operations.ts:965-1003` → `#applySprayWorkOrderCore:532-776`) directly, bypassing the `spray_field` handler's `checkStandardSprayBlocks` legal-mirror gate (`tools/registry-work-orders.ts:1613,1645-1664` → `LABEL_VIOLATION`), `EXPIRED_STOCK` check (`1590-1603`), non-legal violation booking (`1665-1683`) and applicator-certification activation (`1604-1605`). The `ENABLING_TOOL_REQUIRED` branches at `machinery.ts:2067-2088` cover only plant/drill; `2813-2829` covers only missing product/rate.
**Impact.** A caller can pay 900–2250¢/acre for a spray that the public `spray_field` tool would refuse for PHI/REI/water setback, expired stock, missing certification or pollinator hazard. The prompt's defining capability — "immediate use REJECTED with `ENABLING_TOOL_REQUIRED`; the hire only secures capacity" — is dead. Apiary protection is reduced to a 0.9 efficacy factor (`crop-operations.ts:723-728`), not the `pollinatorAllowed` gate (`application-constraints.ts:269-270,440`).
**Fix.** In `machinery.ts`, reject any non-`bookOnly` spraying hire that has no `startDay` with `ENABLING_TOOL_REQUIRED` naming `spray_field`, or route the immediate path through the same `checkStandardSprayBlocks`/`applySprayLabelChecks` authority used by `spray_field`. Never let a caller-declared label waive those gates.
- Positive: a booked spray with a gated `spray_field` completion settles and applies real crop effects.
- Negative: an immediate spraying hire with product/rate returns `ENABLING_TOOL_REQUIRED` (or `LABEL_VIOLATION`) with unchanged state, cash and inventory.

## SP-02 — Low: published quote surface is nine weeks, not eight
`machinery.ts:715,1979` (`contractorMarketView(..., 9)`, `weekCount = 9`), descriptions `699,1975`. Align docs or code. Positive: both reads publish an identical documented count. Negative: beyond-horizon start days still return `CONTRACTOR_UNAVAILABLE`.

## SP-03 — Medium: below-quote rate rejected only on future bookings
`machinery.ts:2346-2362` vs immediate `2504-2509` (offer ignored). Apply the same integer/≥quote check to `offeredImmediateRate`. Positive: at/above quote succeeds on both paths. Negative: below quote on either path returns `VALIDATION_ERROR` with no mutation.

## SP-04 — Low: quote rounding differs from `ceil(rateCents/10)`
`commercial-helpers.ts:27` (`Math.round`) and `machinery.ts:569`. Unify the rounding authority or correct the documentation. Positive: quote and floor check agree. Negative: a one-cent-below quote is rejected.

## SP-05 — Low: `ContractorBooking.cancellationPenaltyCents` is not 25% of locked cost
`contractor-capacity.ts:277,393` vs handlers' `cancellationPenaltyFromCostCents` (`machinery.ts:2468-2469,3076`). Unused today; remove or recompute from locked cost. Positive: all penalty paths agree. Negative: a high offer cannot change the forfeiture.

## SP-06 — Medium: no compact-observation alert for a live spraying booking
`observe.ts#buildObservation:2420-2460`; `observe-alerts.ts:1613-1691` (till/bale/plant only). Add a spraying booking alert naming `spray_field` with the booking id and due day. Positive: an actionable alert appears while a booking is live. Negative: no spray booking emits no alert.

## SP-07 — Low: stale prior findings resolved in current source
Prior folder claimed no Night +2, unadjusted market quotes, owned-machine wear for hires, unforfeited expiry and year-blind booking capacity. Current source: `coop-system.ts:1171-1198`, `machinery.ts:546-570`, `2955-2957,3041-3043`, `914-962`, `500-507`. Mark those historical IDs resolved; reissue only current defects.

No source, test, catalog, config or `lat.md/` file was modified.
