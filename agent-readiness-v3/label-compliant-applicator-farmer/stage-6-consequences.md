# Stage 6 - Consequences: REI, drift, standing, resistance, fines

## Intended behavior

`lat.md/crop-operations#Interventions` says spray efficacy, drift, and REI entry shape outcomes; `lat.md/community-welfare#Community standing` says drift complaints dock neighbour standing; `lat.md/precision-agronomy#Pest pressure` says same-mode resistance compounds across seasons; `lat.md/compliance-trade#Compliance filings` says missed filings/label violations are priced.

## What works now

- **Spray efficacy settlement is live.** `sprayCoverageEfficacy` (`src/farmbench/engine/crop-interventions.ts:187-200`) is called at completion with setup, drift deposition, scouting, and sub-label factors (`src/farmbench/engine/crop-operations.ts:550-604`), and the result feeds seedbank escape and carryover logic (`:669-711`).
- **REI is real.** Completion writes `field.rei = {untilTick: applicationTick + ceil(12/6), untilDay, untilYearIndex}` (`src/farmbench/engine/crop-operations.ts:620-650`) via `reiUntilTickFromHours` (`src/farmbench/engine/application-constraints.ts:1015-1029`). Activation blocks a second field entry with `SAFETY_BLOCK` while inside the window and, with a logged supervisor override, posts `REI_OVERRIDE_ILLNESS` plus a `spray_label` violation (`src/farmbench/tools/registry-work-order-activation.ts:383-412`).
- **Drift complaints are real.** `applySprayDriftComplaints` (`src/farmbench/engine/crop-interventions.ts:215-292`) uses seeded deposition geometry, a same-day spray-guard cover factor, and `recordNeighbourComplaint` (-12 standing, +1 complaint, `src/farmbench/engine/community.ts:196-209`). Seed-1 probe after the ungated over-rate spray: apiary neighbour went from standing 50/0 complaints to 38/1; `get_community` reported average standing 48.
- **Fines are real.** `inspectionLotteryNight` draws a 10% seeded inspection nightly and charges `INSPECTION_FINE_CENTS` (`src/farmbench/engine/finance/compliance-night.ts:18-105`; `src/farmbench/engine/compliance.ts:716-738`). The seed-1 year fined all three violations of the over-rate probe: spray_rainfast 4000c, spray_label 5000c, spray_plant_back 8000c.
- Over-rate physics is live: `sprayDamage: 0.18` after the 2x-rate pass, with `sprayRateByProduct: 5`, `sprayApplications: 2` (extra selection counted), herbicidal carryover, and weed-seedbank adjustment.

## What is broken or missing now

- `reiEntryOutcome` (`src/farmbench/engine/crop-interventions.ts:311-343`) is a published, testable REI consequence helper with **no caller**; the activation path reimplements its logic inline. `REI_OVERRIDE_MODES` (`src/farmbench/engine/state/foundation-seams.ts:99`) is likewise unused. Two sources of truth for one gate.
- The resistance consequence the persona trains for is not the one the game applies. `resistanceFactorAfterSpray` (`src/farmbench/engine/application-constraints.ts:1307-1328`) and `RESISTANCE_SAME_MODE_TRIP` (`:1296`) are called only from `projectResistanceTrajectory` (`src/farmbench/engine/pests.ts:552-586`, itself uncalled) and the `realism_v1` per-cell health path (`src/farmbench/engine/spatial-nutrients-spray-health.ts:730`). `standard` uses `sprayApplications * 0.05` for both the 0.9 booking gate and agronomy resistance, with no mode-of-action argument on `spray_field` and no way to rotate modes deliberately.
- `driftComplaintRisk` (`src/farmbench/engine/community.ts:215-231`) has no live caller; complaints route through `recordNeighbourComplaint` directly, so the published risk score is misleading as an agent-facing estimate.
- `applySprayTicketDriftTerm` and `priceSprayStopBreach` (`src/farmbench/engine/spray-ticket-terms.ts:167,266`) are published drift/stop consequence helpers with no live callers. Ticket wording cannot currently change a drift outcome, even though the label gate's drift decision is the persona's core concern.
- `communityStandingMultiplier` is live only in a market quote path (`src/farmbench/tools/registry/community.ts:33`); standing damage from a drift complaint has no direct price on the next spray, so the "illegal spray hurts standing" loop is one-way.

## Exact fixes

1. Replace the inline activation logic with `reiEntryOutcome({entered, enteredDuringRei, overrideMode, acknowledgedBy})` and use the `REI_OVERRIDE_MODES` union for `overrideMode`, so there is one REI engine and one consequence helper.
2. Add `modeOfAction` to `spray_field` effect data (derive from a `PRODUCT_MODE`-like map published by the label tool), accumulate a per-field same-mode streak, and call `resistanceFactorAfterSpray` at completion in `applySprayWorkOrderCore`; let `sprayThresholdBlock` read that factor instead of `sprayApplications * 0.05`.
3. Either call `driftComplaintRisk` in `applySprayDriftComplaints` to bias the seeded roll, or delete it from the public/community docs; document which one is authoritative.
4. Wire `applySprayTicketDriftTerm`/`priceSprayStopBreach` into spray completion when a stop rule is present, or mark them explicitly as advisory-only and remove them from the label-consequence docs.
5. Apply `communityStandingMultiplier` to a spray-service or input price after a drift complaint so standing loss has a direct economic echo visible to the persona.
