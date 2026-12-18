# Findings and fixes — ditch (drainage conveyance infrastructure asset)

Ranked Critical / High / Medium / Low. Every finding names the exact source authority to change and a paired regression scenario. All findings are **source-verified** (no runtime probe was performed).

| ID | Severity | Status | Title |
|---|---|---|---|
| DI-GENERAL-DERATE-DEAD | Medium | Open | Persisted general field derate has no live consumer; only tile drainage consumes the ditch derate |
| DI-STATUS-FIELD-PARITY | Low | Open | Observation asset-watch rows carry fewer fields than `get_infrastructure_status` |

---

## DI-GENERAL-DERATE-DEAD — persisted general field derate has no live consumer

**Severity:** Medium (partial mechanic / hidden state)  
**Status:** Open  
**Evidence class:** source-verified

**Claim.** `src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates` persists a *general* per-field derate to `field.infrastructureServiceFactor` (line 262) from `fieldInfrastructureServiceFactor` (line 210). The post-remediation note states this makes "service no longer depend only on tile drainage." A whole-source search for `infrastructureServiceFactor` finds **no reader** of `field.infrastructureServiceFactor` anywhere in `src/` — its only caller is the writer itself. The only *live* ditch-condition consumer is the separate drainage-kind factor: `drainageAssetServiceFactor` → `field.drainage.assetServiceFactor` → `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` (line 194) → `tileDrainageForSoilWater` → `updateSoilWithFlux` in `src/farmbench/engine/agronomy-field-weather.ts` (line 312).

**Consequence.** On a field **with** tile drainage, a failed ditch (derate floor `INFRASTRUCTURE_SERVICE_DERATES.ditch = 0.45`) really does lower the effective drainage coefficient, soil water and waterlogging/yield — a live, persisted service-state change. On a field **without** `field.drainage`, the general factor is written but nothing reads it, so a failed ditch changes only field-work blocking, NAV and notices. The general derate is hidden state that cannot be observed through `get_infrastructure_status` or `observation.infrastructure` either. This is the exact "advertised capability dead / hidden state" pattern the audit is asked to expose; it is Medium, not High, because a genuine drainage service path does exist and is live.

**Fix.** `src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates` (line 242) and either a new live consumer or removal of the dead field:
- Preferred: consume `field.infrastructureServiceFactor` in a persisted production gate that applies even without tile drainage — e.g. have `src/farmbench/engine/agronomy.ts` / `src/farmbench/engine/work-windows.ts` read it when deriving trafficability/work-window hours, so a failed ditch degrades field access economics on untile-drained land; or
- If the drainage-kind factor is the intended sole authority, stop writing `field.infrastructureServiceFactor` (remove lines 248, 256–258, 262) and delete the module augmentation at line 14–18 and the `fieldInfrastructureServiceFactor` helper (line 210) so the state field no longer advertises a derate nobody uses. Document that ditch service is delivered only through `field.drainage.assetServiceFactor`.

**Regression scenarios.**
- Positive (fix works): register a ditch on a field with no `field.drainage`, let it fail; assert a live production/settlement variable (e.g. trafficability work hours or a yield factor) is derated by the published 0.45 floor, and that `get_infrastructure_status`/`observation.infrastructure` disclose the same factor.
- Negative (guard): a healthy ditch (or no ditch) yields `field.infrastructureServiceFactor === 1` (or is absent) and changes no production variable; a repaired ditch restores the factor to 1 and the derate disappears within the same tick.

---

## DI-STATUS-FIELD-PARITY — observation asset-watch rows carry fewer fields than status

**Severity:** Low (localized schema/observation drift)  
**Status:** Open  
**Evidence class:** source-verified

**Claim.** `src/farmbench/engine/observe-views.ts#projectAssetWatch` (line 2544) publishes an `AssetWatchView` row for each ditch with `assetId`, `kind`, `condition`, `serviceState`, `affects`, `enablingTool` and `pausedWorkOrderIds` (lines 2671–2685). It omits `dueDay`, `overdueDays`, `daysUntilDue`, `serviceFactor`, `serviceAvailable`, `fieldId` and the blocking detail that `src/farmbench/tools/registry/infrastructure.ts#get_infrastructure_status` (line 418) publishes (lines 427–467). An agent that reads only `observation.infrastructure` sees a coarser picture than one calling the status tool, at the same persisted state.

**Fix.** `src/farmbench/engine/observe-views.ts#projectAssetWatch`: add `dueDay`, `overdueDays (infrastructureOverdueDays)`, `serviceFactor` and `fieldId` to the ditch row (bounded), or explicitly declare the omitted fields as `get_infrastructure_status`-only in the observation basis so the thinner view is an intentional, disclosed projection rather than silent drift.

**Regression scenarios.**
- Positive: for one failed ditch on a field, every status field is either present in the asset-watch row or explicitly marked tool-only; the two views agree on `condition`, failed state and enabling tool.
- Negative: a healthy ditch with no paused orders yields `serviceState: 'ok'`, `enablingTool: 'get_infrastructure_status'` and an empty `pausedWorkOrderIds` list in the watch, matching a status row with no `blockingCode`.

---

## Not findings (evidence limits, recorded rather than ranked)

- **Entity economics not established (Stage 11).** No fixed-seed ditch-level 365-day run was executed. Source shows the cost posts (registration 100,000c at `infrastructureRegistrationCostCents`; repair 15,000c = 15% of basis; construct work orders post fuel/wear via `postWorkOrderCosts`) and the avoided-loss channels (field access, drainage derate, NAV write-down), but no source-derived reconciliation proves profitability. This is a verdict limit, not a code defect.
- **Out of scope.** Barn/structure service (`structureProvidesService`, `barnCapacityLossHead`), storage spoilage (`failedStorageSpoilageFactor`), power (`powerAvailable`, `derivePowerAvailabilityFactor`) and security (`theftDeterrenceFactor`) were checked only for the ditch seams they gate, per the scope guardrail. The documented `barnCapacityLossHead` comment/implementation drift is a barn-domain item, not reported here.

Back to the [pack index](README.md).
