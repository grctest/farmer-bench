# Stage 5 — Economic threshold and treatment

**Result: fully functional.** Evidence class: **source-verified**. No runtime probe.

## Gate matrix

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | `spray_field` registered once with closed schema admitting `field_id/fieldId`, `product_id/productId`, `rate_l_ac/rateLPerAc/rateLPerAcre`, `strict*`, zone keys, and label/ticket keys. |
| Reachable | Pass | Phase `M/A/E`; no domain prerequisite; fresh scouting is an explicit enabling gate with a recovery tool. |
| Executed | Pass | Dispatcher → `spray_field.invoke` → `createSprayWorkOrder` → scheduler activation → `applySprayWorkOrder`. |
| Effective | Pass | Charges 4,200¢/acre from the resolved profile via `pestTreatmentChargeCents`; label/PHI/REI/buffer gates refuse or price violations; resistance and under-dosing stamps land on the work order. |
| Observable/recoverable | Pass | Specific codes (`SCOUT_REQUIRED`, `BELOW_ACTION_THRESHOLD`, `LABEL_RATE_EXCEEDED`, `DUPLICATE_SPRAY`, `LABEL_VIOLATION`, `QUEUED`, `INCOMPATIBLE_TANK_MIX`, `SPRAYER_SETUP_OUT_OF_BOUNDS`) each carry `enablingTool`. |
| Settled/durable | Pass | Charge posted once via order-id tag dedupe at completion (`withWeedOrderTags`, `ledgerRecordsWeedOrder`). |
| Repeatable/economical | Pass | Cost/efficacy are profile-derived; no caller override reaches the ledger. |

## Evidence matrix

| Claim | Exact symbol / location | Evidence class |
|---|---|---|
| Economic threshold formula is live | `pests.ts#economicThresholdPressure` (`:1124–1161`): `clamp(cost / (cropValue * maxLoss * efficacy), 0, 1)`; live callers `#pestTreatmentDecision:1098` and `wildlife.ts#economicThresholdForSpecies:328` → `#wildlifeFieldFactor:522` (vertebrate pressure floor) | source-verified |
| Treatment decision uses profile values, no production override | `pests.ts#pestTreatmentDecision` (`:1065–1121`) accepts optional `treatmentCostCentsPerAcre`/`efficacy`, but production callers `field-work-advisory.ts#176`, `info-economy.ts#744`, `pests.ts#785` pass neither | source-verified |
| Spray schema admits every handler alias | `input-schema-fallbacks.json#tools.spray_field` + `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` merge (`SPRAY_HANDLER_ARG_KEYS:234`) + `fallbackArgKeysFor:1401`; `registry/schema-extras.ts#schemaWithExtraArgs:17` builds the closed schema | source-verified |
| Scouting freshness / threshold gate | `field-work-resistance.ts#sprayThresholdBlock` (`:118–270`): `SCOUT_REQUIRED` (`:165`), stale 45 days (`:180`), `BELOW_ACTION_THRESHOLD` (`:195`, `:209`), `RESISTANCE_LIMIT` (`:256`); guild matching at `:104–151` requires focus `pest` for a fungicide, which `scout_field` writes for a disease profile (`field-work.ts#920`) | source-verified |
| Rate above label refused | `field-work.ts#424–439`: `labelRateExceeded` → `LABEL_RATE_EXCEEDED` with `maxRateLPerAcre` | source-verified |
| Duplicate pass refused | `field-work.ts#440–460`: `duplicateSprayForField` (7-day window, `application-constraints.ts#1140`) → `DUPLICATE_SPRAY` | source-verified |
| PHI/REI/plant-back/buffer hard gates | `registry-work-orders.ts#createSprayWorkOrder:2204–2252` `sprayLegalContextWithBuffer` + `checkStandardSprayBlocks`/`checkZoneSprayBlocks` → `LABEL_VIOLATION`; `work-order-label-checks.ts#applySprayLabelChecks:64` records non-blocking cuts | source-verified |
| 4,200¢/acre charged from profile | `agronomy.ts#weedCompletionCharges:776–842` resolves guild `'disease'` via `pestGuildForProduct` (`pests.ts#572`), then `treatmentProfileForGuild` (`pests.ts#586`) → `potato_late_blight`, then `pestTreatmentChargeCents(profile, acres)` (`pests.ts#295`); posted at `:2213–2237` | source-verified |
| Caller cannot forge efficacy/cost in schema | `REJECTED_PRICE_ARG_KEYS` / `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts#752`, `#1199`) contain no `efficacy`/`costCents` for `spray_field`; handler reads only product/rate/acres | source-verified |

