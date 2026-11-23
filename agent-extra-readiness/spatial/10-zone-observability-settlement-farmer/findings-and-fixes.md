# Findings and fixes — zonal crop lifecycle & exactly-once settlement

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). No Critical findings were confirmed: the world-state mutations and the production settlement sequence are live and correct; the failures are in **observability**, **API idempotency contract**, and **reachability**.

---

## F1 — High: per-zone crop state is invisible to the agent; `get_zone_detail` reports the field stand's stage

**File/symbol:** `src/farmbench/tools/registry/observability.ts#getZoneDetail:282-403` — line 373 returns `stage: field.cropStand?.stage ?? null`, not `zone.cropStand?.stage`; the response keys contain no `gddAccrued`, `gddTarget`, `cumulativeQuality` or `standStatus`. The observation field view `src/farmbench/engine/observe-views.ts:348-407` (projected into `src/farmbench/engine/observe.ts#FieldObservation:79`) has no `zones` key at all.

**Live-caller chain:** `src/farmbench/runner/dispatcher.ts#invokeTool` → `observabilityToolEntries` (`registry/observability.ts:1421`) → `getZoneDetail` (invoke at 291); `buildObservation` (`observe.ts#buildObservation`) → field projection at `observe-views.ts:348`. Both are reached by the seed-1 persona through `invokeTool(s, 'get_observation' | 'get_field_status' | 'get_zone_detail', …)`.

**`--seed 1` probe:** after planting three zones whose real stands are `{stage:'planted', gdd:0, standStatus:'active'}` (probe2-main `stage4_afterPlant`), `get_zone_detail` returned `{stage:null, cropId:'corn', keys:[…, 'stage', …]}` with no gdd/standStatus, and `buildObservation().fields[0].zones === null`. After a full dispatched plant to completion, `obs.fields[0].zones === null` again while `state.fields[].zones` held corn stands at `stage:'emergence'` (probe4-e2e-plant). `get_zone_status`/`get_zone_crop_status` → `UNKNOWN_TOOL`.

**Impact:** the agent can see `ZONE_COMPLETE` coverage alerts but cannot verify that plant/advance/harvest changed each zone's crop. The lens's core guarantee — "zonal crop state is live, observable and correct" — fails on the observable half: a text-only agent cannot tell a planted zone from a fallow one, or a stalled zone from a maturing one. This is the "metric that cannot change a decision" case the audit is asked to flag.

**Fix:** (1) in `getZoneDetail` (line 373), use `stage: zone.cropStand?.stage ?? null` and add `standStatus: zone.standStatus ?? null`, `gddAccrued`, `gddTarget`, `cumulativeQuality` from `zone.cropStand`; (2) add a `zones` array to `FieldObservation` (`observe.ts:79`, projection `observe-views.ts:348`) with `{id, acres, standStatus, cropId, stage, gddAccrued, gddTarget, cumulativeQuality}`; (3) register `get_zone_status` as an alias of `get_zone_detail` or advertise the canonical name in the prompt surface.

---

## F2 — High: the skipped-zone `MIXED_FIELD_USE_ZONE_TOOL` notice is transient; skipped zones are silent after the call

**File/symbol:** `src/farmbench/engine/zone-fanout.ts#mixedFieldNotice:101-115` builds the notice, and `headlineSkips:118-124` sorts skips first. The live plant/harvest handlers attach it **only** to the tool-result data: `src/farmbench/tools/registry-work-order-planting.ts:1139-1153` and `src/farmbench/tools/registry-work-order-harvest.ts:370-383` return `data.notices`. The dispatcher passes `result.data` straight through (`src/farmbench/runner/dispatcher.ts:1390`) without creating `NoticeState` rows, and `buildObservation` reads `state.notices`.

**Live-caller chain:** `invokeTool('plant_field'|'harvest_field')` → `createPlantingWorkOrder`/`createHarvestWorkOrder` → `parseZoneScope` → `planPlantFanout`/`planHarvestFanout` → `headlineSkips` → `mixedFieldNotice` → `data.notices` → tool envelope. No link from this chain to `state.notices` or `buildObservation`.

**`--seed 1` probe:** a whole-field `plant_field` on an already-planted heterogeneous field returned `data.notices = [{code:'MIXED_FIELD_USE_ZONE_TOOL', message:'skipped Z-01(ZONE_OCCUPIED), Z-02(ZONE_OCCUPIED), Z-03(ZONE_OCCUPIED); …'}]`, while `state.notices` filtered for `MIXED_FIELD|zone` = `[]`, `buildObservation().notices` filtered the same = `[]`, and total state notices = 0 (probe2-main `stage8_*`). By contrast `ZONE_COMPLETE` events *do* reach both stores (probe4-e2e-plant `stateZoneNotices`, `obsZoneAlerts`).

