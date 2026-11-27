# Findings and fixes — auto feeder

Evidence: source-verified; no runtime probe.

## AF-01 — Profile symbols moved to a leaf module (Low)

`AUTOMATION_ASSET_KINDS`/`AUTOMATION_ASSET_PROFILES` are defined in `src/farmbench/engine/automation-profiles.ts:13/:65` and re-exported by `automation-assets.ts:19-20`. All profile values match the brief.
- **Fix:** cite `automation-profiles.ts` as the owner in the brief and docs. Positive/negative: editing `powerKw`/`capitalCents` in the leaf changes purchase, load and status together.

## AF-02 — "Test-only callers" claim is refuted (Medium)

`automationServiceObservation` (`automation-assets.ts:513`) and `automationAssetConditionAlerts` (`:566`) are called by `tools/registry/operations.ts:954-955` and `observe-views.ts:2905`; `lowGeneratorReserveAlert` (`power-system.ts:605`) is called by `observe-views.ts:2866`.
- **Fix:** correct the brief; no code change needed. Positive/negative: status tools show due-service alerts; no phantom test-only count.

## AF-03 — `applied` flag counts no-op notes as applied (Medium)

`runNightAutomations` sets `applied: outcome.notes.length > 0` (`automation.ts:577`, `:621`), while `executeAutomationAsset` correctly computes `didWork` from state change or non-no-op note (`:132-135`). A feeder with no feed emits `AUTOMATION_NO_FEED` yet can be logged as applied.
- **Fix:** return `didWork` from `executeAutomationAsset` and use it for `applied`; add `AUTOMATION_NO_FEED` to a reported `notApplied` reason.
- **Positive regression:** feeder with feed inventory → `applied:true`, inventory −2 kg/head.
- **Negative regression:** feeder with no feed → `applied:false`, reason `AUTOMATION_NO_FEED`, no wear/cash.

## AF-04 — Unbound feeder targets every herd (Medium)

`scopedHerds(state, linkedId)` with `linkedId===undefined` returns all herds (`automation-effects.ts:54-63`), so an unbound `auto_feeder` draws 2 kg/head for every herd until inventory is exhausted.
- **Fix:** require `linkedId` for `auto_feeder` rules/purchases, or document farm-wide delivery explicitly and cap by available feed.
- **Positive:** bound feeder feeds only its herd. **Negative:** no feed inventory → no state change.

## Verified as current

- Purchase gates, id `AUTO-ASSET-<n>`, single equipment/cash posting, condition wear/service, power gating and 2 kg/head inventory draw are all live at source.
- `auto_feeder` is a member of `AUTOMATION_RULE_KINDS` (`advanced-systems-state.ts:373`), so it is reachable through `set_automation`.
