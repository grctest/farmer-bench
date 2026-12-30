# Findings and fixes

Severity-ranked defects for the beekeeper-coordination/bloom-spray loop, re-derived on 2026-12-28 from current `src/` and verified with fixed-seed (`1`) probes. Each finding names the exact file and symbol to change.

## Summary

| Severity | Count | Theme |
|---|---|---|
| High | 4 | Notice/field wiring, dead observation readout, foraging test, seam mismatch |
| Medium | 7 | Flat yield factor, no notice readout, post-hoc alert, schema gaps, bottle-necked notify, drift split, fallout target |
| Low | 3 | Ghost tool, stale/duplicate logic, model naming |

## High

### F-01 — Observation's strict label preview is never published (dead `labelGateInputs`)

- **Files/symbols**: `src/farmbench/engine/observe.ts#buildObservation` (line 5509), `labelGateInputs` built at line 617, returned by `buildObservationTail` at line 946, destructured at lines 5595–5622.
- **Finding**: `get_observation` has no `labelGateInputs` key (probe). The strict label preview (`strict: true`, `reasons`) is computed and then dropped. Even if published, the preview hard-codes `bloomActive: false` / `coloniesForaging: false` (lines 584–585) and reads only `state.fields[0]` with a default product, so it could not show a `POLLINATOR` block.
- **Impact**: The agent has no pre-booking legality readout for pollinator restrictions; it only learns on booking.
- **Fix**: add `labelGateInputs` to the destructure and the returned observation (or a per-field `applicationLabel` list), derive `bloomActive`/`coloniesForaging` from the field's live stand and live colonies, and iterate fields/products rather than `fields[0]`.

### F-02 — Coordination uses the colony's seam field instead of the sprayed field

- **Files/symbols**: `src/farmbench/engine/bees.ts#createApiarySystem` lines 1288–1292 (`const targetFieldId = seam?.fieldId ?? sprayFieldId; const coordinated = targetFieldId !== undefined && pollinatorNoticeActive(state, targetFieldId, completedClock)`), and the contract block around line 1875.
- **Finding**: With an `apiarySeams` link to `F-002`, notifying the actually sprayed `F-001` did not count — probe showed `health 77 -> 72.9`, standing `50 -> 38`, `BEEKEEPER_FALLOUT` despite an active `F-001` notice. Conversely, a stale notice on `F-002` would falsely "coordinate" a spray on `F-001`.
- **Impact**: Correct coordination can be silently ignored and wrong coordination can falsely suppress damage, breaking the end-to-end result.
- **Fix**: `const noticeFieldId = sprayFieldId ?? seam?.fieldId;` and evaluate `pollinatorNoticeActive(state, noticeFieldId, completedClock)`. Apply the same to contract settlement so notice coverage matches the order that caused the hazard.

### F-03 — `coloniesForaging` ignores colony liveness and hive adjacency

- **Files/symbols**: `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` (line 182) and `#checkZoneSprayBlocks` (lines 493–494); `src/farmbench/engine/crop-operations.ts` line 1098–1103 (`state.apiary.length > 0`); `src/farmbench/engine/application-constraints.ts#pollinatorAllowed` (line 465).
- **Finding**: `coloniesForaging: input.state.apiary.length > 0 && stage === 'flowering'` treats a zero-population colony, or a yard hive 1.2 km away, as foraging beside the sprayed field. It is also inconsistent with `effectiveHives`, which filters `population > 0`, health, and placement.
- **Impact**: False pollinator warnings/blocks and a `bloomWithoutNotice` efficacy cut even when no live/adjacent colony is actually at risk.
- **Fix**: introduce one shared helper (e.g. `foragingColoniesForField(state, fieldId)`) returning live colonies (`population > 0`, `healthPct > 0`) near the field (seam/placement within `BEE_DRIFT_STANDOFF_M`) and use it at both label-check sites and `crop-operations.ts`.

