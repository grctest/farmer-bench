# 5. Targeted intervention

## Scope

`release_beneficials`, `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status`, pest thresholds/resistance, label checks, and normal crop work orders; prove paid controls change live damage/yield and that rejected treatments preserve a retry path.

Evidence class: **source-verified**. Runtime probe: **not performed**.

## Persona configuration

Seed `scenario-crops-only`, ruleset `standard`, opening scenario `crops-only-year`, horizon 365 days / 1,460 ticks. See [README.md](README.md).

## Evidence matrix

| Gate | Public tool / action (schema) | Registration & availability | Handler → mutation | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `release_beneficials` (`field_work`, phase `M/A/E`) | `fieldWorkToolEntries` order 24.6; required alternative `beneficialId/beneficial_id` | validates id, crop compatibility, active cap (6), cash; consumes `beneficial:*` lot if present; posts ledger; appends `field.beneficials` | none (persistence window checked on tick/scout) | active releases bounded; `isActiveBeneficialRelease` year+window; ids via `uniqueBeneficialReleaseId` | suppression factor, provenance id | debit `crop_protection`, credit `cash` (`acres × costCentsPerAcre`) | `src/farmbench/engine/beneficials.ts#releaseBeneficials` (129); `field-work.ts` line 1876 | source-verified |
| Exposed | `scout_wildlife` (`field_work`, phase `M/A/E`) | `wildlifeToolEntries` order 91.1 | `wildlifeObservation` (bounded noised pressure) → `recordWildlifeObservation`; charges scouting fee only when a record is written | none | `field.wildlife.observations` (≤12; 30-day freshness) | species pressure values, `seamActive`, `damageModelActivated` | debit `crop_protection`, credit `cash` | `src/farmbench/engine/wildlife.ts#recordWildlifeObservation` (862); `tools/registry/wildlife.ts` line 31 | source-verified |
| Exposed | `install_wildlife_control` (`field_work`, phase `M/A/E`) | order 91.2; `schemaWithExtraArgs` adds `advisoryOnly` | `installWildlifeControl`: unknown id, duplicate active, cap 4, cash; payback gate (`requireEconomicPayback` unless `advisoryOnly`); posts ledger; stores control | controls decay/expire (`controlEfficacy`); Night agronomy reads `wildlifeFieldFactor` | `field.wildlife.controls` (≤4) | net benefit, economic threshold, catalogue | debit `crop_protection`, credit `cash` | `src/farmbench/engine/wildlife.ts#installWildlifeControl` (752); `wildlife.ts` tool line 134 | source-verified |
| Exposed | `get_wildlife_status` (`field_work`, `*`, read) | order 91.3 | pure read | none | none | observed pressure + age + stale, `fieldDamageFactor`, recommendations, controls + efficacy | none | `tools/registry/wildlife.ts` line 183 | source-verified |
| Exposed | `spray_field` / `fertilise_field` / `harvest_field` derive via `createCropWorkOrder` | `fieldWorkToolEntries` 15.5/16/17 | `createSprayWorkOrder`: product/rate/changeover/expiry/inventory/label gates; `applySprayLabelChecks` records violations; `maybeActivateCropWorkOrder` | scheduler runs; completion settles residue, resistance, yield | `workOrders`, violations, spray rate year index | `LABEL_VIOLATION` blocking codes; non-blocking cuts recorded + warnings | inventory reserved/consumed; spray treatment charge | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (2005); `tools/work-order-label-checks.ts` line 193 | source-verified |
| Effective | beneficial suppression feeds yield | `fieldPestSuppression` / `cropRelevantBeneficialSuppression` passed into `fieldPestQuality` in both whole-field (agronomy ~1777) and zone (~2275) settlement paths | — | agronomy tick | `field.beneficials` active window | `beneficialReleases` + expiry alerts (`observe-alerts.ts` ~1383) | affects harvest yield | `src/farmbench/engine/beneficials.ts#beneficialFieldFactor` (412); `agronomy.ts#fieldPestQuality` (1047) | source-verified |
| Effective | wildlife damage feeds yield | `wildlifeFieldFactor` reads hidden pressure + controls; returns 1 when seam absent; capped at 0.18 | — | agronomy tick both field/zone paths | seam persists; hidden pressure authoritative | `wildlifeAlerts` + status; observation is advisory-only | affects harvest yield | `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` (595); `agronomy.ts` lines 1777, 2275 | source-verified |
| Executed | pest pressure and settlement | `advancePestPressure` called from agronomy (966); `pestSettlementEconomics` from harvest completion (1477) | — | agronomy + harvest | `PestPressure` basis points in state | `pestObservationAlerts` via observation | affects quality/yield | `src/farmbench/engine/pests.ts#advancePestPressure` (87), `#pestSettlementEconomics` (852) | source-verified |
| Observable / Recoverable | label/rejection non-destructive | `checkApplicationLabel` (538) returns `{allowed, reason}`; blocking set `BLOCKING_LABEL_REASONS`; `sprayThresholdBlock` refuses without a fresh matching-guild scouting read (`ENABLING_TOOL_REQUIRED`, `enablingTool:'scout_field'`) or below threshold | returns original `state` on rejection | — | nothing persisted on rejection | specific codes + `enablingTool` | no ledger movement on rejection | `tools/work-order-label-checks.ts` lines 283–318; `tools/registry/field-work-resistance.ts#sprayThresholdBlock` (118) | source-verified |
| Reachable | beneficial release | requires crop with a targeted guild; `beneficialTargetsCrop` refuses mismatch before ledger | — | — | — | `INCOMPATIBLE_BENEFICIAL` | — | `beneficials.ts#beneficialTargetsCrop` (448) | source-verified |
| Reachable | wildlife control | default `requireEconomicPayback:true`; with seam absent `targetObservedPressure` returns 0 → `treat=false` → `BELOW_ECONOMIC_THRESHOLD` (no enabling hint) | — | — | — | rejection lacks `enablingTool` | no ledger | `wildlife.ts#targetObservedPressure` (387), `#wildlifeTreatmentDecision` (434) | source-verified |
| Settled / Durable | cash & state | `postLedgerEntry` balanced; beneficial/wildlife records bounded; harvest applies suppression via quality | — | — | invariants bound release/control lists | `beneficialExpiryAlerts`, `wildlifeAlerts` | included in harvest value/NAV | `beneficials.ts#activeBeneficialReleaseView` (358) | source-verified |

