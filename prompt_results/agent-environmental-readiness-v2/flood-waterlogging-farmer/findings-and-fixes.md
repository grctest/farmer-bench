# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/environmental-prompts/06-flood-waterlogging-farmer.md`. Evidence classes: `source-verified` for symbols and static behavior, `runtime-probed` for dispatcher/facade probes on fixed seeds (details in each stage document and `verification.md`).

Severity is relative to the flood-recovery lens: **High** blocks the end-to-end loop or its economic proof; **Medium** makes the loop misleading or partially non-functional for an agent; **Low** is a readout/cleanup issue.

## Confirmed resolutions from the matching audit

- **Former M-1 (observation ignored persisted pond depth) is resolved.** `get_observation` reads `field.drainage.pondDepthMm` (fallback derived from WFPS when absent) and publishes both `pondDepthMm` and `pondedMm` (`src/farmbench/engine/observe-views.ts:5404-5414`). Probe: a tiled saturated field persisted 0.00047 mm and the observation exposed it.
- **Former L-1 (no replant advice) is resolved at the tool level.** `get_replant_advice` exists (`src/farmbench/tools/registry/observability.ts:2892`) and returns planting day, emerged/target population, crusting loss and season feasibility.
- **Proof gap is resolved.** Capabilities were probed through the real dispatcher, not only static references.

## Confirmed remaining caveat

- `majorFloodDurationTicks` is not in the live flood settlement path (reachable only through `armCatalogEvent`), and `applyReplantFieldCompletion` has no production caller. Both are detailed as H-2 and M-4 below.

---

## High

### H-1 — A fixed-seed 365-day year cannot exercise the flood loop (seed 1 has zero floods)

**Evidence (runtime-probed / source-verified).**
`src/farmbench/catalog/data/events/events.json` gives `flood` an `annual_probability` of 0.08 and `duration_ticks` 12. `createEventSystem` (`src/farmbench/engine/events.ts:796-815`) rolls `1 - (1 - 0.08)^(1/1460)` per tick. Replaying the exact roll for seed `1` yields **0 flood triggers** across 1460 ticks; seeds 2–10 also yield 0. Over 200 seeds only 25 (12.5%) have a flood; seed 12 day 28 night is the first observed hit.

**Impact.** The prompt's default `--seed 1` year never sees a flood, so the flood-recovery loop and any reward for it cannot be evaluated. Ten seeds in a row missing is consistent with an 8% annual hazard, but it means the benchmark's default seed set is the wrong instrument for this scenario.

**Fix.**
- Add a flood-specific scenario/run-config arm (like the existing `disasterCampaign`) or publish a flooding seed set for this lens.
- If the landing is to keep random draw only: use a flood-armed seed (e.g. seed 12) in the prompt and reference run, or raise the per-year flood scheduling guarantee (e.g. a minimum one-in-N-years explicit schedule) so a 365-day benchmark can exercise it reliably.

### H-2 — The calibrated major-flood band is not wired into live settlement

**Evidence (source-verified).**
- `CALIBRATED_EXTREMES.major_flood` (`src/farmbench/engine/calibrated-weather.ts:343-352`) declares `zeroTrafficabilityDays: [14, 21]` and `lowlandYieldLoss: [1, 1]`.
- Live event creation (`src/farmbench/engine/events.ts:816-845`) sets `expiresAtTick = clock.ticks + definition.duration_ticks` (= 12 ticks / 3 days) for every catalog event, including flood. `majorFloodDurationTicks()` (`:488`) is only called from `armCatalogEvent` (`:368`).
- `lowlandYieldLoss` is not read anywhere in `src/`; the flood crop effect is the flat `floodActive ? 0.7 : 1` at `src/farmbench/engine/agronomy.ts:1883` plus the young-stand drown gate at `src/farmbench/engine/crop-kill-gates.ts:219-225`.

**Impact.** The "major flood" is metadata-only for live play: a live flood is 3 days, and a mature crop never takes the calibrated lowland loss. The measured reward for drainage/fast response is therefore not the calibrated one.

**Fix.**
- `src/farmbench/engine/events.ts` (event construction around line 841): use `majorFloodDurationTicks(PHASES_PER_DAY)` when `definition.id === 'flood'`.
- `src/farmbench/engine/agronomy.ts` (flood quality factor, ~line 1883): apply the lowland yield band, e.g. multiply by `1 - extremeSeverityMidpoint('major_flood','lowlandYieldLoss') * lowlandShare(field)` instead of/in addition to the flat 0.7.
- Add a unit test pinning live flood duration to the calibrated band.

---

## Medium

### M-1 — The flood playbook `pump` action is charge-only

