# Findings and fixes — fence (fence infrastructure asset)

Ranked Critical / High / Medium / Low. Every finding names the exact source authority to change and a paired positive/negative regression scenario. All findings are **source-verified**; no runtime probe was performed.

| ID | Severity | Status | Title |
|---|---|---|---|
| FN-GENERAL-DERATE-DEAD | Medium | Open | Persisted general field derate (`field.infrastructureServiceFactor`) has no live consumer |
| FN-CONSTRUCT-NOTICE-STAMP | Medium | Open | Construct repair / inspection leave stale notice stamps, silencing a same-year re-failure |
| FN-OBSERVATION-FIELD-PARITY | Low | Open | Observation `AssetWatchView` omits `dueDay`/`overdueDays` published by `get_infrastructure_status` |

Counts: Critical 0 · High 0 · Medium 2 · Low 1.

---

## FN-GENERAL-DERATE-DEAD — Persisted general field derate has no live consumer

**Severity:** Medium · **Status:** Open · **Evidence:** source-verified

**Claim.** `src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates` (lines 242–271) computes `generalFactor = fieldInfrastructureServiceFactor(state, field.id)` (line 248) — a product of `infrastructureKindFactor` over every asset kind present on the field, including `fence` (derate floor `INFRASTRUCTURE_SERVICE_DERATES.fence = 0.6`, line 152) — and persists it to `field.infrastructureServiceFactor` (line 262). The post-remediation note states this makes "service no longer depend only on tile drainage." A whole-source search finds **no reader** of `field.infrastructureServiceFactor`: the only references are the module augmentation (line 14–18), the writer (248/257/262) and re-exports. The *live* derate is the separate drainage-kind factor: `field.drainage.assetServiceFactor` → `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` (line 194). A failed fence therefore writes a derate that changes no production, work-window, settlement or observation variable.