**Impact:** a mixed-field operation that skips a zone (immature, PHI-blocked, occupied, not found) produces no persistent evidence. A later observation cannot distinguish "all zones settled" from "one zone was skipped", which is precisely the silent-skip failure mode the prompt §4 asks about.

**Fix:** in both handler sites, append a real `NoticeState` (id from `src/farmbench/core/ids.ts#uniqueNoticeId`, code `MIXED_FIELD_USE_ZONE_TOOL`, message from `mixedFieldNotice`) to `state.notices` (or push an `emit` effect through the normal tick path) in addition to `data.notices`; add a `mixedFieldNotices` view to `buildObservation`. Drop the `scope.mode === 'whole'` guard so zoned plans that skip zones also emit.

---

## F3 — Medium: `applyZoneCompletion` is documented as idempotent but does not stamp the commit bit

**File/symbol:** `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion:65-91` — checks `order.committedZones?.includes(zoneId)` at line 74 but line 89 is `void commitZone;`, a no-op. The header (lines 12–15) and the function comment (lines 60–64) both claim "stamps the idempotent bit" / "strict no-op".

**Live-caller chain:** `src/farmbench/engine/scheduler/index.ts:447-479` — `newlyCompletedZones` (line 447, `work-orders.ts#newlyCompletedZones:946-956`) → `applyZoneCompletion` (452) → `commitZone` (459, `work-orders.ts#commitZone:963-975`) → `applyZoneDECommit` (472). Production is safe **only** because the caller stamps the bit itself after the call.

**`--seed 1` probe:** direct double call on a C-owned `till` order with residue 1000 and 10/40-acre zone: first call → 840.896¢, second call without `commitZone` → 707.107¢ (`doubleAppliedWhenNoCommit: true`); a third call with the commit flag set left residue unchanged and `event: null` (probe3-settlement `tillIdempotency`). Expected single-application value was 840.896¢.

**Impact:** any caller that trusts the documented contract and omits the external `commitZone` double-applies residue/weed/phosphorus effects. The published helper's guarantee is false outside one hard-coded caller.

**Fix:** make the function stamp the bit — add `order: WorkOrderState` to `ZoneCommitResult` and return `order: commitZone(order, zoneId)`, replacing `void commitZone;`; update `scheduler/index.ts:459` to consume the returned order instead of calling `commitZone` separately; add a regression test that two direct `applyZoneCompletion` calls with the same zone leave field scalars unchanged.

---

## F4 — Medium: the fan-out paths are not reachable from a fixed-seed default run, and `scope:'all'` is rejected by dispatch

**File/symbol:** `src/farmbench/engine/scenario.ts#buildSingleZoneForField:155` / `#attachRealismZonesToField:232` produce the seed-1 opening; `src/farmbench/engine/zone-fanout.ts#parseZoneScope:35-41` accepts `scope:'all'`, but the closed tool schema (`src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS:249-257`, `input-schema-fallbacks.ts#toolArgSchema`) does not list `scope` for `plant_field`.

**Live-caller chain:** `createRun` → `buildStartingState`/scenario → fields with one zone; `invokeTool('plant_field')` → `validateToolArgs` (`src/farmbench/runner/tool-validation.ts#validateToolArgs`) → `createPlantingWorkOrder` → `parseZoneScope`.

**`--seed 1` probe:** realism seed 1 has `F-001` with exactly one zone (`Z-01`, 40 ac) and all other fields absent (probe1b-zones). `invokeTool('plant_field', {field_id:'F-001', crop:'corn', seed_units:1340400, scope:'all'})` → `VALIDATION_ERROR` "must NOT have additional properties"; `zones:['Z-01','Z-02','Z-03']` was accepted but sets `scope.mode === 'zoned'` and therefore suppresses the mixed-field notice (probe4dbg2, probe4-e2e-plant).

**Impact:** neither the default fixed-seed opening nor the documented `scope:'all'` verb exercises the heterogeneous-field fan-out, so the mixed-field notice path is effectively dead for an agent following the documented contract. The multi-zone evidence in this audit required a hand-constructed field.

**Fix:** (1) add a realism opening scenario with ≥2 heterogeneous zones and expose it as a `--scenario`/`createRun` option for fixed-seed audits; (2) add `scope` to `TOOL_ARG_KEYS_BY_NAME['plant_field']`/`['harvest_field']` and the hand-written schemas so `parseZoneScope`'s `scope:'all'` is dispatchable; (3) emit the mixed-field notice for both `whole` and `zoned` scopes when any line is `!ok`.

---

## F5 — Low: `applyZoneCompletion` alone emits a completion event with no economic settlement; missing price silently disables the real settlement

**File/symbol:** `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion:65-91` returns `committed:true` + `ZONE_COMPLETE` for D/E ops but applies no agronomic effect (header lines 9–11). Real harvest settlement is `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit:90-471`, whose harvest case returns state unchanged when `referencePriceCentsPerUnit <= 0` (lines 231–236).