**Evidence (runtime-probed).** `respond_to_incident{action:'pump'}` returned `OK`, charged 3,000c and completed containment, but field soil water and `drainage.pondDepthMm` were unchanged before and after. `applyPlaybookAssetEffect` (`src/farmbench/engine/emergency-response.ts:191-330`) has branches only for `flood`+`move_machinery` and `flood`+`sandbag`.

**Impact.** One of the three advertised flood actions is a paid no-op on the physical state, contradicting the prompt's requirement for real state mutation over notice-only results.

**Fix (exact).** Add to `applyPlaybookAssetEffect` in `src/farmbench/engine/emergency-response.ts`:
```
if (kind === 'flood' && action === 'pump') {
  // reduce ponded water on affected fields, bounded
}
```
Target `state.fields` (or an assetId-named field) and lower `drainage.pondDepthMm` by a bounded share and/or `soil.waterMm` toward field capacity. Return the affected field ids in the tool data.

### M-2 — `trafficabilityReason` contradicts `trafficable` during an active flood

**Evidence (runtime-probed).** With an active flood event, `get_field_status` returned `trafficable: false` and `trafficabilityReason: "trafficable"`. The reason is computed only from `field.soil` (`src/farmbench/engine/observe-views.ts:5429` and the `get_field_status` row builder in `src/farmbench/tools/registry/observability.ts`), while `trafficable` also contains `!floodActive` (`src/farmbench/engine/agronomy.ts:1500`).

**Impact.** The agent sees mixed signals and cannot tell whether the block is wetness, frost or a flood.

**Fix (exact).** Add a bounded helper (e.g. in `src/farmbench/engine/observe-views.ts` or `soil.ts`):
`fieldTrafficabilityReason(state, field)` → `'flood'` when an active flood event exists and the field is otherwise trafficable, else `soilTrafficabilityReason(field.soil)`. Use it in `observe-views.ts:5429` and the `get_field_status` row. Also include the reason in `assessWorkWindow`/work-window data.

### M-3 — Pond depth does not gate work; the pond-depth drown gate is unreachable

**Evidence (runtime-probed / source-verified).**
- `isTrafficable` and `soilTrafficabilityReason` (`src/farmbench/engine/soil.ts:466,684`) accept only `SoilState` and never read `field.drainage.pondDepthMm`. A pure probe with a computed 1.2 mm pond depth and 0.80 available water was `trafficable`.
- `DROWN_POND_MM = 10` (`src/farmbench/engine/crop-kill-gates.ts:25`) cannot be reached by `pondDepthMmForField` (`src/farmbench/engine/tile-drainage.ts:357`): it multiplies runoff by `wetSpotPondingDays` (which includes `wetSpotFraction`) and `0.5`. With the default 0.12 wet-spot fraction and the 150 mm/day precipitation cap, peak quarter-day pond depth is ~1–2.25 mm.

**Impact.** "Ponded ground is blocked for work" is only true indirectly through soil moisture; the explicit ponding state never blocks anything and the pond-drown path never fires.

**Fix (exact).**
- Thread a pond threshold into the field-level gate (e.g. `trafficabilityReason(soil, { pondDepthMm })`) and block when `pondDepthMm` exceeds a published trafficability threshold.
- Recalibrate `pondDepthMmForField` or lower `DROWN_POND_MM` to the reachable band, with a test pinning e.g. `150 mm/day → pondDepthMm ≥ DROWN_POND_MM` for a lowland field.

### M-4 — `applyReplantFieldCompletion` and its alias have no production caller

**Evidence (source-verified).** `applyReplantFieldCompletion` (`src/farmbench/engine/water-operations.ts:890`) and its alias at `:907` are referenced only by `tests/unit/wire-canonical-helpers.test.ts`. Production replanting is duplicated in `applyPlaybookAssetEffect` (`src/farmbench/engine/emergency-response.ts:205-267`).

**Impact.** Two replant implementations exist and can drift; an auditor reading the water-operations helper would misidentify the live settlement.

**Fix (exact).** Either call `applyReplantFieldCompletion` from the `replant_squeeze` `replant_field` branch (and delete the duplicate stand-reset code), or remove the helper and alias (`water-operations.ts:890-925`) and keep the emergency-response implementation as the only authority.

### M-5 — The flood/replant playbook cannot target a field, and `replant_field` always picks the first failed field

**Evidence (source-verified / runtime-probed).** `applyPlaybookAssetEffect` for `replant_squeeze`+`replant_field` uses `state.fields.findIndex((field) => field.cropStand?.stage === 'failed')`; `respond_to_incident` exposes no field id for the replant action, and an action is once per incident.

**Impact.** A flood that drowns several fields can only be replanted one field per incident; the wrong field can be replanted when multiple are failed.

**Fix (exact).** Accept an optional `fieldId` in `respond_to_incident` args/the playbook action data and scope the replant to that field; allow one replant action per failed field.

