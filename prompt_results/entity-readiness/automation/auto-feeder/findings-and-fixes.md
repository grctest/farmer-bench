# Findings and fixes — auto feeder (re-audit 2026-11-28)

Evidence: **source-verified** by direct reads; no runtime probe. Severity per prompt §6. Recent source change at end.

## AF-01 — Profile symbols moved to a leaf module (Low)

`AUTOMATION_ASSET_KINDS`/`AUTOMATION_ASSET_PROFILES` are defined in `src/farmbench/engine/automation-profiles.ts:13/:65` and re-exported by `automation-assets.ts:19-20`. All profile values match the brief (2,500,000¢ capital, 180,000¢/yr service, 3 kW, 1.5 h saved, 0.5 h still required, min scale 40, `ruleKind='auto_feeder'`).
- **Fix:** cite `automation-profiles.ts` as the owner in brief/docs.
- **Positive:** editing `powerKw`/`capitalCents` in the leaf changes purchase, load and status together. **Negative:** no stale mirror values remain in `automation-assets.ts`.

## AF-02 — "Test-only callers" claim is refuted (Medium)

`automationServiceObservation` (`automation-assets.ts:513`) and `automationAssetConditionAlerts` (`:566`) are called by `tools/registry/operations.ts:954-955` and `observe-views.ts:2954`; `lowGeneratorReserveAlert` (`power-system.ts:605`) is called by `observe-views.ts:2915`. All have live callers (verified current grep).
- **Fix:** correct the brief; no code change needed.
- **Positive:** status tools show due-service alerts. **Negative:** no phantom test-only count.

## AF-03 — `applied` flag counts no-op notes as applied (Medium)

`runNightAutomations` sets `applied: outcome.notes.length > 0` (`automation.ts:579`, `:623`), while `executeAutomationAsset` correctly computes `didWork` from a state change or non-no-op note (`:134-137`, using `NO_OP_EFFECT_CODES` at `:54-58`). A feeder with no feed emits `AUTOMATION_NO_FEED` yet can be logged as applied.
- **Fix:** return `didWork` from `executeAutomationAsset` and use it for `applied`; add `AUTOMATION_NO_FEED` to a reported `notApplied` reason.
- **Positive regression:** feeder with feed inventory → `applied:true`, inventory −2 kg/head (`AUTO_FEED_KG_PER_HEAD`).
- **Negative regression:** feeder with no feed → `applied:false`, reason `AUTOMATION_NO_FEED`, no wear/cash.

## AF-04 — Unbound feeder targets every herd (Medium)

`scopedHerds(state, linkedId)` with `linkedId === undefined` returns all herds (`automation-effects.ts:54-63`, `:61`), so an unbound `auto_feeder` draws 2 kg/head for every herd until inventory is exhausted.
- **Fix:** require `linkedId` for `auto_feeder` rules/purchases, or document farm-wide delivery explicitly and cap by available feed.
- **Positive:** bound feeder feeds only its herd. **Negative:** no feed inventory → no state change.

## Recent source change (not a resolved finding)

- `NO_OP_EFFECT_CODES` (`automation.ts:54-58`) gained `AUTOMATION_SECURITY_MONITORED` and `AUTOMATION_GENERATOR_READY` in commit `d65e9624` (2026-11-28). This tightens `didWork` but leaves `applied` unchanged, so AF-03 is still current. Source-verified; no runtime probe.

## Verified as current

- Purchase gates (`SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`), id `AUTO-ASSET-<n>`, single equipment/cash posting, condition wear/service, power gating and the 2 kg/head inventory draw are all live at source.
- `auto_feeder` is a member of `AUTOMATION_RULE_KINDS` (`advanced-systems-state.ts:373`), so `set_automation` can bind it.
