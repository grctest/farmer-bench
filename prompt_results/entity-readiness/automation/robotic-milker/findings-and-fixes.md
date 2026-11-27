# Findings and fixes — robotic milker

Evidence: source-verified; no runtime probe.

## RM-01 — `set_milking` rule-kind gap is stale (High)

`AUTOMATION_RULE_KINDS` includes `'set_milking'` (`src/farmbench/engine/state/advanced-systems-state.ts:370-377`, item `:376`). `set_automation` validates against this list (`tools/registry/operations.ts:365`), and `runNightAutomations` explicitly routes `set_milking` to the robotic-milker asset (`automation.ts:520-528`, `:584-585`). `lat.md/scheduler.md:61` and `lat.md/entity-readiness-implementation.md:31` agree. The brief's claimed "advertised but unreachable" seam does **not** exist.
- **Fix:** remove the false gap from the prompt/brief and any dependent report; assert in tests that `set_automation kind=set_milking` succeeds and binds a milker asset.
- **Positive regression:** `set_automation(kind:'set_milking', herdId)` with a purchased, serviced milker → Night execution record `asset_executed:robotic_milker`.
- **Negative regression:** no asset → `no_execution_seam` + `AUTOMATION_RULE_ADVISORY`, no state change.

## RM-02 — Effect is stamp-only, not milk production (Medium)

`autoMilking` (`src/farmbench/engine/automation-effects.ts:215-247`) sets `missedMilkings:0`, `lastMilkDay`, `lastMilkYear` and emits a note stating it creates no milk lot; the gated collect path remains the milk authority (`dairy-operations.ts:659-682`). The stamp is consumed by `advanceHerdForTick` (`livestock-tick.ts:809/:821/:1397`), so it is consequential but indirect.
- **Fix:** document the seam explicitly in the brief and status tool; do not claim the 18,000,000¢ asset produces saleable milk directly.
- **Positive:** Night stamp clears missed sessions, collect yields graded milk. **Negative:** no collect → no milk lot or cash despite an executed rule.

## RM-03 — `applied` flag counts no-op notes as applied (Medium)

`runNightAutomations` sets `applied: outcome.notes.length > 0` (`automation.ts:577`, `:621`); `executeAutomationAsset` already computes correct `didWork` (`:132-135`).
- **Fix:** propagate `didWork` into the execution log. Positive: milker with a dairy herd → applied true and stamp changed. Negative: no dairy herd → applied false, no wear.

## RM-04 — Profile symbol owner (Low)

`AUTOMATION_ASSET_KINDS`/`PROFILES` are defined in `engine/automation-profiles.ts:13/:65` and re-exported by `automation-assets.ts:19-20`. Cite the leaf owner.

## RM-05 — "Test-only callers" claim refuted (Medium)

`automationServiceObservation`/`automationAssetConditionAlerts` have live callers in `tools/registry/operations.ts:954-955` and `engine/observe-views.ts:2905`; `lowGeneratorReserveAlert` in `observe-views.ts:2866`. No code change; doc correction only.

## Verified as current

- Purchase gates, dairy-head scale filter, 6 kW power gate, condition wear/service and Night rule execution are all live at source.
- `assetForRule(state,'set_milking',herdId)` also serves as a dairy-parlor capacity lookup (`scheduler/capacity.ts:263`), as the brief notes.