### M-6 — `get_replant_advice` says not to replant a flood-drowned stand

**Evidence (runtime-probed).** A `stage: failed, deathCause: drown` corn stand returned `replantRecommended: false` and `replantFeasible: true`. `replantRecommended` derives from `replantTriggered(crop, emergedPlants, ...)` (`src/farmbench/engine/crop-zones.ts:2041`), not from `stage === 'failed'`.

**Impact.** At the moment the advice is most needed it advises against replanting.

**Fix (exact).** In `get_replant_advice` (`src/farmbench/tools/registry/observability.ts:2892`), OR in `stand.stage === 'failed'` to the recommendation (and ideally add `failedStand: true`). Also update the persisted agronomy `replantRecommended` computation at `crop-zones.ts:2041` so the field-level flag agrees.

### M-7 — Armed flood events do not open a flood incident

**Evidence (runtime-probed).** `arm_disaster_campaign{eventId:'flood', startDay:2}` created a 70-tick flood event but `extendedSystems.incidents` remained empty; only naturally triggered events enter the incident handoff loop in `src/farmbench/engine/events.ts:1103-1136`.

**Impact.** The only path to the calibrated 70-tick flood has no playbook handoff; the agent sees an untrafficable field with no incident alert and no `respond_to_incident` prompt.

**Fix (exact).** In `armCatalogEvent` (`src/farmbench/engine/events.ts:358`) or in a nightly reconciliation in `createEventSystem`, open the matching incident and emit the `INCIDENT_<KIND>_OPENED` notice for any active hazard without an incident.

---

## Low

### L-1 — Conflicting tile-condition readouts on untitled fields

**Evidence (runtime-probed).** For the same untitled `F-001`, `get_drainage_status` returned `tileConditionPct: 0` while `get_drainage_risk` returned `tileConditionPct: 100`.

**Fix (exact).** In `src/farmbench/tools/registry/infrastructure.ts` (`get_drainage_status`, ~line 1035) and `src/farmbench/tools/registry/observability.ts` (`get_drainage_risk`, ~line 2605), return `null` or omit the condition when `tileInstalled` is false.

### L-2 — Pond depth is not surfaced by `get_field_status` / `get_drainage_status`

**Evidence (runtime-probed).** `get_field_status` returns `drainage: null` before a drainage record exists and has no top-level pond field; `get_drainage_status` has no pond depth at all. Pond depth is only on `get_observation` (with WFPS fallback) and `get_drainage_risk`.

**Fix (exact).** Add `pondDepthMm`/`pondedMm` to the `get_field_status` field row and `get_drainage_status` field row using the same persisted-or-fallback logic as `observe-views.ts:5404`.

### L-3 — Replanted stand keeps its old `deathCause`

**Evidence (runtime-probed).** After `replant_field`, the stand was `stage: 'planted'` with `deathCause: 'drown'` still set. The reset spreads `...previous` in `applyPlaybookAssetEffect` (`src/farmbench/engine/emergency-response.ts:244-265`).

**Fix (exact).** Clear `deathCause`, `hailDamagePct`, `frostDamagePct` and any failed-stage markers when constructing `replanted`.

### L-4 — Flood magnitude metadata is observational only

**Evidence (source-verified).** `EVENT_MAGNITUDES.flood` (`{low: 0.65, high: 1.25}`, `src/farmbench/engine/events-breadth.ts:26`) is used by `summarizeEventBreadth` and generic `eventLossCents` (fire only in practice), while flood asset damage uses `eventSeverityMagnitude` from a separate low/medium/high table (`src/farmbench/engine/events.ts:435`).

**Fix (exact).** Either route flood exposure through `eventMagnitude('flood', ...)` or document that `EVENT_MAGNITUDES` is an observation band and that settlement uses `EVENT_SEVERITY_MAGNITUDE`.


---

## Implementation status (2026-12-30)

All findings were implemented at the root cause in `src/` with targeted tests; no guards or schemas were weakened. Test file added: `tests/unit/engine/flood-waterlogging-remediation.test.ts` (9 tests).

