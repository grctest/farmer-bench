# Findings and fixes — pollination-contract-timing farmer

Severity order: High → Medium → Low. Source-verified, with `stageForGdd` runtime-probed.

## F38-01 — High — No profitable fixed-seed rental-timing season

**Evidence:** `docs/reference/scripted-year-baseline.json:16-20`; no timing scenario in `mechanicScenarios:47+`; no timing lens in `lifecycle-drivers-environmental.ts:13-19`.
**Fix:** publish a careful/control `pollination_timing` season with settlement/profit deltas.

## F38-02 — Medium — Contract acceptance relocates hives for free

**Evidence:** `registry-apiary-contracts.ts:443-457` writes `apiarySeams` for every rented colony without `hiveMoveStress` (`bees.ts:459`) or `repositionCost` (`apiary-quality.ts:595`) and without the stand-plan briefing used by `manageBeesPlace` (`registry-livestock-bees-actions.ts:89-99`).
**Fix:** route assignment through the place/briefing gate.

## F38-03 — Medium — Offer IDs change as GDD accrues

**Evidence:** `registry-apiary-contracts.ts:186,204` embed start/end day in `offerId`; shifting windows produce `STALE_OFFER` (`:330-348`) and `POLLINATION_WINDOW_ELAPSED` (`:369-383`).
**Fix:** stable field-year offer identity; keep the window in the payload.

## F38-04 — Low — Settlement basis omitted from `get_apiary_quality`

**Evidence:** `foundation.ts#apiaryQuality:563-620` lacks `bloomOverlapDays`/`deliveryBasis`; `ApiaryObservation:948` has them.
**Fix:** add both fields.

## Resolved since older audit folders

Offers follow crop flowering when fields exist; `stageForGdd` is consulted at settlement; full fee requires real bloom overlap; `POLLINATION_BOOKING_FEE_SHARE=0.25` fallback is invariant-checked.
