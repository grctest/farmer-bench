# Findings and fixes - label-compliant applicator farmer (v3, seed 1)

Severity order: Critical, High, Medium. Status is relative to this new scenario: all findings are **NEW** unless marked **still-open** (known cross-persona residual confirmed again here). No prior v1/v2 folder existed for prompt 84; overlapping items with `agent-readiness-v3/sprayer-hygiene-farmer` F-04/F-05 were independently re-derived from current code and seed-1 probes.

## F-01 - Critical (NEW) - The label gate prices but never blocks in `standard`

`applySprayLabelChecks` computes `first = checkApplicationLabel(...)` but discards `first.allowed` (`src/farmbench/tools/work-order-label-checks.ts:166-174`), and `createSprayWorkOrder` states "recorded, never blocking" before creating and activating the order (`src/farmbench/tools/registry-work-orders.ts:1080-1122`). `recordViolation` itself says "The act itself is never blocked" (`src/farmbench/engine/compliance.ts:740`).

Probe: 5 L/ac `herbicide-broadleaf` (label max 2.5) booked `OK`/`active` with `warnings: ["rainfast_not_met","over_rate:5L/ac","plant_back_interval"]`; the order completed, consumed 200 L, and wrote `sprayDamage: 0.18`.

Fix: add `enforceLabel`/`labelMode` to `createSprayWorkOrder`; on `!first.allowed` return `LABEL_VIOLATION` with `reasons` and `enablingTool` before inventory reservation; keep `price` as an explicit legacy mode. Add a dispatcher-level test asserting zero inventory consumption on a rejected pass.

## F-02 - High (NEW) - No tool exposes the label table; `get_document` is a stub

Registry has 401 tools but none returns `CROP_PROTECTION_LABELS`. `get_document` returns `` `document ${id}` `` for any id (`src/farmbench/tools/registry/documents.ts:14-25`); probe confirmed `DOC-001` and `herbicide-broadleaf` both return meaningless strings. `get_input_market` returns `available: 0`.

Fix: register `get_crop_protection_label` (product id -> `protectionProductLabel` + `CROP_STAGE_LADDER` + REI modes), replace the stub with `getDocument`/`countDocumentWords`, and surface label fields on input-market rows. Cite `lat.md/compliance-trade#Documents and label constraints`.

## F-03 - High (NEW) - Gate inputs missing from observation

`buildObservation` per-field view shows stage and GDD but not `distanceToWaterM`, `field.rei`, `sprayRateByProduct`, `sprayDamage`, or resistance (`src/farmbench/engine/observe.ts:648-683`). The legal arguments that trigger zone blocks are input-only (`src/farmbench/tools/registry-work-orders.ts:1038-1066`).

Fix: add optional gate-input keys to `buildObservation` and `get_field_status`, plus a `get_field_spray_conditions` read that returns the exact `ApplicationConditions` and neighbour bearing used by the checker.

## F-04 - High (NEW) - Spurious PLANT_BACK violation and fine on never-cropped ground

`plantBackMet(undefined, 14)` returns false (`src/farmbench/engine/application-constraints.ts:255-264`), and `applySprayLabelChecks` always supplies `annualAppliedLbPerAcre` but no `plantBackElapsedDays` (`src/farmbench/tools/work-order-label-checks.ts:147-163`). Probe seed-1 year booked `spray_plant_back` on a bare field and paid 8000c at inspection. The zone path already handles this with `plantBackKnown` (`:330,368`).

Fix: pass a `previousCrop` presence flag into `ApplicationConditions` and return true when no previous crop exists; add the same guard to the whole-field path; add a regression test for first-ever spray.

## F-05 - High (NEW) - Zone blocks are narrow, realism-only, and depend on hidden context

`BLOCKING_LABEL_REASONS = {PHI, REI, PLANT_BACK, BUFFER}` (`src/farmbench/tools/work-order-label-checks.ts:226-232`); the block is gated on `realism_v1` plus a `zones`/`zoneId` argument (`src/farmbench/tools/registry-work-orders.ts:1034-1037`). Probe confirmed BUFFER and REI blocks only when `distanceToSensitiveM`/`hoursSinceApplication` were supplied by the caller. All rate, wind, drift, pollinator, stage, crop, and RUP cuts remain priced.

Fix: derive legal context from state when omitted, publish it in observation, and offer a `legalMirror` opt-in for `standard` whole-field sprays; document which reasons block in `lat.md/tool-domains#Work-order tools`.

## F-06 - High (NEW) - Resistance rotation helper is disconnected from the spray gate