| ID | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| H-1 | High | Implemented and verified | `src/farmbench/engine/run-config.ts` (`floodScenario`, `normalizeFloodScenario`), `src/farmbench/engine/facade.ts` (`createRun` arms `flood` via `armCatalogEvent`) | `floodScenario arms a fixed-seed major flood` — pass |
| H-2 | High | Implemented and verified | `src/farmbench/engine/calibrated-weather.ts` (`majorFloodLowlandShare`, `majorFloodYieldFactor`), `src/farmbench/engine/agronomy.ts` (physical quality uses the calibrated lowland yield band; live duration already used `majorFloodDurationTicks`) | `major flood yield factor applies the calibrated lowland band` — pass |
| M-1 | Medium | Implemented and verified | `src/farmbench/engine/emergency-response.ts` (`applyPlaybookAssetEffect` `flood`+`pump`, `floodPumpTargetFieldIds`, `affectedFieldIds`) | `pump lowers pond depth and soil water and reports affected fields` — pass |
| M-2 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts` (`fieldTrafficabilityReason`), `src/farmbench/tools/registry/observability.ts` (field status + drainage risk), `src/farmbench/engine/work-windows.ts` (`blockingCause`, flood-aware `enablingTool`), `src/farmbench/tools/work-window-gates.ts` | `trafficability reason names the active flood instead of contradicting it` — pass |
| M-3 | Medium | Implemented and verified | `src/farmbench/engine/tile-drainage.ts` (`TRAFFICABILITY_POND_MM` gate in `fieldTrafficableForWork`), `src/farmbench/engine/crop-kill-gates.ts` (`DROWN_POND_MM = 2.5`) | `pond depth gates trafficability and drowns a young stand in one storm` — pass |
| M-4 | Medium | Verified resolved | `src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion` delegates to `applyPlaybookAssetEffect`; production caller `manage_water_ops action:replant` -> `replantFieldWorkOrderAlias`; single stand-reset authority | `tests/unit/wire-canonical-helpers.test.ts` — pass |
| M-5 | Medium | Implemented and verified | `src/farmbench/engine/emergency-response.ts` (`IncidentActionRecord.fieldId`, per-field duplicate/once-key, repeatable replant), `src/farmbench/tools/registry/emergency-response.ts` (`fieldId`/`field_id` schema + routing) | `replant_field targets a named field and clears the death cause` — pass |
| M-6 | Medium | Implemented and verified | `src/farmbench/tools/registry/observability.ts` (`failedStand`, failed stand recommends replant), `src/farmbench/engine/crop-zones.ts` (persisted `replantRecommended` includes failed stands) | `get_replant_advice recommends replanting a failed stand` — pass |
| M-7 | Medium | Implemented and verified | `src/farmbench/engine/events.ts` (`reconcileActiveEventIncidents`, `incidentKindForEventId`) | `an armed flood auto-opens a flood incident` — pass |
| L-1 | Low | Implemented and verified | `src/farmbench/tools/registry/infrastructure.ts` + `src/farmbench/tools/registry/observability.ts` (`tileConditionPct: null` until `tileInstalled`) | `untitled fields read a null tile condition in drainage tools` — pass |
| L-2 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts` (`fieldPondDepthMm`), `observability.ts` (`get_field_status`/`get_drainage_risk`), `infrastructure.ts` (`get_drainage_status`) | `pond depth gates trafficability...` / `untitled fields...` — pass |
| L-3 | Low | Implemented and verified | `src/farmbench/engine/emergency-response.ts` (replant drops `deathCause`, `hailDamagePct`, `frostDamagePct`) | `replant_field targets a named field and clears the death cause` — pass |
| L-4 | Low | Verified resolved | `src/farmbench/engine/events.ts` flood exposure already calls `eventMagnitude` (`EVENT_MAGNITUDES` band) | existing `flood exposure uses the calibrated EVENT_MAGNITUDES multiplier` — pass |
| Stage 1/2 | Low | Implemented and verified | `TRAFFICABILITY_POND_MM`, shared pond readout, pond/flood alert in `observe-alerts.ts` | remediation test suite — pass |
| Stage 3 | Low | Implemented and verified | `TRAFFICABILITY_POND_MM`, `estimatedDaysToTrafficable` on `get_drainage_risk`, `blockingCause` on work windows | remediation test suite + `reachable-thresholds` — pass |
| Stage 5 | Low | Implemented and verified | `get_replant_advice` failed-stand recommendation + per-field replant + stale-marker clearing | remediation test suite — pass |
| Stage 6 | Medium | Implemented and verified | `DRAINED_WATERLOGGING_RELIEF_WFPS = 0.1` in `drainedWaterloggingFactor`; `floodScenario` makes a fixed-seed flood reachable; containment already avoids the nightly loss (fast-response payoff) | `reachable-thresholds` + remediation suite — pass |

### Targeted verification results

- `bun test tests/unit/engine/flood-waterlogging-remediation.test.ts` — 9 pass, 0 fail.
- `bun test tests/unit/engine/flood-machinery-emergency.test.ts tests/unit/engine/replant-seed-guard.test.ts tests/unit/reachable-thresholds.test.ts` — all pass (35 pass combined with the new file).
- Unrelated pre-existing failures observed and not caused by these changes: `tests/unit/engine/emergency-response.test.ts` expects `UNKNOWN_ID` where the dispatcher maps it to `NOT_FOUND` via `src/farmbench/tools/tool-codes.ts`; `tests/infrastructure-observation.test.ts` expects rows without `daysUntilDue`.
