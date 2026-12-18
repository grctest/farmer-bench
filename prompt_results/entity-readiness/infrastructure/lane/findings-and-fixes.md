# Findings and fixes — lane (field-access lane infrastructure asset)

Ranked Critical / High / Medium / Low. Every finding names the exact source authority to change and a paired positive/negative regression scenario. All findings are **source-verified** (no runtime probe was performed). Ranking: **Critical 0 · High 0 · Medium 1 · Low 2**.

| ID | Severity | Status | Title |
|---|---|---|---|
| LN-GENERAL-DERATE-DEAD | Medium | Open | Persisted general field derate (`field.infrastructureServiceFactor`) has no live consumer; only tile drainage consumes the lane derate |
| LN-STATUS-FIELD-PARITY | Low | Open | Observation asset-watch rows carry fewer fields than `get_infrastructure_status` |
| LN-WATCH-AFFECT-DRAINAGE | Low | Open | Asset-watch `affects` for `lane` omits `drainage` although a failed lane derates tile drainage |

---

## LN-GENERAL-DERATE-DEAD — persisted general field derate has no live consumer

**Severity:** Medium (partial mechanic / hidden state / materially misleading remediation note)  
**Status:** Open  
**Evidence class:** source-verified

**Claim.** `src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates` (242–271) persists a *general* per-field derate to `field.infrastructureServiceFactor` (262) computed by `#fieldInfrastructureServiceFactor` (210–233). The prompt's post-remediation note states this makes "service no longer depend only on tile drainage." A whole-source search for `infrastructureServiceFactor` finds **no reader of the field seam** anywhere in `src/`: only the writer (`infrastructure-service.ts:210/248/262`), a status read of the *drainage* factor (`tools/registry/infrastructure.ts:1001`), the module augmentation (14–18) and re-exports. The only *live* lane-condition consumer is the separate drainage-kind factor: `drainageAssetServiceFactor` (195–208) → `field.drainage.assetServiceFactor` (265) → `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` (194) → `drainedWaterloggingFactor`/`dailyTileDrainageMm` → soil water and yield.

**Consequence.** On a field **with** tile drainage, a failed lane (derate floor `INFRASTRUCTURE_SERVICE_DERATES.lane = 0.75`, line 150) really lowers the effective drainage coefficient, soil water and waterlogging/yield — a live, persisted service-state change. On a field **without** `field.drainage`, the general factor is written but unread, so a failed lane changes only field-work blocking, notices and NAV. The general derate is hidden state, not observable through `get_infrastructure_status` or `observation.infrastructure`. This is the "advertised capability dead / hidden state" pattern the audit exists to expose; it is Medium, not High, because a genuine drainage service path does exist and is live and because the seam is not part of the core registration→repair loop.

**Fix.** `src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates` (242) and either a live consumer or removal of the dead field:
- Preferred: consume `field.infrastructureServiceFactor` in a persisted production gate that applies even without tile drainage — e.g. have `src/farmbench/engine/agronomy.ts` / `src/farmbench/engine/work-windows.ts` read it when deriving trafficability/work-window hours, so a failed lane degrades field access economics on untile-drained land; and publish the same factor in `get_infrastructure_status`/`observation.infrastructure`.
- Alternative: if the drainage-kind factor is the intended sole authority, stop writing `field.infrastructureServiceFactor` (remove lines 248, 256–258, 262) and delete the module augmentation (14–18) and `#fieldInfrastructureServiceFactor` (210) so the state field no longer advertises a derate nobody uses; document that lane service is delivered through `field.drainage.assetServiceFactor` only.

**Regression scenarios.**
- Positive (fix works): register a lane on a field with no `field.drainage`, let it fail; assert a live production/settlement variable (e.g. trafficability work hours or a yield factor) is derated by the published 0.75 floor, and that `get_infrastructure_status`/`observation.infrastructure` disclose the same factor.
- Negative (guard): a healthy lane (or no lane) yields `field.infrastructureServiceFactor === 1` (or absent) and changes no production variable; a repaired lane restores the factor to 1 within the same tick.

---

## LN-STATUS-FIELD-PARITY — observation asset-watch rows carry fewer fields than status

**Severity:** Low (localized observation/schema drift)  
**Status:** Open  
**Evidence class:** source-verified

**Claim.** `src/farmbench/engine/observe-views.ts#projectAssetWatch` (2544–2696) publishes an `AssetWatchView` row for each lane with `assetId`, `kind`, `condition`, `serviceState`, `affects`, `enablingTool` and `pausedWorkOrderIds` (2671–2685). It omits `dueDay`, `overdueDays`, `daysUntilDue`, `serviceFactor`, `serviceAvailable`, `fieldId` and the blocking detail that `src/farmbench/tools/registry/infrastructure.ts#get_infrastructure_status` (418–469) publishes. An agent that reads only `observation.infrastructure` sees a coarser picture than one calling the status tool, at the same persisted state. This is the prompt's recorded "remaining caveat" that the projection's rows carry fewer fields than `get_infrastructure_status`.

**Fix.** `src/farmbench/engine/observe-views.ts#projectAssetWatch`: add `dueDay`, `overdueDays` (`infrastructureOverdueDays`), `serviceFactor` and `fieldId` to the lane row (bounded), or explicitly declare the omitted fields as `get_infrastructure_status`-only in the observation basis so the thinner view is an intentional, disclosed projection rather than silent drift.

