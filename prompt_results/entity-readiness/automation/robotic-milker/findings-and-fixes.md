# Findings and fixes — robotic milker (re-audit 2026-11-28)

Evidence: **source-verified** by direct reads; no runtime probe. Severity per prompt §6. Now-fixed item at end.

## RM-02 — Effect is stamp-only, not milk production (Medium)

`autoMilking` (`src/farmbench/engine/automation-effects.ts:215-247`) sets `missedMilkings: 0`, `lastMilkDay`, `lastMilkYear` and emits a note stating it creates no milk lot; the gated collect path remains the milk authority (`dairy-operations.ts:659-682`). The stamp is consumed by `advanceHerdForTick` (`livestock-tick.ts:809/:821/:1397`), so it is consequential but indirect.
- **Fix:** document the seam explicitly in the brief and status tool; do not claim the 18,000,000¢ asset produces saleable milk directly.
- **Positive:** Night stamp clears missed sessions, collect yields graded milk. **Negative:** no collect → no milk lot or cash despite an executed rule.

## RM-03 — `applied` flag counts no-op notes as applied (Medium)

`runNightAutomations` sets `applied: outcome.notes.length > 0` (`automation.ts:579`, `:623`); `executeAutomationAsset` already computes correct `didWork` (`:134-137`, using `NO_OP_EFFECT_CODES` at `:54-58`).
- **Fix:** propagate `didWork` into the execution log.
- **Positive:** milker with a dairy herd → applied true and stamp changed. **Negative:** no dairy herd → applied false, no wear.

## RM-04 — Profile symbol owner (Low)

`AUTOMATION_ASSET_KINDS`/`PROFILES` are defined in `engine/automation-profiles.ts:13/:65` and re-exported by `automation-assets.ts:19-20`. All values match the brief (18,000,000¢ capital, 900,000¢/yr, 6 kW, 4 h saved, 1.5 h required, min scale 40, `ruleKind='set_milking'`, target `dairy_cow`).
- **Fix:** cite the leaf owner.
- **Positive/negative:** editing leaf numbers changes purchase/load/status together; no stale mirror.

## RM-05 — "Test-only callers" claim refuted (Medium)

`automationServiceObservation`/`automationAssetConditionAlerts` have live callers in `tools/registry/operations.ts:954-955` and `engine/observe-views.ts:2954`; `lowGeneratorReserveAlert` in `observe-views.ts:2915`. No code change; doc correction only.
- **Positive:** status tools show due-service alerts. **Negative:** no phantom test-only count.

## Now-fixed / resolved (not current defect)

- **RM-01 (formerly High) — RESOLVED.** `AUTOMATION_RULE_KINDS` includes `'set_milking'` (`advanced-systems-state.ts:370-379`, item `:376`); `set_automation` validates against this list (`tools/registry/operations.ts:365`); `runNightAutomations` explicitly routes `set_milking` to the robotic-milker asset (`automation.ts:522-530`, `:586-587`). The brief's "advertised but unreachable" seam does **not** exist. Evidence: **source-verified** current read; prior dated claim is **committed-artifact**.
- `NO_OP_EFFECT_CODES` (`automation.ts:54-58`) gained `AUTOMATION_SECURITY_MONITORED`/`AUTOMATION_GENERATOR_READY` in commit `d65e9624` (2026-11-28), tightening `didWork` but leaving `applied` unchanged (RM-03 still current). Source-verified; no runtime probe.

## Verified as current

- Purchase gates, dairy-head scale filter, 6 kW power gate, condition wear/service and Night rule execution are all live at source.
- `assetForRule(state,'set_milking',herdId)` also serves as a dairy-parlor capacity lookup (`scheduler/capacity.ts:263`), as the brief notes.