## Trace

- **Beneficials.** `releaseBeneficials` requires an active crop with a targeted guild, active-release cap (6), cash, and optional lot consumption. `beneficialFieldFactor`/`cropRelevantBeneficialSuppression` feed `fieldPestQuality` in the agronomy tick (whole field and zone paths), so an active release really reduces pest quality loss. Observations expose `beneficialReleases` and summary caps. **Gap:** when a `beneficial:*` lot is present, the handler both decrements one "each" unit and charges the full `acres × costCentsPerAcre` cash fee (the catalog item is already priced per acre, unit "each"). See **PA6-05**.
- **Wildlife.** `scout_wildlife` activates the opt-in seam and writes bounded noisy sightings; `wildlifeFieldFactor` reads hidden pressure + active controls (returning 1 when the seam is absent) and is passed in both agronomy settlement paths. `install_wildlife_control` defaults to a payback gate, so with no prior sighting the purchase is refused `BELOW_ECONOMIC_THRESHOLD` and no `enablingTool` is returned. See **PA6-04**.
- **Pest thresholds / resistance.** `sprayThresholdBlock` refuses a spray with no fresh matching-guild scouting read (`ENABLING_TOOL_REQUIRED` + `SCOUT_REQUIRED` + `enablingTool: 'scout_field'`) or if the last read is below the economic threshold (`BELOW_ACTION_THRESHOLD`). The rejection returns the untouched state, so the agent can scout and retry. `advancePestPressure` and `pestSettlementEconomics` are wired to agronomy and harvest completion.
- **Labels.** `checkApplicationLabel` is the single legal gate; standard policy blocks `PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED` with `LABEL_VIOLATION`, records other cuts as violations, and yields specific codes. Rejections are non-destructive (`state` unchanged, no ledger post) and preserve the retry path.

## Stage verdict

**Partially functional.**

- Exposed / Reachable: beneficials and wildlife tools are exposed; beneficials are reachable; wildlife control is blocked without a prior scout and the rejection is not actionable (PA6-04).
- Executed / Effective: **yes** — beneficial and wildlife factors are live settlement inputs in the agronomy tick (not advisory helpers), and label gates reject non-destructively.
- Observable / Recoverable: mostly yes; wildlife rejection lacks `enablingTool`.
- Settled / Durable: yes — balanced ledger posts, bounded records, invariants.
- Repeatable: yes — releases/controls expire and re-buy.

### Related findings

- **PA6-04** (Medium): `install_wildlife_control` unreachable without a scout and returns a non-actionable rejection.
- **PA6-05** (Medium): `release_beneficials` double-charges when consuming a `beneficial:*` lot.