**Regression scenarios.**
- Positive: for one failed lane on a field, every status field is either present in the asset-watch row or explicitly marked tool-only; the two views agree on `condition`, failed state and enabling tool.
- Negative: a healthy lane with no paused orders yields `serviceState: 'ok'`, `enablingTool: 'get_infrastructure_status'` and an empty `pausedWorkOrderIds` list in the watch, matching a status row with no `blockingCode`.

---

## LN-WATCH-AFFECT-DRAINAGE — lane watch row omits the drainage affect

**Severity:** Low (localized observation label drift)  
**Status:** Open  
**Evidence class:** source-verified

**Claim.** `src/farmbench/engine/observe-views.ts#ASSET_WATCH_AFFECTS_BY_KIND` (2452–2463) declares `lane: ['field_access']` (2459), while `ditch: ['field_access','drainage']` (2461). A `lane` is in `DRAINAGE_ASSET_KINDS` (`infrastructure-service.ts:164–169`) and its failed condition derates tile drainage through `field.drainage.assetServiceFactor` (150, 194). The watch therefore under-reports the surfaces a failed lane actually gates: an agent reading `observation.infrastructure` sees only `field_access` and cannot tell the lane also degrades drainage.

**Fix.** `src/farmbench/engine/observe-views.ts#ASSET_WATCH_AFFECTS_BY_KIND`: set `lane: ['field_access', 'drainage']`, mirroring `INFRASTRUCTURE_SERVICE_DERATES`/`DRAINAGE_ASSET_KINDS` and the real drainage consumer in `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`. If the affect set is intentionally field-access-only for lanes, add a comment tying that decision to the drainage seam so the omission is disclosed rather than silent.

**Regression scenarios.**
- Positive: a failed lane yields an asset-watch row whose `affects` contains both `field_access` and `drainage`, matching the live gates.
- Negative: a healthy field with no tile drainage still shows the lane's `affects` set unchanged (the label describes capability, not current effect), and `serviceState` remains `ok`.

---

## Resolved since prior audit (current-source reconciliation)

The prompt's "Current implementation notes (post-remediation)" were each re-derived from current `src/`; dated audit IDs were cross-checked and are **not** re-reported as open where the fix is present:

- **Resolved:** `events.ts` passes every infrastructure `assetIds` to `applyStructureWeatherDamage` and wires `STRUCTURE_DAMAGE_EVENT_IDS` (`events.ts:1177–1195`); Night flood calls `applyFloodAssetExposure` (1216–1222).
- **Resolved:** construct work orders are `construct_infrastructure` keyed by `assetId` with a published +10 gain and binding validated in `tools/registry/infrastructure.ts:316–345` and `tools/registry-work-orders.ts:843–868`.
- **Resolved:** `protect_flood_assets` admits infrastructure asset ids and echoes `protectedInfrastructureAssetIds` (`registry/infrastructure.ts:877–883,945–946`).
- **Resolved:** `lastDueNoticeYearIndex`/`lastFailureNoticeYearIndex` suppress repeat notices (`infrastructure-assets.ts:3213,3227`), cleared on repair (`withoutNoticeStamps`).
- **Resolved:** `infrastructureAssetNavCents` delegates to the single NAV pricer (`infrastructure-service.ts:336–342`).
- **Resolved:** registration records `conditionPct:100` (`registry/infrastructure.ts:225`), closing the cash/NAV asymmetry.
- **Resolved:** the failed-asset field block names failed ids/kinds with `repair_infrastructure_asset` in `scheduler/index.ts:977–995`.
- **Resolved:** `observe-views.ts` honours `notice.enablingTool` via `observe-alerts.ts#noticeEnablingTool` (4562–4581).
- **Found still open despite the note:** the claim that `fieldInfrastructureServiceFactor` makes "service no longer depend only on tile drainage" is **not borne out** — the general derate has no reader (LN-GENERAL-DERATE-DEAD).

## Not findings (evidence limits, recorded rather than ranked)

- **Entity economics not established (stage 11).** No fixed-seed lane-level 365-day run was executed (tests and dispatcher probes were forbidden). Source shows the cost posts (registration 100,000c, repair 15,000c, free inspection, work-order fuel/wear) and avoided-loss channels (field access, drainage derate, NAV write-down), but no source-derived reconciliation proves profitability. This is a verdict limit, not a code defect.
- **Out of scope.** Barn/structure service (`structureProvidesService`, `barnCapacityLossHead`), storage spoilage (`failedStorageSpoilageFactor` incl. `FAILED_BIN_SPOILAGE_STEP = 0.25`) and power continuity (`extendedSystems.power.availabilityFactor`) were checked only for seams a lane action directly depends on; none consumes lane condition, per the prompt's anticipation.
- **Two-step construct claim (stage 5).** `construct_infrastructure` work-order completion is a no-op in `crop-operations.ts#applyFieldOperationCompletion:1606`; the +10 gain is applied when the agent claims the completed order via `repair_infrastructure_asset work_order_id=<id>`. `applyInfrastructureConstruction` has a live caller and the path is documented in the tool description and sibling packs, so this is recorded as intended friction, not a ranked finding.

Back to the [pack index](README.md).