**Live-caller chain:** `scheduler/index.ts:452` (`applyZoneCompletion`) and `:472` (`applyZoneDECommit`) are separate calls; `options.crops` flows from `src/farmbench/runner/dispatcher.ts:394` into `scheduler/index.ts:1244-1256` (which fails settlement if absent) and from there to `applyZoneDECommit` at line 477.

**`--seed 1` probe:** on a mature active harvest zone, `applyZoneCompletion` alone → `committed:true`, `event:{code:'ZONE_COMPLETE', message:'WO-HARV zone Z-01 complete'}`, inventory 0→0, zone stand still `active`, residue unchanged (probe3-settlement `applyZoneCompletionHarvest`). Passing an empty crop catalog to `applyZoneDECommit` produced no lot and no error until the real catalog was supplied, after which inventory 0→1 lot and second call stayed at 1.

**Impact:** a completion event can be observed without any settlement, and a direct helper caller that omits the crop catalog gets a silent no-op. This is the advisory-record seam the prompt flags, though the wired production path avoids it.

**Fix:** (1) rename/document the two helpers explicitly (`applyZoneCompletion` = bit + event only) and include `settled:boolean` on the `ZONE_COMPLETE` event; (2) in `applyZoneDECommit` harvest, return a `NO_REFERENCE_PRICE` notice or throw when `referencePriceCentsPerUnit <= 0` rather than silently returning state.

---

## F6 — Low: doc-named `legumeNCreditForCrop` has no production caller

**File/symbol:** `src/farmbench/engine/crop-zones.ts#legumeNCreditForCrop:951-953` is published and named in `lat.md/crops.md#Nutrients and fertilizer` (line 41), but a repo-wide search finds it only in `tests/unit/engine/crop-zones.test.ts:18,408-409,540`. There is no `src/` or `scripts/` caller.

**Live-caller chain:** none in production (test-only). Contrast `zoneCropValues` (`realism/zone-nav.ts`), which is live via `src/farmbench/engine/scoring.ts:24,719`, showing the contract is implementable.

**`--seed 1` probe:** grep across `src/` + `scripts/` returned zero references; only the unit test references it (caller-count check, this audit).

**Impact:** a documented legume rotation credit is stored/computable but never reaches zone planting or nutrient settlement; an agent cannot realize the documented benefit.

**Fix:** wire `legumeNCreditForCrop(zone.priorCropHistory last crop)` into `applyZoneDECommit` fertilize/plant settlement (or `plantZone`'s zone potential), or delete the helper and remove its `lat.md/crops.md` mention.

---

## F7 — Low: dead `OBS_ERRORS.mixedFieldUseZoneTool` error-code constant

**File/symbol:** `src/farmbench/engine/zone-observability.ts#OBS_ERRORS:17-25` declares `mixedFieldUseZoneTool: 'MIXED_FIELD_USE_ZONE_TOOL'` (line 24); no other reference to this constant exists in `src/` or `scripts/` (the string literal is produced independently by `zone-fanout.ts#mixedFieldNotice:112`).

**Live-caller chain:** none. The observability readers (`OBS_PAGE_MAX`, `paginate`, `pagingError`) are live via `observabilityToolEntries`, but this particular enum member is unreferenced.

**`--seed 1` probe:** caller-count check found exactly one occurrence — its declaration.

**Impact:** a misleading "published" error code in the observability taxonomy; no functional break.

**Fix:** either use `OBS_ERRORS.mixedFieldUseZoneTool` as the canonical `code` in `mixedFieldNotice` / the zone notice path, or remove the member and keep the literal in `zone-fanout.ts` as the single source.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Per-zone crop state absent from observation; `get_zone_detail.stage` reads field stand (`observability.ts:373`) |
| F2 | High | Skipped-zone `MIXED_FIELD_USE_ZONE_TOOL` notice is tool-result-only; never in state notices or observation |
| F3 | Medium | `applyZoneCompletion` never stamps the commit bit (`void commitZone`); direct calls double-apply field effects |
| F4 | Medium | Seed-1 opening is single-zone and `scope:'all'` is rejected by dispatch, so fan-out is not agent-reachable by default |
| F5 | Low | `applyZoneCompletion` harvest emits completion with no lot; missing crop price silently disables `applyZoneDECommit` settlement |
| F6 | Low | `legumeNCreditForCrop` is doc-named but has no production caller |
| F7 | Low | `OBS_ERRORS.mixedFieldUseZoneTool` constant is dead |

**Blockers:** none to running the 365-day loop — plant, advance, harvest and two-helper settlement are live and, in production, exactly-once. The blocking gap is for an *agent playing the loop*: it cannot observe per-zone crop state (F1) or skipped-zone notices (F2), and the fan-out paths are not exercised by the default fixed-seed opening (F4). Fix F1/F2/F4 before treating this lens as agent-ready.