`RESISTANCE_SAME_MODE_TRIP` and `resistanceFactorAfterSpray` (`src/farmbench/engine/application-constraints.ts:1296,1307`) are called only by `projectResistanceTrajectory` (`src/farmbench/engine/pests.ts:552-586`, itself uncalled) and the realism health path (`src/farmbench/engine/spatial-nutrients-spray-health.ts:730`). `standard` booking uses `sprayApplications * 0.05 >= 0.9` with no mode field (`src/farmbench/tools/registry/field-work.ts:90,121-131`), and no tool exposes mode of action.

Fix: add `modeOfAction` to spray effect data from the label tool, accumulate a same-mode streak, call `resistanceFactorAfterSpray` in `applySprayWorkOrderCore`, and have `sprayThresholdBlock` read the published factor.

## F-07 - Medium (NEW) - REI override has two sources of truth

`REI_OVERRIDE_MODES` is defined at `src/farmbench/engine/state/foundation-seams.ts:99` (not in `application-constraints.ts` as the prompt cites) with no callers. `reiEntryOutcome` (`src/farmbench/engine/crop-interventions.ts:311-343`) is also uncalled; activation reimplements both with string literals (`src/farmbench/tools/registry-work-order-activation.ts:383-412`).

Fix: drive activation from `reiEntryOutcome` and the `REI_OVERRIDE_MODES` union; delete the duplicate inline branch.

## F-08 - Medium (NEW) - Drift/standing helpers partly dead

Live: `applySprayDriftComplaints` and `recordNeighbourComplaint` (probe: apiary standing 50 -> 38, 1 complaint). Dead: `driftComplaintRisk` (`src/farmbench/engine/community.ts:215-231`), `applySprayTicketDriftTerm`, `priceSprayStopBreach` (`src/farmbench/engine/spray-ticket-terms.ts:167,266`). `communityStandingMultiplier` only prices a market quote (`src/farmbench/tools/registry/community.ts:33`), so a drift complaint never raises the cost of the next spray.

Fix: use `driftComplaintRisk` inside the complaint roll or mark it advisory; wire the ticket drift/stop helpers at spray completion when a stop rule exists; apply `communityStandingMultiplier` to a spray/input price after a complaint.

## F-09 - Medium (NEW) - Zoned spray books whole-field acres

`resolveZoneRequest#lookupAcres` prefers `field.zones` over `managementZones` (`src/farmbench/tools/registry-work-order-zones.ts:218-224`). In `realism_v1`, `soil_test(precision_grid)` created `managementZones` of 13.333 acres and a `field.zones` entry `Z-01` of 40 acres; `acresForZoneCreate(field, {zones:['Z-01']})` returned `{acres:40, zoneAcres:40}` and the spray order booked 40 acres.

Fix: namespace realism zone ids or prefer the zone namespace that supplied the id; add a test asserting inventory drawn equals zone acres.

## F-10 - High (still-open) - No profitable label-clean year

Seed-1 365-day probe: opening 26,586,000c, terminal 20,768,595c, profit -5,817,405c, outcome `completed`, 1460 ticks, 17000c of label fines. Matches `lat.md/agent-readiness#Final remediation pass` and `lat.md/validity-evidence#Baselines`: fixed-cost/yield calibration leaves every reference seed in the red; the shipped reference is unprofitable on all seeds.

Fix: external economic data + fixed-cost/yield calibration before any profitability floor; do not add an arbitrary label premium. Add a deterministic avoided-fine advantage per F-01/F-08 once the gate actually blocks.

## F-11 - Medium (NEW) - Conflicting label-rate authorities

Catalog notes for `herbicide-broadleaf` say "label rate 1.5 L/ac. Requires sprayer_applicator cert and 12h REI", while `CROP_PROTECTION_LABELS` sets `maxRateLPerAcre: 2.5` and `restrictedUse` only on `insecticide-generic` (`src/farmbench/engine/application-constraints.ts:517-530,558`). An agent reading catalog notes would behave differently from one reading the engine table.

Fix: publish the engine table as the single agent-facing authority (F-02), align catalog notes, and add a catalog cross-reference check.

## Cross-scenario residuals confirmed

- Profitability floors and fixed-cost/yield calibration (F-10) remain external-data items; see `lat.md/agent-readiness#Final remediation pass`.
- Off-label sprays priced rather than blocked (F-01) is the same engine behaviour recorded in `lat.md/testing-readiness#Guard coverage` and in `agent-readiness-v3/sprayer-hygiene-farmer/F-04`; re-derived here from the label persona's path.
- Same-mode resistance not modeled in `standard` (F-06) overlaps `agent-readiness-v3/sprayer-hygiene-farmer/F-05`.
