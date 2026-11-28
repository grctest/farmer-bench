# Findings and fixes — information-roi farmer

Re-run against current `src/`. All findings **[source-verified]** with file/symbol and live-caller chain. No `[runtime-probed]` evidence (bun unavailable; no provider authorization), so no cash/NAV diff is claimed. The stale `probes/` and `evidence/` artifacts from the earlier audit were removed rather than cited.

## F1 — HIGH: `stripTrialEstimate` never reaches a decision or settlement (residual)

`src/farmbench/engine/strip-trials.ts#stripTrialEstimate:148` is called only by read handlers (`src/farmbench/tools/registry/info-economy.ts:890,925`; `src/farmbench/tools/registry/info-value.ts:106`). `settleStripTrialsNight:260` mirrors results into `state.stripTrials` whose only other readers are those tools and `src/farmbench/engine/state/invariants-sensing-marketing-water.ts`. No plant/variety/input-rate/sale consumer exists — the paid estimate is advisory-only data. **[source-verified]**

**Fix:** add a consumer — e.g. `plant_field` accepts `trialId` and selects the trial's winning variety when `confidence === 'high'`, recording the basis on the work order so the choice is observable at settlement.

## F2 — MEDIUM: paid tool and gate's `enablingTool` have different names (residual)

`scout_field_visit` (`info-economy.ts:535`) is the purchase; the spray gate emits `enablingTool: 'scout_field'` (`src/farmbench/tools/registry/field-work-resistance.ts:93,128,142,156,209`), a separate free tool registered at `src/farmbench/tools/registry/field-work.ts`. Both write `field.scoutingHistory`, so a purchase satisfies the gate, but the hint does not name the payable tool. **[source-verified]**

**Fix:** emit both tools (`scout_field_visit` when cash is available, `scout_field` for a free walk) in `enablingTool`/`redirect`.

## F3 — LOW: descriptive view omits costs and ROI (residual)

`get_value_of_information` (`src/farmbench/tools/registry/info-value.ts:68-122`) reports sensors, subscriptions, scouting precision, trial estimates and calibration but no `costCents`, `ownerHours` or realized ROI. It is correctly descriptive (suspected `infoValueToolEntries` seam confirmed) but cannot drive a spend comparison. **[source-verified]**

**Fix:** append published costs and `enablingTool` per portfolio row, or add a `get_information_roi` read that diffs a scripted A/B.

## Now-fixed items

- **Prior F1 HIGH — `buy_sensor`/`subscribe` uncallable via generated schemas: FIXED.** `input-schema-fallbacks.json#tools.buy_sensor` now includes `sensorId`, `quantity`, `fieldId`/`field_id`; `#tools.subscribe` includes `subscriptionId`, `subscription`, `subscription_id`. Both are selected by `fallbackArgKeysFor` and admitted by validation. **[source-verified]**

## Passing checks

- Real purchase tools debit cash and mutate state (`info-economy.ts:265-314,421-434,541-616,719-874`). **[source-verified]**
- `scoutingObservation` reaches a spray gate (`field-work-resistance.ts:119-132`), a pest alert and settled efficacy (`crop-operations.ts`). **[source-verified]**
- `infoValueToolEntries` is descriptive only and imports real implementations via `implementedTool`. **[source-verified]**
