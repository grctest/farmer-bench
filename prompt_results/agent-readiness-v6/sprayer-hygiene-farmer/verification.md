# Verification — sprayer-hygiene farmer (36)

Seed/rulesetId/opening scenario: not re-probed. Horizon 365d. No tests/lint/scripts/provider run (hard constraints).

## Documents read (§1, selective offsets where noted)

- Prompt `prompts/scenario-prompts/36-sprayer-hygiene-farmer.md` (full).
- `README.md`, `CHANGELOG.md` (1-48).
- `lat.md/compliance-trade.md` (25-109: Documents/label constraints, Application label checks, Food safety, Sprayer hygiene and changeover), `lat.md/crop-operations.md` (109-119 Field spray efficacy), `lat.md/tools` plumbing/domains excerpts via audits 34–35 this session (work-order variants, schema fallbacks, result codes), `lat.md/community-welfare.md` (1-40 standing), `lat.md/finance.md`/`finance-night.md` (full via audit 34), `lat.md/weather.md`/`crops.md`/`precision-agronomy.md` headings via grep (Daily weather/Work windows; Crop development/Yield; Pest pressure) with source-level verification in weather.ts/crop-operations instead of prose — recorded here as selective reading per operator allowance.
- `lat.md/tool-catalog.md`: long-line grep limits as before; registry source used as authority.
- Prompt-named `agent-readiness.md`/`remediation-state.md`/`code-quality-improvements.md`/`navigation.md` absent from `lat.md/` (verified audit 34). `lat_locate` returned nothing — direct reads used.

## Source traced (exact symbols)

Registry/tools: `tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries` (all actions), `tools/registry/field-work.ts#spray_field` (drift gate, threshold gate, rate pre-check, duplicate guard), `tools/registry/field-work-resistance.ts#sprayThresholdBlock/#sprayResistanceDecision/#withRecordedSprayMode`, `tools/registry-work-orders.ts#createSprayWorkOrder/#createOperationWorkOrder/#maybeActivateCropWorkOrder/#activateCropWorkOrderCore`, `tools/work-order-label-checks.ts#applySprayLabelChecks/#checkZoneSprayBlocks/#checkStandardSprayBlocks/#BLOCKING_LABEL_REASONS/#STRICT_BLOCKING_LABEL_REASONS/#isBlockingLabelReason`, `tools/work-order-planning.ts#sprayLegalContextWithBuffer`, `tools/registry/observability.ts#get_spray_stop_status/#get_field_status`, `tools/registry/observe.ts#get_notices`.

Engine: `engine/sprayer-hygiene.ts` (PRODUCT_MODE, registerSprayer, recordSprayResidue, changeoverReason, sprayChangeoverRefusal, recordContamination, contaminationFactor, sprayResidueRefusal, cleanSprayer, drainSprayerForLayUp, disposeRinsate, notifyPollinators, inventoryPesticide, pollinatorNoticeActive, sprayEfficacyMultiplier, storageEfficacyFactor, sprayerHygieneAlerts, boomSpill*), `engine/crop-operations.ts#applySprayWorkOrder/#applySprayWorkOrderCore`, `engine/crop-completion.ts` (applySprayWorkOrder dispatch), `engine/agronomy-spray-efficacy.ts#sprayEfficacyForField`, `engine/application-constraints.ts#CROP_PROTECTION_LABELS/#protectionProductLabel/#checkApplicationLabel/#stageAllowed/#bufferMet/#reiUntilTickFromHours/#resistanceFactorAfterSpray/#RESISTANCE_SAME_MODE_TRIP/#sprayDriftDecision`, `engine/weather.ts#driftDepositionFactor`, `engine/community.ts#driftComplaintRisk/#recordDriftComplaint/#adjustNeighbourStanding`, `engine/crop-interventions.ts#applySprayDriftComplaints`, `engine/finance/compliance-night.ts#inspectionLotteryNight`, `engine/compliance.ts#recordViolation`, `engine/crop-completion-harvest.ts` PHI overlay, `engine/state/invariants-extra.ts#assertSprayerHygieneState`, catalog `products/crop_protection.json`.

Absence greps: `sprayResidueRefusal(` zero callers; `buyer_default`-style single-writer checks not applicable; `recordContamination/recordSprayResidue` callers in crop-operations only; `sprayThresholdBlock(` single call site in field-work.

## Limits

- Runtime booking/activation/completion, scheduler binding outcomes, and Night inspection draws not re-probed; dispatcher commit-on-rejection behaviour read in `dispatcher.ts#invokeToolCore` (audit 34).
- Provider-schema admission of the forgeable legal-context keys (`distanceToSensitiveM` etc.) not individually extracted from minified fallback JSON; L36-H4 rests on the engine function accepting caller numbers regardless of derived stamps.
- Lay-up drain caller traced via lat + definition grep; machinery-system call site not line-read this pass.
- No files modified outside `prompt_results/agent-readiness-v6/sprayer-hygiene-farmer/`.
