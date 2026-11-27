# Findings and fixes — information-roi farmer

All findings **[source-verified]** with file/symbol and live-caller chain. No runtime probe (`bun` unavailable; provider authorization absent), so no cash/NAV diff is claimed.

## F1 — HIGH: `buy_sensor` and `subscribe` cannot be invoked through their generated schemas

`src/farmbench/tools/registry/info-economy.ts#buy_sensor:259` reads `sensorId`/`sensor`/`sensor_id` (line 267); `subscribe:407` reads `subscriptionId`/`subscription`/`subscription_id` (415-420). Both tools are in `infoEconomyToolEntries` (line 255) → `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:136`) → dispatcher. But `info-economy.ts` declares no `inputSchema`, so `registry.ts#fallbackInputSchema:256-268` builds a closed `additionalProperties: false` schema from `fallbackArgKeysFor`. Neither key family appears in `src/farmbench/tools/input-schema-fallbacks.ts` (`COMMON_TOOL_ARG_KEYS:678`, `TOOL_ARG_KEYS_BY_NAME:226`, `ALL_TOOL_ARG_KEYS:655`; direct search confirmed). Live chain: native tool schema → `validateToolArgs` → `VALIDATION_ERROR` before handler. The two purchases the A/B needs are uncallable.

**Fix:** add `buy_sensor: ['sensorId','sensor','sensor_id','quantity','fieldId']` and `subscribe: ['subscriptionId','subscription','subscription_id']` to `TOOL_ARG_KEYS_BY_NAME` in `input-schema-fallbacks.ts`.

## F2 — HIGH: `stripTrialEstimate` never reaches a decision or settlement

`src/farmbench/engine/strip-trials.ts#stripTrialEstimate:148` is called only by read handlers (`info-economy.ts:890,925`; `info-value.ts:105`). `settleStripTrialsNight:260` mirrors results into `state.stripTrials`, whose only other readers are the read tools and `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:74,220`. No plant/variety/input-rate/sale consumer exists. The trial result is advisory-only data, contrary to "convert paid information into better decisions".

**Fix:** add a consumer — e.g. `plant_field` accepts `trialId` and selects the trial's winning variety when `confidence === 'high'`, recording the basis on the work order so the choice is observable at settlement.

## F3 — MEDIUM: the paid tool and the gate's `enablingTool` have different names

`scout_field_visit` (`info-economy.ts:535`) is the purchase; the spray gate emits `enablingTool: 'scout_field'` (`src/farmbench/tools/registry/field-work-resistance.ts:93,128,142,156,209`), which is a separate tool registered at `src/farmbench/tools/registry/field-work.ts:356`. Both write `field.scoutingHistory`, so a purchase satisfies the gate, but the hint does not name the payable tool.

**Fix:** emit both tools in `enablingTool`/`redirect` (e.g. `enablingTool:'scout_field_visit'` when cash is available, `scout_field` for a free walk) so the A/B agent can choose knowingly.

## F4 — LOW: descriptive view omits costs and ROI

`get_value_of_information` (`src/farmbench/tools/registry/info-value.ts:68-122`) reports sensors, subscriptions, scouting precision, trial estimates and calibration but no `costCents`, `ownerHours` or realized ROI. It is correctly descriptive (suspected `infoValueToolEntries` seam confirmed), but cannot itself drive a spend comparison.

**Fix:** append published costs and `enablingTool` per portfolio row, or add a separate `get_information_roi` read that diffs a scripted A/B.

## Passing checks (source-verified)

- Real purchase tools debit cash and mutate state: `buy_sensor` (catalog + quantity + field validation, `info-economy.ts:265-314`), `subscribe` (`421-434`), `scout_field_visit` (569-616), `run_strip_trial` (719-874).
- `scoutingObservation` reaches a spray gate (`field-work-resistance.ts:119-132`), an alert (`pests.ts:352-385`) and settled efficacy (`crop-operations.ts:667-672`).
- `infoValueToolEntries` is descriptive only and imports the real purchase implementations via `implementedTool` (`info-value.ts:18-30`).
