# Findings and fixes — `trucking` custom hire

Source-only; all findings **source-verified** against current `src/farmbench`. No runtime probe.

## TR-01 — Low: published quote surface is nine weeks, not eight
`machinery.ts:715,1979`. Align docs or code. Positive: both reads publish the documented count. Negative: beyond-horizon start days still refuse.

## TR-02 — High: immediate hire is not recorded-only — it moves grain
**Where.** `tools/registry/machinery.ts:2905-2940` calls `applyHaulWorkOrder` (`engine/crop-haul.ts:139-226`) for `lotId` + positive `bushels`; booked hires are recorded-only (`machinery.ts:2414`; `coop-system.ts:743-749,1141-1199`).
**Impact.** The prompt's defining claim — "recorded only — a booked cost and crew-day ledger with no field effect" — is false for the immediate path. An agent paying 900–2250¢/acre can move grain in one call, bypassing the `schedule_delivery` receiving-slot check (`logistics.ts:635-655`). Tool text and Night notices say "recorded only" without qualifying the branch (`machinery.ts:2011`; `coop-system.ts:1190`), which is materially misleading.
**Fix.** Make every `trucking` hire recorded-only (remove the immediate `applyHaulWorkOrder` branch and require `schedule_delivery`), or document/gate the immediate branch through the same receiving-slot authority and stop calling it recorded-only in responses.
- Positive: every hire posts cost only; grain moves only via the shared delivery path.
- Negative: an immediate hire cannot bypass receiving-slot/occupancy checks.

## TR-03 — Medium: below-quote rate rejected only on future bookings
`machinery.ts:2346-2362` vs `2504-2509`. Apply the floor to immediate offers. Positive: at/above quote succeeds on both paths. Negative: below quote on either path returns `VALIDATION_ERROR`.

## TR-04 — Medium: no compact-observation alert for a trucking booking, and no CDL status
`observe.ts#buildObservation:2420-2460`; `observe-alerts.ts:1613-1691` (till/bale/plant only); no CDL/axle check in `hire_contractor`. Add a trucking booking alert naming `schedule_delivery`/`cancel_contractor_booking` and, if CDL rules are in scope, a delivery-path status read. Positive: an actionable alert appears. Negative: no booking emits no alert.

## TR-05 — Low: quote rounding and unused cancellation field
`commercial-helpers.ts:27`; `contractor-capacity.ts:277,393`. Unify rounding authority; drop/recompute the unused field. Positive: quote/floor and penalties agree. Negative: a high offer cannot change the forfeiture.

## TR-06 — Low: stale prior findings resolved in current source
Prior folder claimed fractional-acre crash, no Night +2, unadjusted market, owned-machine wear, unforfeited expiry, year-blind booking and phantom delivery. Current source: `machinery.ts:2156-2166,546-570,2955-2957,3041-3043,500-507`; `coop-system.ts:1171-1198,914-962,743-749`. Mark resolved; reissue only current defects.

No source, test, catalog, config or `lat.md/` file was modified.