### F-04 — Notice state is not exposed to the agent; live exposure is not published

- **Files/symbols**: `src/farmbench/tools/registry/foundation.ts#apiaryQuality` (line 832); `src/farmbench/engine/observe-views.ts#projectApiaryBlocks` (~line 6668); `src/farmbench/engine/sprayer-hygiene.ts#pollinatorNoticeActive` (line 946).
- **Finding**: After a successful `manage_sprayer action=notify`, neither `get_observation` nor `get_apiary_quality` reports `pollinatorNoticeActive` or its remaining days. `get_apiary_quality.driftExposureFactor` is the static placement proximity (`driftExposureForPlacement`), not the tick's live `driftExposure`.
- **Impact**: The agent cannot verify that coordination is active or plan around it; it must re-book a spray to see the flag.
- **Fix**: add `pollinatorNoticeActive`, `noticeDaysRemaining`, `sprayInFlight` and live `driftExposure` to the `apiary[]` observation block and `get_apiary_quality`; add the same to `get_spray_stop_status` for the target field.

## Medium

### F-05 — Harvest bee-hazard factor is a flat 0.88 boolean and ignores notice

- **Files/symbols**: `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor` (line 2262); `src/farmbench/engine/crop-completion-harvest.ts#harvestBeeHazardFactor` (line 262); `crop-zone-commit.ts` line 657.
- **Finding**: returns 0.88 whenever `sprayedAtBloom && coloniesForaging`, independent of hive count, proximity, product, or `pollinatorNoticeActive`. `harvestBeeHazardFactor` passes only two booleans.
- **Impact**: A coordinated spray still takes a 12% harvest hit, and a farm with one hive is penalised the same as one with ten. This is the residual caveat from the authoring note.
- **Fix**: extend `beeHazardYieldFactor` input with `effectiveHives` and `coordinated`; compute `effectiveHives` + `pollinatorNoticeActive` in `harvestBeeHazardFactor` and scale the factor (e.g. max 0.88 at high density, reduced by notice).

### F-06 — No pre-spray pollinator alert; bloom alert is post-hoc

- **Files/symbols**: `src/farmbench/engine/observe-alerts.ts` lines 1880–1904 (`crop:bloom_drift`), and the field-card `pollination` block (~lines 4840–4905).
- **Finding**: `crop:bloom_drift` is raised only when `order.status === 'complete'`, and `bloomSprayHiveRisk` also requires `sprayedAtBloom`. There is no alert before a bloom spray when live hives are foraging and no notice exists.
- **Impact**: The only push-based signal arrives after the colony damage is committed.
- **Fix**: add a pre-spray alert (e.g. `crop:pollinator_notice_required`) when `stage === 'flowering'`, live hives exist, and `!pollinatorNoticeActive`, with `enablingTool: 'manage_sprayer'`. Keep the post-hoc alert for catastrophic after-the-fact reporting.

### F-07 — `manage_sprayer action=notify` requires an unrelated registered sprayer and never validates `apiaryId`

- **Files/symbols**: `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators` (lines 843–885); `src/farmbench/tools/registry/sprayer-hygiene.ts` lines 141–176.
- **Finding**: `hygieneFor(state) === undefined` returns `NOT_FOUND`; a pure beekeeper notice therefore cannot be filed until a machine is registered. `apiaryId` is stored unvalidated (empty string allowed). The error does carry `enablingTool: 'manage_sprayer register'`.
- **Fix**: let `notifyPollinators` create the hygiene seam (or keep a dedicated notice collection) when absent, and validate `apiaryId` against a live colony or drop the argument in favour of `fieldId` + optional apiary.

### F-08 — `assess_hive_siting` cannot be called with a site or distance

