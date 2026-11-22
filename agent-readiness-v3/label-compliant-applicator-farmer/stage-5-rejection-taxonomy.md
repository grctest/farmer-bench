# Stage 5 - Rejection taxonomy: blocking vs non-blocking reasons and their handling paths

## Intended behavior

`lat.md/tool-domains#Result codes` says tool results use one canonical error vocabulary, `toolStatusForCode` derives `ok`/`queued`/`partial`/`rejected`/`error`, and `lat.md/error-model#Tool result codes` says domain rejections map to `rejected` via `DOMAIN_REJECTION_CODES`. `lat.md/tool-domains#Work-order tools` pins the label rejection taxonomy to `BLOCKING_LABEL_REASONS` and `isBlockingLabelReason`.

## What works now

- Structured `LABEL_VIOLATION` rejections exist on the zoned realism path, carrying `blocks: [{zoneId, reason}]` (`src/farmbench/tools/registry-work-orders.ts:1068-1077`); the code is in the canonical result-code set and maps to a rejected status.
- Other spray booking refusals are genuinely coded and give enabling fixes: `BELOW_ACTION_THRESHOLD` names `scout_field` (`src/farmbench/tools/registry/field-work.ts:107-118`), `RESISTANCE_LIMIT` names `scout_field` (`:122-131`), `UNCLEANED_CHANGEOVER` from `changeoverReason` can be overridden with `uncleanOverride` (`registry-work-orders.ts:904-912`), `EXPIRED_STOCK` names `expiredStockOverride` (`:1014-1027`), plus `UNKNOWN_FIELD`, `UNKNOWN_ID`, `INSUFFICIENT_INVENTORY`, `SPRAYER_SETUP_OUT_OF_BOUNDS`, `TANK_MIX_TOO_LARGE`, and `TANK_MIX_INCOMPATIBLE`.
- REI is a real *blocking* result at activation: `SAFETY_BLOCK` with `untilTick` and a logged supervisor override path (`src/farmbench/tools/registry-work-order-activation.ts:383-412`).
- `violationKindForLabelReason` (`src/farmbench/tools/work-order-label-checks.ts:18-47`) maps most cuts to a priced `ViolationKind`; reasons with no fine mapping (PHI, REI, STAGE_WINDOW, CROP_UNLABELED) are simply skipped.

## What is broken or missing now

- The whole-field label path has **no rejection taxonomy at all**: every cut is flattened into free-form warning strings such as `"over_rate:5L/ac"` and `"rainfast_not_met"` inside `data.warnings` (`src/farmbench/tools/work-order-label-checks.ts:49-81,177-187`). There is no code, no `LabelCheck` object, no `enablingTool`, and nothing for the dispatcher's `toolStatusForCode` to mark as rejected. The seed-1 probe got `OK` with warnings at 2x the label rate.
- `first.allowed === false` never produces `LABEL_VIOLATION` on that path (`work-order-label-checks.ts:166-174`), so the canonical code is only reachable through zones.
- Four legitimate label cuts have no `ViolationKind` and therefore vanish from both blocking and priced paths: PHI, REI, STAGE_WINDOW, CROP_UNLABELED (default `undefined` at `:44-45`). `CROP_UNLABELED` is especially important to a label lawyer - spraying `fungicide-blight` (potato-only) on corn records nothing.
- The spurious PLANT_BACK case is a taxonomy defect: a never-cropped field has `plantBackElapsedDays === undefined`, which `plantBackMet` treats as a violation (`application-constraints.ts:255-264`), so the whole-field path logs `spray_plant_back` for a legal first spray. The zone path already treats unknown elapsed time as unevaluable (`work-order-label-checks.ts:330,368`).
- `get_document` returns a stub string rather than label text (stage 2), so an agent cannot look up what a warning code means through the tool surface.

## Exact fixes

1. Change `applySprayLabelChecks` to return `{state, warnings, checks: readonly LabelCheck[]}` and have `createSprayWorkOrder` emit `data.violations: [{reason, code, detail, enablingTool, blocking}]` for every cut, with `enablingTool` per reason (e.g. `wait_for_rainfast_hours`, `buy_certification`, `use_labelled_crop`, `reduce_rate_to_max`).
2. Extend `violationKindForLabelReason` with explicit kinds or a `priced: false` marker for PHI/REI/STAGE_WINDOW/CROP_UNLABELED so they are never silently dropped.
3. Make `plantBackMet` return true when the label has a plant-back interval but no previous crop exists (pass a `previousCrop` flag through `ApplicationConditions`), matching the zone-path guard.
4. Register/return the structured violations in `ToolInvocationResult` so `canonicalToolCode` maps them through `DOMAIN_REJECTION_CODES` when `enforceLabel` is on (stage 3 fix), and update `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES` if `LABEL_VIOLATION` is not already a member.
5. Add a doc section in `lat.md/tool-domains#Work-order tools` that distinguishes *blocking* label cuts from *priced* ones in the default ruleset, so future agents do not assume symmetry.
