# Findings and fixes — auto feeder (rerun3 re-audit 2026-11-28)

Every current finding is **source-verified** by direct read; no runtime probe. Severity per prompt §6. Recent source change at end.

## AF-01 — Profile symbols moved to a leaf module (Low)

`AUTOMATION_ASSET_KINDS`/`AUTOMATION_ASSET_PROFILES` are defined in `src/farmbench/engine/automation-profiles.ts` and re-exported by `automation-assets.ts`. All values match the brief (2,500,000¢ capital, 180,000¢/yr service, 3 kW, 1.5 h saved, 0.5 h still required, min scale 40, `ruleKind='auto_feeder'`).
- **Fix:** cite `automation-profiles.ts` as the owner in brief/docs.
- **Positive:** editing `powerKw`/`capitalCents` in the leaf changes purchase, load and status together. **Negative:** no stale mirror values remain in `automation-assets.ts`.

## AF-02 — "Test-only callers" claim is refuted (Medium)

`automationServiceObservation` (`automation-assets.ts`) and `automationAssetConditionAlerts` are called live by `tools/registry/operations.ts#get_automation_status` and `engine/observe-views.ts`; `lowGeneratorReserveAlert` (`power-system.ts`) is called live by `get_power_status` and `observe-views.ts`. No code change; doc correction only.
- **Fix:** correct the brief; no phantom test-only count.
- **Positive:** status tools show due-service alerts. **Negative:** no phantom count.

## AF-03 — `applied` flag counts no-op notes as applied (Medium)

`runNightAutomations` sets `applied: outcome.notes.length > 0` (`automation.ts:579`, `:623`), while `executeAutomationAsset` correctly computes `didWork` from a state change or non-no-op note (`:134-137`, using `NO_OP_EFFECT_CODES` at `:54-60`). A feeder with no feed emits `AUTOMATION_NO_FEED` yet can be logged as applied.
- **Fix:** return `didWork` from `executeAutomationAsset` and use it for `applied`; add `AUTOMATION_NO_FEED` to a reported `notApplied` reason.
- **Positive:** feeder with feed → `applied:true`, inventory −2 kg/head (`AUTO_FEED_KG_PER_HEAD`).
- **Negative:** feeder with no feed → `applied:false`, reason `AUTOMATION_NO_FEED`, no wear/cash.

## AF-04 — Unbound feeder targets every herd (Medium)

`scopedHerds(state, linkedId)` with `linkedId === undefined` returns all herds (`automation-effects.ts:54-63`); `autoFeed` draws 2 kg/head from every herd. `buyAutomationAsset` permits an unbound asset, and `assetForRule` matches a rule with no `herdId`. The new `boundAssetIdsForRules` gate stops a completely unbound asset via `no_enabled_rule`, but a fed rule without a target still farm-feeds.
- **Fix:** require `linkedId` for `auto_feeder` rules/purchases, or document farm-wide delivery explicitly and cap by available feed.
- **Positive:** bound feeder feeds only its herd. **Negative:** no feed inventory → no state change.

## Recent source change (partial mitigation, not a resolved finding)

- `boundAssetIdsForRules` (`automation-assets.ts`) and its use in `automation.ts` asset loop: an unbound asset records `no_enabled_rule`. This narrows AF-04 but does not close it (rule-bound but targetless feeder still draws farm-wide).
- `NO_OP_EFFECT_CODES` (`automation.ts:54-60`) gained security/generator codes; `didWork` is correct but `applied` remains unchanged, so AF-03 is still current. **source-verified**; no runtime probe.

## Verified as current

- Purchase gates (`SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`), id `AUTO-ASSET-<n>`, single equipment/cash posting, condition wear/service, power gating and the 2 kg/head inventory draw are all live at source.
- `auto_feeder` is a member of `AUTOMATION_RULE_KINDS` (`state/advanced-systems-state.ts`), so `set_automation` can bind it.
