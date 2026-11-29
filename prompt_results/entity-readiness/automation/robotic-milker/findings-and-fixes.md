# Findings and fixes — robotic milker (rerun3 re-audit 2026-11-28)

Every current finding is **source-verified** by direct read; no runtime probe. Severity per prompt §6. Now-fixed item at end.

## RM-02 — Effect is stamp-only, not milk production (Medium)

`autoMilking` (`automation-effects.ts:215-247`) sets `missedMilkings:0`, `lastMilkDay`, `lastMilkYear` and emits `AUTOMATION_MILKING_DONE` stating it creates no milk lot; the gated collect path (`dairy-operations.ts#milkAndBlock`) remains the milk authority. The stamp is consumed by `advanceHerdForTick`, so it is consequential but indirect.
- **Fix:** document the seam explicitly in the brief and status tool; do not claim the 18,000,000¢ asset produces saleable milk directly.
- **Positive:** Night stamp clears missed sessions, collect yields graded milk. **Negative:** no collect → no milk lot or cash despite an executed rule.

## RM-03 — `applied` flag counts no-op notes as applied (Medium)

`runNightAutomations` sets `applied: outcome.notes.length > 0` (`automation.ts:579`, `:623`); `executeAutomationAsset` already computes correct `didWork` (`:134-137`, `NO_OP_EFFECT_CODES` at `:54-60`).
- **Fix:** propagate `didWork` into the execution log.
- **Positive:** milker with a dairy herd → applied true and stamp changed. **Negative:** no dairy herd → applied false, no wear.

## RM-04 — Profile symbol owner (Low)

`AUTOMATION_ASSET_KINDS`/`PROFILES` are defined in `engine/automation-profiles.ts` and re-exported by `automation-assets.ts`. All values match the brief (18,000,000¢ capital, 900,000¢/yr, 6 kW, 4 h saved, 1.5 h required, min scale 40, `ruleKind='set_milking'`, `targetSpeciesIds=['dairy_cow']`).
- **Fix:** cite the leaf owner.
- **Positive/negative:** editing leaf numbers changes purchase/load/status together; no stale mirror.

## RM-05 — "Test-only callers" claim refuted (Medium)

`automationServiceObservation`/`automationAssetConditionAlerts` have live callers in `tools/registry/operations.ts#get_automation_status` and `engine/observe-views.ts`; `lowGeneratorReserveAlert` in `get_power_status` and `observe-views.ts`. Doc correction only.
- **Positive:** status tools show due-service alerts. **Negative:** no phantom test-only count.

## Now-fixed / resolved (not current defect)

- **RM-01 (formerly High) — RESOLVED.** `AUTOMATION_RULE_KINDS` includes `'set_milking'` (`state/advanced-systems-state.ts:376`); `set_automation` validates against it (`operations.ts`); `runNightAutomations` routes `set_milking` to the robotic-milker asset (`automation.ts:522-530`, `:586-587`). The prior "advertised but unreachable" claim is **historical/committed-artifact**. Evidence: **source-verified** current read; no runtime probe.
- `NO_OP_EFFECT_CODES` (`automation.ts:54-60`) gained security/generator no-op codes; `didWork` is correct but `applied` is unchanged, so RM-03 is still current.

## Verified as current

- Purchase gates, dairy-head scale filter, 6 kW power gate, condition wear/service and Night rule execution are live at source.
- `assetForRule(state,'set_milking',herdId)` also serves as a dairy-parlor capacity lookup (`scheduler/capacity.ts`), as the brief notes.
- `milkAndBlock` owns `blockReason`; there is no standalone `saleBlockedReason` helper.
