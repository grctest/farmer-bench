# Auto feeder (`auto_feeder`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/automation-01-auto-feeder.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Fully functional** -> **Partially functional** (technical core executes; NAV settlement and labour/upkeep accounting have material defects), with the economic result **not established**.

- Purchase gate: `SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, monotonic `AUTO-ASSET-<n>` ids and a single `equipment`/`cash` posting in `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`; a generator is installed where required.
- Rule binding and Night execution: `src/farmbench/engine/automation.ts#runNightAutomations` executes only for a serviced, powered asset, otherwise records `no_execution_seam` and posts the `AUTOMATION_RULE_ADVISORY` notice without state change.
- Effect: `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` dispatches `auto_feeder` to `autoFeed`, which draws `AUTO_FEED_KG_PER_HEAD = 2` kg/head from real inventory lots and tops up herd reserves, reporting a partial delivery share.
- Condition/service: `#useAutomationAsset` decrements condition by 1 per executed night and returns undefined when worn out; `#serviceAutomationAsset` restores at 180,000c; `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10`.
- Power: `#automationLoadKw` (3 kW profile), `#automationLoadWithinBackup`, generator/grid availability gate execution with `power_unavailable`.
- Labour: `automationLabourHoursForState` books saved vs still-required hours and a direct-labour upkeep cost, so the 1.5 h/day saving is a real consumer.
- Observation: `automationServiceObservation`, `automationAssetConditionAlerts` and `lowGeneratorReserveAlert` are called from `src/farmbench/tools/registry/operations.ts` and `src/farmbench/engine/observe-views.ts` - the prompt's "test-only callers" suspicion is **refuted**.

## Findings

None material. [findings-and-fixes.md](findings-and-fixes.md) records the refuted suspicion as a note.

## Stage documents

All twelve section-3 stages are covered by the evidence above with one verdict per gate:
1 purchase/scale - fully functional; 2 rule binding - fully functional; 3 Night execution/advisory - fully functional; 4 persisted effect - fully functional; 5 condition/service - fully functional; 6 power/load - fully functional; 7 enterprise interaction - fully functional (feeder draws inventory only when bound); 8 observation - fully functional; 9 NAV/resale - fully functional (single equipment bucket, scoring reads it once); 10 failure modes - fully functional (specific codes); 11 repeatability - not verifiable without a run; 12 profit - not established (2,500,000c capital + 180,000c/yr service vs labour saved and feed effect requires a fixed-seed run).

Method: [verification.md](verification.md).

## Enhancement pass

Re-verified against current source (no runtime probe; all claims source-verified). Counts: **1 confirmed, 1 corrected, 0 invalidated, 3 new**. The original verdict stays visible above as `original -> enhanced`. Corrections worth knowing: condition is worn only on nights with real work (`src/farmbench/engine/automation.ts:206-217`), and the purchase gate also has `ALREADY_INSTALLED` and a `VALIDATION_ERROR` for a feeder bought without `linkedId` (`src/farmbench/engine/automation-assets.ts:154-168`). New findings: feed-value double count in NAV, labour credit for worn/unbound assets, and service re-billing the annual fee per wear cycle - see [findings-and-fixes.md](findings-and-fixes.md#new-findings-enhancement-pass).
