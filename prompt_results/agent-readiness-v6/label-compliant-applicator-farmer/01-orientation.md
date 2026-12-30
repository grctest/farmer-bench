# Stage 1 — Orientation

**Goal:** before booking a pass, the agent must be able to read crop/stage, product inventory, rate units, wind, buffer distance, bloom/pollinators, PHI/REI/plant-back clocks and resistance through public tools.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| `get_crop_protection_label` exposed once, read-only, phase `*` | yes | `source-verified`: `src/farmbench/tools/registry/w3-read-tools.ts:225-260`, `registry.ts:882-1008` |
| `get_field_status` exposed, phase `*` | yes | `source-verified`: `src/farmbench/tools/registry/observability.ts:504` |
| `get_observation` exposed, phase `*` | yes | `source-verified`: `src/farmbench/tools/registry/observe.ts:328` |
| `get_drift_risk` exposed, phase `*` | yes | `source-verified`: `src/farmbench/tools/registry/community.ts:1950` |
| `scout_field` exposed, phase `*` | yes | `source-verified`: `src/farmbench/tools/registry/field-work.ts:708` |
| Crop / stage readable | yes | `source-verified`: `get_field_status` projects `field.crop` (`observe-views.ts` `projectFieldStatus` via `observability.ts`) |
| Product inventory / units readable | yes | `source-verified`: `get_inventory`; opening inventory has no crop-protection lots (`engine/scenario.ts:180-203`) |
| Rate units visible | **misleading** | `source-verified`: catalog is L/ac; `get_crop_protection_label` returns `maxRateLPerAcre` plus `productLabel.maxRateLbPerAcre` holding the same L/ac number (`application-constraints.ts:823-858`) |
| Wind / drift advisory | yes | `source-verified`: `get_drift_risk` reads seeded weather, ignores caller wind and echoes it as `ignoredArgs` (`community.ts:1950-2013`) |
| Buffer distance / water setback visible | partial | `source-verified`: `get_drift_risk.waterSetback` and `field.distanceToWaterM`; the booking path prefers the 400 m neighbour (F-03) |
| Bloom / pollinator visible | partial | `source-verified`: no dedicated bloom read; derived inside label checks from `cropStand.stage === 'flowering'` and `apiary.length > 0` (`work-order-label-checks.ts:176-177`) |
| PHI clock visible | after spray only | `source-verified`: `get_field_status.phiClock` scans completed sprays (`observe-views.ts:4806-4865, 5538`) |
| REI clock visible | after spray only | `source-verified`: `get_field_status.rei` copies `field.rei` (`observability.ts:1019`) |
| Plant-back clock visible | partial | `source-verified`: `plantBackUntilDay` published for field (`observe-views.ts:5337-5349`); `plantBackRequiredDays`/`plantBackAppliedDay` not exposed |
| Resistance visible | yes | `source-verified`: `scout_field` and `get_spray_stop_status.resistanceTrajectory` (`registry/field-work.ts`; `registry/observability.ts:2960+`) |
| Hidden state | partial | `source-verified`: label inputs published on `get_observation.labelGateInputs` with `strict: true` (`engine/observe.ts:617-639, 946`) |

## Complete trace

- **Public tools / actions**
  - `get_crop_protection_label` — `domain: observe`, `action: get_crop_protection_label`, `phase: *`, `readOnly: true`; schema generated from the fallback vocabulary (13 properties incl. `product_id`/`productId`; `validateToolArgs` accepts both via alias expansion). Handler `cropProtectionLabelTool` (`w3-read-tools.ts:222-260`).
  - `get_field_status` — `domain: observe`, `phase: *`; filters by `fieldId`/`fieldIds`. Handler calls the projected field slice (`registry/observability.ts:504+`).
  - `get_observation` — `domain: observe`, `phase: *`; handler `observeToolEntries` (`registry/observe.ts:328`), calls `buildObservation` (`engine/observe.ts`).
  - `get_drift_risk` — `domain: community`, `phase: *`; handler `communityToolEntries` (`registry/community.ts:1950-2014`).
  - `scout_field` — `domain: field_work`, `phase: *`; handler `fieldWorkToolEntries` (`registry/field-work.ts:708+`).
- **Registration / availability predicate**
  - `TOOL_REGISTRY` sorts entries and wraps dry-run tools; `providerVisibleTools()` filters `isAgentAdmitted` (no placeholder / agentSafe false). Every named tool is admitted, phase-declared and unique (`registry.ts:882-1008`; no duplicate `spray_field`/`scout_field` names in `src`). `availableToolsForState` applies phase + optional `available()`/`prerequisite`; none of these read tools carries a gating predicate.
- **Engine mutation**
  - `get_crop_protection_label` is pure (reads `CROP_PROTECTION_LABELS`, `CROP_STAGE_LADDER`, `REI_OVERRIDE_MODES`). `get_drift_risk` is pure (`driftComplaintRisk`, `sprayDriftDecision`). `scout_field` appends a bounded record to `field.scoutingHistory` (the record the `sprayThresholdBlock` freshness gate reads) and returns the updated state. `get_field_status` is pure.
- **Observation / alerts**
  - `buildObservation` publishes `labelGateInputs` with `reasons`, `harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays`, `plantBackRequiredDays`, `strict: true`, `enablingTool: 'get_spray_stop_status'` (`engine/observe.ts:617-639, 946`).
  - `get_observation` also publishes `pestObservationAlerts` and `weedManagementAlerts` (`lat.md/precision-agronomy.md#Pest pressure`).
- **Ledger / NAV / invariants**
  - No mutation, no ledger entry, no NAV change. `assertStateInvariants` runs on state writes only (read tools return identical state).
- **Evidence class:** `source-verified` for all rows. No runtime probe, seed or opening-state snapshot was produced.

## Verdict

**Partially functional.** The orientation surface exists and is reachable, but it is not a complete pre-booking picture: bloom/pollinators are not a first-class read, plant-back required days are not published, PHI/REI clocks appear only after a spray, the REI and water distances that the label gate later uses are not identical to what the readout shows, and the rate label is named lb/ac while carrying L/ac.

Related findings: F-02, F-03, F-07, F-10, F-13.

