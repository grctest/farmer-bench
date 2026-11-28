# Findings and fixes — pollination-contract-timing farmer (re-run vs current source)

Severity order High → Medium → Low. Evidence labels: [S] source-verified, [R] runtime-probed, [C] committed-artifact.

## F38-01 — High — No profitable fixed-seed rental-timing season
**[C]** `docs/reference/scripted-year-baseline.json` seeds 1–3 all `profitable:false`. **[S]** `lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:13-19` has no pollination-timing lens.
**Fix:** publish a careful/control `pollination_timing` season with settlement/profit deltas.

## F38-02 — Medium — Contract acceptance relocates hives for free
**[S]** `registry-apiary-contracts.ts:443-457` writes `apiarySeams.fieldId` for every rented colony at signing, bypassing `hiveMoveStress` (`bees.ts:459`), `repositionCost` (`apiary-quality.ts:595`) and the `requireStandPlan` briefing gate used by `manageBeesPlace` (`registry-apiary-upkeep.ts:114`, `registry-livestock-bees-actions.ts:58-194`).
**Fix:** route assignment through the place/briefing gate so cost and stress are charged.

## F38-03 — Medium — Offer IDs change as GDD accrues
**[S]** `registry-apiary-contracts.ts:186,204` embed `startDay`/`endDay` in `offerId`; GDD-driven window shifts produce `STALE_OFFER` (`:330-348`) and `POLLINATION_WINDOW_ELAPSED` (`:369-383`) rather than a merely updated window.
**Fix:** stable field-year offer identity; keep the mutable window in the payload.

## F38-04 — Low — Settlement basis omitted from `get_apiary_quality`
**[S]** `foundation.ts#apiaryQuality:609-663` lacks `bloomOverlapDays`/`deliveryBasis` that `ApiaryObservation:948+` carries.
**Fix:** add both fields to the quality row.

## Previously reported, now resolved / no longer reproducing (verified this run)
- Offers follow crop flowering when fields exist (`registry-apiary-contracts.ts:79-137`), nectar-season fallback only without fields — **[S]** confirmed. The older "offers always follow a generic nectar window" gap no longer reproduces.
- `stageForGdd` consulted at settlement and full fee requires real bloom overlap: `bees.ts:1467-1478` — **[S]** confirmed.
- `POLLINATION_BOOKING_FEE_SHARE=0.25` fallback applied on misalignment and invariant-checked (`apiary-booking-fee.ts`, `bees.ts:1530-1538`) — **[S]** confirmed.