- **Files/symbols**: `src/farmbench/tools/registry/quotes.ts#assessHiveSitingTool` (line 1222); `src/farmbench/tools/input-schema-fallbacks.json`.
- **Finding**: the handler reads `siteKind` and `neighbourDistanceKm`, but the tool has no `inputSchema` and the fallback JSON has no `assess_hive_siting` entry. Probe: `{siteKind:'spray_adjacent'}` → `VALIDATION_ERROR: must NOT have additional properties`.
- **Fix**: add `inputSchema: {type:'object', properties:{siteKind:{type:'string',enum:['yard','near_bloom','spray_adjacent','stock_route','water_point']}, neighbourDistanceKm:{type:'number'}, distanceKm:{type:'number'}}}` or add the fallback keys.

### F-09 — Two separate drift geometries; notice never affects neighbour drift complaints

- **Files/symbols**: `src/farmbench/tools/work-order-label-checks.ts` lines 150–196 (`nearestSensitiveNeighbour` + badge direction), `src/farmbench/engine/bees.ts#beeDriftExposureFactor` (line 208), `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` (line ~345).
- **Finding**: the label gate and `applySprayDriftComplaints` use neighbour bearing/distance, while hive damage uses a synthetic standoff from `fieldLocationFromId(fieldId)` and placement. `applySprayDriftComplaints` does not consult `pollinatorNoticeActive`.
- **Fix**: one `sprayDriftGeometryForField` authority using persisted hive/seam positions; add a notice-aware reduction to `applySprayDriftComplaints` if notices are meant to count for neighbour complaints.

### F-10 — `beekeeperFallout` targets the first beekeeper neighbour and ignores the returned `standingHit` value

- **Files/symbols**: `src/farmbench/engine/bees.ts` lines 2119–2133 (`state.neighbours?.find(n => n.kind === 'beekeeper')`, `Math.round(beekeeperHit / 12)`); `src/farmbench/engine/apiary-quality.ts#beekeeperFallout` (line 1128).
- **Finding**: only the first beekeeper neighbour takes the hit; if none exists the hit is dropped. The complaint routine re-derives the point value as `beekeeperHit / 12` rather than using `fallout.standingHit`. `nearestSensitiveNeighbour` does not look at hives.
- **Fix**: use `nearestSensitiveNeighbour(state)` when it is a beekeeper (else all beekeepers), and pass `detail: {kind: 'drift', magnitude: ...}` derived from `fallout.standingHit` into `recordNeighbourComplaint`.

### F-11 — Notice is field-wide for 30 days and not bound to an order

- **Files/symbols**: `src/farmbench/engine/sprayer-hygiene.ts#POLLINATOR_NOTICE_VALID_DAYS` (line 46), `#pollinatorNoticeActive` (line 946); consumers in `bees.ts` and `crop-operations.ts`.
- **Finding**: one notice covers any spray on that field for 30 days, including multiple products/orders and unrelated days.
- **Fix**: bind the notice to a spray order id (or adjacent order window) and check that binding in `pollinatorNoticeActive`; keep the field/date window as a fallback.

## Low

### F-12 — Ghost `get_bee_spray_status` entry in the fallback schema