**Why Medium.** It is a partial mechanic persisted to state and explicitly claimed as resolved; an agent reading the field may believe a fence derates field service when it does not. (Sibling infrastructure packs rate this class Medium; the older findings index rates it INF-02 Low. The higher rating is used here because the prompt's current-implementation notes assert the seam is resolved.)

**Exact fix (pick one authority, do not leave a write-only field):**
1. Preferred, to make the fence consequential without tile drainage: consume the persisted factor in a live field gate. In `src/farmbench/engine/work-windows.ts#assessWorkWindow` (or `src/farmbench/engine/agronomy.ts` trafficability derivation), multiply the field's effective work-rate/trafficability by `field.infrastructureServiceFactor ?? 1` when a fence/gate/lane asset is failed, so a failed fence reduces achievable field hours and a repair restores them; add the same factor to `src/farmbench/engine/infrastructure-service.ts#infrastructureFieldGate` disclosure so the status read agrees.
2. Alternative, if drainage is the intended sole authority: delete the general write. Remove `fieldInfrastructureServiceFactor` (lines 210–233), the `generalFactor` computation and `generalChanged` branch (248, 256–258, 262), and the `FieldState` module augmentation (14–18); document that fence service is delivered only through theft and NAV, not a field derate.

**Regression scenarios.**
- **Positive:** register a fence on a field, fail it via inspection, and assert (option 1) the field's work-window/trafficability hours are multiplied by 0.6 and recovered to 1 after `repair_infrastructure_asset`; or (option 2) assert `field.infrastructureServiceFactor` is absent and no production variable changes on failure.
- **Negative:** a healthy/no fence leaves `field.infrastructureServiceFactor === 1` (or absent) and no work-rate change; a repair restores exactly factor 1 within the same tick and a second repair is a no-op.

---

## FN-CONSTRUCT-NOTICE-STAMP — Stale notice stamps silence a same-year re-failure

**Severity:** Medium · **Status:** Open · **Evidence:** source-verified

**Claim.** `advanceInfrastructureNight` (`infrastructure-assets.ts:3224–3237`) emits `INFRASTRUCTURE_FAILED` only for failed assets whose `lastFailureNoticeYearIndex !== clock.yearIndex`, then stamps that year on the asset. The stamp is cleared only by `withoutNoticeStamps` (`:295–312`), used by `repairInfrastructureAsset` (`:1016`) and `clearLinkedStorageFailure` (`:987`). Two other paths clear `failed` without clearing the stamp:
- `applyInfrastructureConstruction` (`:1101–1125`) destructures out only `failed`/`failedYearIndex`/`failedDay`; `...rest` keeps `lastFailureNoticeYearIndex` and `lastDueNoticeYearIndex`.
- `inspectInfrastructureAsset` (`:940–952`) calls `withoutDueNoticeStamp` (clears only the *due* stamp) and keeps `lastFailureNoticeYearIndex`.

Consequently, if a fence fails (Night stamps the year), is repaired by a completed `construct_infrastructure` work order, and then fails again in the same crop year, `failed === true` but `advanceInfrastructureNight` emits **no** `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_FAILED_FENCE` notice. This contradicts the code's own contract at `:3221–3223` ("the stamp is cleared by the repair that ends the episode"). The asset state, NAV write-down and theft uplift are still correct — only the ambient notice is silent, so the agent cannot see the second failure without calling the status tool.

**Exact fix.** In `applyInfrastructureConstruction`, replace the destructure with `const { failed: _failed, failedYearIndex: _year, failedDay: _day, ...rest } = withoutNoticeStamps(existing);` (or explicitly drop both stamp keys). In `inspectInfrastructureAsset`, on the `newlyFailed` branch spread `withoutNoticeStamps(existing)` rather than `withoutDueNoticeStamp(existing)` so an episode-ending failure re-opens the notice. Keep the once-per-year *due* notice stamp semantics (`:281–288`) unchanged for non-failure assets. Optionally key the failure notice by `failedYearIndex`/`failedDay` instead of the clock year so a re-failure is a new episode by construction.

**Regression scenarios.**
- **Positive:** fail a fence on day 140, repair it via a bound completed construct work order on day 160, fail it again on day 200; assert a second `INFRASTRUCTURE_FAILED_FENCE` notice with `failedAssetIds:[fenceId]` and `enablingTool:'repair_infrastructure_asset'` exists by the day-200 Night.
- **Negative:** a fence that fails once and is never repaired emits exactly one `INFRASTRUCTURE_FAILED` notice in that year (no duplicate), and a healthy fence emits none.

---

## FN-OBSERVATION-FIELD-PARITY — AMBIENT WATCH OMITS DUE DAY / OVERDUE DAYS

**Severity:** Low · **Status:** Open · **Evidence:** source-verified

**Claim.** `get_infrastructure_status` (`registry/infrastructure.ts:424–469`) publishes the full asset plus `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor` and `serviceAvailable`. The ambient `AssetWatchView` (`observe.ts:2662–2670`) contains only `assetId`, `kind`, `condition`, `serviceState`, `affects`, `enablingTool` and `pausedWorkOrderIds`; `projectAssetWatch` (`observe-views.ts:2597–2613`) computes `overdue` only as a boolean to choose the enabling tool and never publishes `dueDay` or numeric `overdueDays`. A text-only agent reading `buildObservation` cannot see when the fence inspection is due, only that the tool hint has flipped — hidden due date / material friction.

**Exact fix.** Extend `AssetWatchView` in `src/farmbench/engine/observe.ts#AssetWatchView` with `readonly dueDay?: number; readonly overdueDays: number; readonly failed: boolean;` and populate them in `src/farmbench/engine/observe-views.ts#projectAssetWatch` from the persisted asset: `asset.dueDay`, `infrastructureOverdueDays(state, asset)` (already imported), and `asset.failed === true`. Keep the row cap `MAX_ASSET_WATCH_ROWS = 48` unchanged and the projection read-only.

**Regression scenarios.**
- **Positive:** a fence 10 days overdue shows `overdueDays: 10`, its `dueDay`, `failed:false` and `enablingTool:'inspect_infrastructure_asset'` in the watch row, matching `get_infrastructure_status` field by field.
- **Negative:** a healthy fence with no paused orders shows `overdueDays: 0`, `failed:false` and a status-tool enabling tool in both readouts.

---

## Resolved since prior audit (cross-check against current source)

The prompt's current-implementation notes name items resolved since earlier audits. Each was re-derived from current `src/`, not taken on trust:

| Prior item | Current-source check | Verdict |
|---|---|---|
| `events.ts` passes `assetIds` to `applyStructureWeatherDamage` and wires `STRUCTURE_DAMAGE_EVENT_IDS` | `events.ts:1177–1195` maps all infrastructure ids to `assetIds`; `STRUCTURE_DAMAGE_EVENT_IDS` includes fire/hail/derecho/blizzard/winter_storm (`infrastructure-assets.ts:114–120`) | **Resolved** — source-verified |
| Construct work orders are `construct_infrastructure` keyed by `assetId` with binding validated in `registry/infrastructure.ts` | `registry-work-orders.ts:843–869` sets the effect; `infrastructure.ts:316–344` validates `status==='complete'`, `operation==='construct'`, effect kind and asset id | **Resolved** — source-verified |
| `protect_flood_assets` admits infrastructure ids and echoes `protectedInfrastructureAssetIds` | `infrastructure.ts:877–891, 938–949` | **Resolved** — source-verified |
| `lastDueNoticeYearIndex` suppresses repeat due notices; `infrastructureAssetNavCents` delegates to the single NAV pricer | `infrastructure-assets.ts:3208–3219`; `infrastructure-service.ts:336–342` → `scoring-nav-helpers.ts:27` | **Resolved** — source-verified |
| Registration records `conditionPct:100`; failed-asset field block names ids/kinds with `repair_infrastructure_asset` in scheduler; `observe-views.ts` honours `notice.enablingTool` | `infrastructure.ts:225`; `scheduler/index.ts:974–979`; `observe-views.ts:5186`, `observe-alerts.ts:4571–4579` | **Resolved** — source-verified |
| `fieldInfrastructureServiceFactor` persists a general field derate "so service no longer depends only on tile drainage" | The write exists (`infrastructure-service.ts:262`) but no consumer reads it | **Write resolved, effect not** — see FN-GENERAL-DERATE-DEAD |
| Theft consequence is live: `THEFT_UPLIFT_BY_ASSET.fence` and `theftExposureFactor` multiply realized theft loss | `farm-security.ts:76–78, 101–106, 521`; `transfers-night.ts:211` | **Resolved / not an open finding** |
| No fixed-seed entity-level economics evidence; observation rows thinner than the status tool | No run executed; `AssetWatchView` lacks due/overdue fields | **Caveat / FN-OBSERVATION-FIELD-PARITY** — see stage 11 and Low finding above |

The single Low finding recorded in the prior fence report (`FN-STATUS-FIELD-PARITY`) is **still open** and is re-issued here as `FN-OBSERVATION-FIELD-PARITY` after re-verification. No prior finding was silently dropped.
