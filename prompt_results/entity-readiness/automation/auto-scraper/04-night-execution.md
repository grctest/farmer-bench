# Stage 4: Night execution and the advisory trap

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed).

Declared replay context (not executed): seed `auto-scraper-audit-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Night execution is driven by the registered rule and asset tools; the execution log and notices are agent-visible. |
| Reachable | PASS | The scheduler calls `runNightAutomations` on every Night tick (`scheduler/index.ts` 2307-2314). |
| Executed | PASS | A serviced, powered, bound `auto_scraper` reaches `applyAutomationEffect` and wears one condition point. |
| Effective | PARTIAL | The effect is real (stage 5), but a worn asset's advisory misdirects (AS-F04) and a rule can silently rebind to a different asset kind (AS-F07). |
| Observable and recoverable | PARTIAL | Execution entries report applied/reason and the desk publishes the log, but per-asset `lastRun` never matches a rule-driven execution (AS-F08). |
| Settled and durable | PASS | `lastAutomationNight` persists, condition persists, notices are unique-id stamped. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run was executed. |

## Trace

| Field | Value |
|---|---|
| Public tool / action | No new tool; driven by `set_automation` + `buy_automation`. |
| Registration / availability | Scheduler tick system `scheduler`; Night phase only for this pass. |
| Night caller | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem.run` lines 2307-2314 calls `runNightAutomations(state, completedClock, seed)` when the completed phase is `night`. |
| Entry point | `src/farmbench/engine/automation.ts#runNightAutomations` (547-876), default seed `'farmbench'` (550). |
| Rule loop | 564-803. For non-irrigation kinds, `assetForRule(next, rule.kind, rule.herdId ?? rule.fieldId, rule.assetId)` (743-748); undefined -> `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` notice (749-766); power gate (768-783); one execution per asset per Night via `wornAssets` (784-802). |
| Power gate | `!powerAvailable(next) || !automationLoadWithinBackup(next)` -> `power_unavailable` + `POWER_UNAVAILABLE` notice. |
| Asset loop | 807-845. Assets bound by an enabled rule but not yet executed run once; unbound assets record `no_enabled_rule`; unpowered assets record `power_unavailable`. |
| Engine mutation | `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` (1002-1049) -> `autoScraping` (409-521); wear through `automation-assets.ts#useAutomationAsset` (247-270). |
| Persisted state / invariants | `extendedSystems.lastAutomationNight` (declared at `automation.ts` 57-65; validated by `invariants-extra.ts#assertAutomationAndAnimalSeams` 2910-2954); asset condition; manure storage mass ledger (`manure-invariants.ts#assertManureStorageMassConservation`). |
| Observation / alert | Execution notices `AUTOMATION_EXECUTED` from the scheduler (2316-2339); `get_power_status.lastNightExecutions` (`operations.ts` 1028-1029); desk `lastNight` and per-asset `lastRun` (`observe-views.ts` 2751-2774). |
| Evidence class | source-verified. |

## Entity-specific checks

- The advisory trap is real: an enabled `overnight_work_continuation` rule with no serviced asset produces only a notice and an execution entry with `applied: false`; it is not counted as work.
- **The 0.6 statement:** the brief describes "manure multiplied by 0.6 at the scraping seam". Current source does not multiply in place; `autoScraping` removes `AUTO_SCRAPER_CLEARED_SHARE = 0.4` (the complement of 0.6) and credits the same kilograms to storage and to the mass ledger (`automation-effects.ts` 410, 452-469, 497-510). Nothing is destroyed. This is the post-remediation behaviour and is confirmed by the committed test `tests/unit/engine/automation-effects-model.test.ts` (100 kg -> 60 kg herd + 40 kg storage, `filledKg` 40).
- A no-op note (for example `AUTOMATION_NO_MANURE_STORAGE`) does not wear the asset: `didWork` is false when the state reference is unchanged and every note code is in `NO_OP_EFFECT_CODES` (`automation.ts` 151-164, 249-260).
- Control Night: with no automation assets, no power seam, no drainage fields, no waste seam and no infrastructure assets, each pass early-returns and the returned state is the input state. This is a source argument, not a run.
- `wornAssets` prevents a second execution (and a second wear) when several rules resolve to the same asset.

## Findings

- [AS-F04](findings-and-fixes.md#as-f04-medium-worn-out-advisory-names-buy_automation) - worn-out advisory names the wrong tool.
- [AS-F07](findings-and-fixes.md#as-f07-medium-shared-rule-kind-can-silently-rebind-to-another-asset) - silent rebinding across asset kinds.
- [AS-F08](findings-and-fixes.md#as-f08-medium-per-asset-lastrun-never-shows-a-rule-driven-execution) - desk `lastRun` only matches `asset:<id>` entries, which the rule path never writes.

Back to the [pack index](README.md).
