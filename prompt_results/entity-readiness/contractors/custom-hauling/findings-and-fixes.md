# Findings and fixes — `hauling` custom hire

Source-only; all findings **source-verified** against current `src/farmbench`. No runtime probe.

## HL-01 — Low: published quote surface is nine weeks, not eight
`machinery.ts:715,1979` (`contractorMarketView(...,9)`, `weekCount=9`), descriptions `699,1975`. Align docs or code. Positive: both reads publish the documented count. Negative: beyond-horizon start days still return `CONTRACTOR_UNAVAILABLE`.

## HL-02 — High: immediate hire is not recorded-only — it moves grain
**Where.** `tools/registry/machinery.ts:2905-2940` builds `WO-CONTRACTOR-HAUL` and calls `applyHaulWorkOrder` (`engine/crop-haul.ts:139-226`) when `lotId` + positive `bushels` are supplied; that function debits the source lot, posts a `storage`/`cash` handling fee and creates an elevator receiving lot (`crop-haul.ts:156-226`). By contrast the booked path sets `effectKind:'recorded_only'` (`machinery.ts:2414`) and Night returns unchanged state (`coop-system.ts:743-749`). The tool description at `2011` acknowledges both.
**Impact.** The prompt's defining claim — "recorded only ... no field effect, distinct from the elevator haul booking that actually moves grain" — is false for the immediate path: an agent can pay 700–1750¢/acre and move grain in the same call, bypassing the `schedule_delivery` receiving-slot check (`logistics.ts:635-655`). Materially misleading and a gate-separation gap.
**Fix.** Either make every `hauling` hire recorded-only (remove the immediate `applyHaulWorkOrder` branch and require `schedule_delivery`), or honestly document and gate the immediate branch through the same receiving-slot/occupancy check used by `schedule_delivery`. Keep `effectKind:'recorded_only'` authoritative on bookings.
- Positive: a recorded-only booking posts cost only; grain moves only via the shared delivery path.
- Negative: an immediate hire with a lot cannot bypass the receiving-slot/occupancy gate.

## HL-03 — Medium: below-quote rate rejected only on future bookings
`machinery.ts:2346-2362` vs immediate `2504-2509`. Apply the same floor check to the immediate offer. Positive: at/above quote succeeds on both paths. Negative: below quote on either path returns `VALIDATION_ERROR`.

## HL-04 — Medium: no compact-observation alert for a recorded-only haul booking
`observe.ts#buildObservation:2420-2460`; `observe-alerts.ts:1613-1691` (till/bale/plant only), though the hire response and Night notice are explicit (`machinery.ts:2457-2458`; `coop-system.ts:1190`). Add a hauling booking alert naming `schedule_delivery`/`cancel_contractor_booking`. Positive: an actionable alert appears. Negative: no booking emits no alert.

## HL-05 — Low: quote rounding and unused cancellation field
`commercial-helpers.ts:27` (`Math.round`, not `ceil(rateCents/10)`); `contractor-capacity.ts:277,393` (`ContractorBooking.cancellationPenaltyCents` per crew-day, unused). Unify rounding authority; drop or recompute the field from locked cost. Positive: quote/floor and all penalty paths agree. Negative: a high offer cannot change the forfeiture.

## HL-06 — Low: stale prior findings resolved in current source
Prior folder claimed fractional-acre crash, no Night +2, unadjusted market, owned-machine wear, unforfeited expiry, year-blind booking and phantom feed/delivery. Current source: `machinery.ts:2156-2166,546-570,2955-2957,3041-3043,500-507`; `coop-system.ts:1171-1198,914-962,743-749`. Mark resolved; reissue only current defects.

No source, test, catalog, config or `lat.md/` file was modified.