## Complete trace

- **Public tool / action and schema:** `spray_field`, `action:'spray'`, `phase:'M/A/E'`, `domain:'field_work'`, description at `field-work.ts#375` documents product/rate, certification, label gates, scouting/ threshold gate, setup and strict mode. `inputSchema = schemaWithExtraArgs('spray_field','field_work',ZONE_SCOPE_PROPERTIES)` (`:377`).
- **Registration and availability predicate:** single entry in `TOOL_REGISTRY`; `isAgentAdmitted` (no placeholder flag); `availableToolsForState` applies phase only. `createSprayWorkOrder` is reachable only through this handler (plus contractor paths that carry `spray_field` effect data).
- **Handler / engine mutation:** `spray_field.invoke` (`:382`) checks `closedWindowBlock`, drift (`sprayDriftDecision`), `sprayThresholdBlock`, label rate, duplicate spray, then `createSprayWorkOrder` and `withRecordedSprayMode` (stores `modeOfAction` for resistance). `createSprayWorkOrder` validates product category/unit, rate, growth stage vs current stand, sprayer changeover, zone acres, setup bounds, tank mix, inventory (insufficient → `QUEUED` with `order_input`), expired stock, legal blocks, then creates the operation work order with `effectData.kind:'spray_field'`.
- **Scheduler/Night caller:** `activate_work_order` binds machine/operator; `scheduler/index.ts`/`work-orders.ts` progress orders; `crop-completion.ts#applyCropWorkOrderCompletion` → `applySprayWorkOrder` (`crop-completion.ts#1767`, `crop-operations.ts#1339`) consumes inventory and stamps residue; `agronomy.ts#weedCompletionCharges` posts the charge at Night completion.
- **Persisted state / invariants:** work order `effectData` holds product id, rate, growth stage at application, mode of action, ticket/setup flags; charge dedupe tag `weed-pass-order:<orderId>` (`agronomy.ts#740`); `assertStateInvariants` validates work orders and ledger balance (`state/invariants.ts#127`, `#invariants-foundation.ts#838`).
- **Observation / alert:** `pest:threshold:<field>:<profile>` alert names `spray_field` (`pests.ts#791–797`); `crop:spray_window:potato:<field>` alert (`pests.ts#1439`); work-order alerts name `activate_work_order`; `field-work.ts#990` publishes `resistanceVisiblePressure`; `get_crop_protection_label` read tool publishes the label table.
- **Ledger / NAV settlement:** `settleAgronomyCharges` posts `crop_protection` debit / `cash` credit once per completed order; `finance.cashCents` is recomputed from ledger (`agronomy.ts#2231–2237`); NAV cash and inventory reflect the spray.
- **Exact source symbols:** `pests.ts#economicThresholdPressure`, `#pestTreatmentDecision`, `#pestTreatmentChargeCents`, `#treatmentProfileForGuild`, `#pestGuildForProduct`; `field-work.ts#spray_field`; `field-work-resistance.ts#sprayThresholdBlock`; `registry-work-orders.ts#createSprayWorkOrder`; `agronomy.ts#weedCompletionCharges`; `application-constraints.ts#LABEL_RATE_EXCEEDED`, `#DUPLICATE_SPRAY`, `#RESISTANCE_SAME_MODE_TRIP`.

## Resolved since prior audit

Prior report asserted "4,200c/ac from the profile" without showing the resolver. Current source shows the chain `productId → pestGuildForProduct('fungicide-*') → disease → treatmentProfileForGuild(potato, disease, settledProfileId) → PEST_PROFILES.potato_late_blight (4,200)`, so a settled blight profile cannot be repriced by a different potato disease.

## Findings

None for this stage. The alert-vs-settlement crop-value caveat is recorded (not ranked) in `findings-and-fixes.md`; it affects the advisory threshold displayed, not the charge or the gates.