- **File**: `src/farmbench/tools/input-schema-fallbacks.json` (`tools.get_bee_spray_status`).
- **Finding**: the fallback advertises an `action`/`fieldId` surface, but no registered tool exists; dispatcher returns `UNKNOWN_TOOL` (probe). Remove the key or implement the read-only tool (e.g. returning the field's pollinator restriction and notice status).

### F-13 — Duplicated bloom/foraging predicates across three call sites

- **Files**: `work-order-label-checks.ts` (lines 181–182, 493–494), `crop-operations.ts` (1098–1103), `bees.ts` (1307–1342).
- **Finding**: `stage === 'flowering'` + `apiary.length > 0` is re-derived in each file; one site already diverges (crop-operations uses `length`). Consolidate into one state-derived helper.
- **Fix**: export a single `bloomForagingHazardForField` from `bees.ts`/`application-constraints.ts` and consume it everywhere.

### F-14 — Model naming: `driftExposureFactor` reads as live exposure but is static geometry

- **Files**: `src/farmbench/tools/registry/foundation.ts#apiaryQuality` (`driftExposureFactor`), `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`.
- **Finding**: the readout returns proximity × placement, independent of any active spray or wind, and is easily confused with the live `driftExposure` computed in `createApiarySystem`.
- **Fix**: rename the static readout (`placementDriftExposureFactor`) and publish the live tick exposure separately.

## Notes on intended behaviour (not defects)

- Standard label policy prices `POLLINATOR`, `DRIFT_OFF_TARGET` and other cuts as violations while still booking; strict mode hard-blocks. This matches `lat.md/compliance-trade.md` and the `spray_field` description. Agents must pass `strict`/`labelPolicy: 'strict'` to refuse the booking.
- `beekeeperFallout` returns 12 standing points and a 0.25 fee dock; these are deliberately coupled to `recordNeighbourComplaint` and the contract settlement. The tests (`tests/unit/animal-fixes-high.test.ts`, `tests/unit/engine/apiary-hive-management.test.ts`) assert the same shape.

## Implementation status (2026-12-30)

All 14 findings are implemented and verified against the current tree. No finding is blocked.

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/observe.ts` (`v6ObservationViews`: live `bloomActive`/`coloniesForaging`, `fieldLabelGates` per field/product, full-scan `applicationViolationReasons`); `src/farmbench/engine/application-constraints.ts` (`labeledProtectionProductsForCrop` includes general labels for any crop) | `tests/unit/engine/beekeeper-coordination-readiness.test.ts` "observation publishes per-field label previews with POLLINATOR reasons"; `probes/probe-impl-check.seed1.ts` (`labelGateInV6` + `fieldLabelGates`) |
| F-02 | High | Implemented and verified | `src/farmbench/engine/bees.ts` (`createApiarySystem`: `hazardFieldId = sprayFieldId ?? seam?.fieldId`, notice lookup with order id; contract settlement coordinated check after `sprayEvidence`) | `beekeeper-coordination-readiness.test.ts` "a notice on the sprayed field counts even when the colony is seamed elsewhere"; `bees-w7-environmental.test.ts` |
| F-03 | High | Implemented and verified | `src/farmbench/engine/bees.ts` (`foragingColoniesNearField`, `coloniesForagingField`); `src/farmbench/tools/work-order-label-checks.ts` (both label sites); `src/farmbench/engine/crop-operations.ts` (`bloomWithoutNotice`) | `beekeeper-coordination-readiness.test.ts` "a dead colony or a yard hive is not a bloom-spray foraging hazard"; `workers-spray-hand.test.ts` SH-06 (stale `apiary:[{}]` stub updated to a live seamed colony) |
| F-04 | High | Implemented and verified | `src/farmbench/engine/observe-views.ts` (`projectApiaryBlocks`); `src/farmbench/engine/observe.ts` (`ApiaryObservation`); `src/farmbench/tools/registry/foundation.ts` (`apiaryQuality`); `src/farmbench/tools/registry/observability.ts` (`get_spray_stop_status` pollinator block); `src/farmbench/engine/sprayer-hygiene.ts` (`pollinatorNoticeDaysRemaining`) | `beekeeper-coordination-readiness.test.ts` "get_spray_stop_status and get_bee_spray_status publish pollinator state"; `probe-impl-check.seed1.ts` (`apiaryQuality`, `sprayStopPollinator`) |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/crop-quality.ts` (`beeHazardYieldFactor` scales by `effectiveHives`, halves on `coordinated`); `src/farmbench/engine/crop-completion-harvest.ts` (`harvestBeeHazardFactor` adds `fieldId`, reads `effectiveHives` + notice coverage at spray ordinals); `src/farmbench/engine/crop-zone-commit.ts` (passes `fieldId`) | `beekeeper-coordination-readiness.test.ts` "scales with live hives and halves when a notice covered the spray" / "harvest reads the notice covering the bloom spray day" |
| F-06 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` (`crop:pollinator_notice_required` pre-spray alert) | `beekeeper-coordination-readiness.test.ts` "a pre-spray alert fires on flowering hives with no notice"; post-hoc `crop:bloom_drift` retained |
| F-07 | Medium | Implemented and verified | `src/farmbench/engine/sprayer-hygiene.ts` (`notifyPollinators` creates hygiene seam, validates `apiaryId` -> `UNKNOWN_ID`, optional `sprayOrderId`); `src/farmbench/tools/registry/sprayer-hygiene.ts` (enabling tool for `UNKNOWN_ID`) | `beekeeper-coordination-readiness.test.ts` "notify works before any sprayer registration and validates apiaryId"; `probe-impl-check.seed1.ts` (`notifyBeforeRegister: OK`, `notifyBadApiaryRaw: UNKNOWN_ID`) |
| F-08 | Medium | Implemented and verified (already present in tree) | `src/farmbench/tools/registry/quotes.ts#assessHiveSitingTool` already has the `inputSchema` for `siteKind`/`site_kind`/`neighbourDistanceKm`/`distanceKm` | `probe-impl-check.seed1.ts` `assessHiveSiting: OK` with `{siteKind:'spray_adjacent'}` |
| F-09 | Medium | Implemented and verified | `src/farmbench/engine/crop-interventions.ts` (`sprayDriftGeometryForField` authority, notice-aware complaint probability); `src/farmbench/tools/work-order-label-checks.ts` (uses shared geometry `windTowardSensitive`) | `crop-operations.test.ts`, `workers-neighbour-farmer.test.ts`, `w2-spray.test.ts` (no new failures); lint/types |
| F-10 | Medium | Implemented and verified | `src/farmbench/engine/bees.ts` (fallout targets nearest beekeeper sensitive neighbour else all beekeepers; `beekeeperFalloutHits` passes `standingHit` magnitude) | `bees-w7-environmental.test.ts` and `apiary-hive-management.test.ts` beekeeper fallout tests pass |
| F-11 | Medium | Implemented and verified | `src/farmbench/engine/sprayer-hygiene.ts` (`PollinatorNoticeRecord.sprayOrderId`, `bindPollinatorNoticeToOrder`, order-aware `pollinatorNoticeActive`, `pollinatorNoticeCoveredOrdinals`); `src/farmbench/tools/registry-work-orders.ts` (binds on booking); consumers pass order id | `beekeeper-coordination-readiness.test.ts` "a bound notice covers only the order it was bound to" |
| F-12 | Low | Implemented and verified | `src/farmbench/tools/livestock/bees.ts` (`get_bee_spray_status` tool) | `probe-impl-check.seed1.ts` `getBeeSprayStatus: OK`; `beekeeper-coordination-readiness.test.ts` |
| F-13 | Low | Implemented and verified | Consolidated into `coloniesForagingField` (see F-03) | Same tests as F-03 |
| F-14 | Low | Implemented and verified | `src/farmbench/tools/registry/foundation.ts` (`placementDriftExposureFactor` static, `driftExposureFactor` live persisted) | `probe-impl-check.seed1.ts` `apiaryQuality` keys |

### Intentional behaviour changes

- `labeledProtectionProductsForCrop` now returns general (non-crop-scoped) labels for any crop; previously only labels that explicitly named `crops` were returned (only potato's blight fungicide), so per-field/product gate previews were empty for every other crop.
- `get_apiary_quality.driftExposureFactor` now reports the persisted live tick exposure; the static placement proximity is published as `placementDriftExposureFactor`.
- A pollinator notice can be filed before any sprayer is registered (`notifyPollinators` creates the hygiene seam on demand).
- One notice binds to one spray order once booked; unbound legacy notices keep the 30-day field window fallback.
- A notice on the sprayed field halves bloom-spray harvest loss (`beeHazardYieldFactor`) and neighbour drift-complaint odds; it does not erase them.
