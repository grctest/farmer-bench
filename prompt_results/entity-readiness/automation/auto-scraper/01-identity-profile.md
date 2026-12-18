# Stage 1: Identity and profile

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed).

Declared replay context (not executed): seed `auto-scraper-audit-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `auto_scraper` is one of nine kinds in `AUTOMATION_ASSET_KINDS` and has exactly one profile row; the profile is re-exported through `automation-assets.ts`. |
| Reachable | PASS | The status and purchase tools are registered in the `operations` domain with no `available` predicate or prerequisite domain; `farm` is always an active domain. |
| Executed | PASS | `scaleFor`, `buyAutomationAsset`, `assetForRule` and `applyAutomationEffect` all dispatch on the same kind string. |
| Effective | PASS | Profile numbers drive purchase cost, maintenance, power load and labour; nothing in the purchase path accepts a caller number. |
| Observable and recoverable | PASS | `get_automation_status` publishes every asset with condition, service-due state, enabling tool, service quote and total load, plus `profiles`, `service` and `conditionAlerts`. |
| Settled and durable | PASS | Asset records persist on `extendedSystems.automationAssets.assets` and are validated by `assertLeverageState`. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run was executed. |

## Trace

| Field | Value |
|---|---|
| Public surface | `get_automation_status` (read, phase `*`, order 78); `buy_automation` (mutation, `M/A/E`, order 76); `set_automation` (mutation, `M/A/E`, order 59.5); `service_automation` (`M/A/E`, order 77); `sell_automation` (`M/A/E`, order 76.5). |
| Registration | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` entries at lines 417, 703, 766, 817, 875; `availableToolsForState` applies no tool-specific predicate. |
| Identity constant | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_KINDS` (line 9); profile at `#AUTOMATION_ASSET_PROFILES` lines 84-94. |
| Engine symbols | `src/farmbench/engine/automation-assets.ts#AUTOMATION_ASSET_PROFILES` (re-export), `#MAX_AUTOMATION_ASSETS` (line 58), `#scaleFor` (78-108), `#scaleForAsset` (116-138), `#automationServiceObservation` (647-689), `#automationAssetConditionAlerts` (766-793). |
| Handler | `operations.ts#get_automation_status.invoke` lines 884-928. |
| Persisted state | `src/farmbench/engine/automation-assets.ts#AutomationAssetState` (36-50) on `ExtendedSystemsState.automationAssets`; validated by `src/farmbench/engine/state/invariants-extra.ts#assertLeverageState` (351-366) from the invariant hub. |
| Ledger / NAV | Capital posts once at purchase (stage 2); the NAV read is `src/farmbench/engine/scoring.ts#automationCapitalCents` (349-359) through the `automationAssets` bucket. |
| Observation | `src/farmbench/engine/observe-views.ts#projectAutomationView` (2706-2776) and the alert fan-in at 5080-5083. |
| Evidence class | source-verified (profiles, registry, handler); committed-artifact for the exported operation schema files. |

## Entity-specific checks

- Every brief number matches the source row exactly: capital 4,000,000c, annual maintenance 240,000c, 2 kW, 1 h/day saved, 0.25 h/day still required, minimum scale 60 head, `scaleBasis: 'head'`, `ruleKind: 'overnight_work_continuation'` (`automation-profiles.ts` 84-94).
- `MAX_AUTOMATION_ASSETS` is 20 (`automation-assets.ts` line 58) and is enforced at purchase (stage 2) and published by the desk as `maxAssets` (`observe-views.ts` 2761).
- `scaleFor` sums `herd.head` or `field.acres` from persisted `FarmState` only, optionally narrowed by a herd/field predicate and one id (`automation-assets.ts` 78-108). `scaleForAsset` derives the species and pivot predicates from the same profile row (116-138).
- `get_automation_status` publishes per asset `conditionPct`, `wornOut`, `serviceDue`, `enablingTool`, plus the aggregate `service` observation (condition, service cost, optimistic deadline) and `totalLoadKw` (`operations.ts` 899-918).
- `AUTOMATION_POWER_KW` is derived from the profiles rather than a second literal table (`automation-profiles.ts` 189-198), so a profile edit moves load everywhere.

## Notes carried forward

- The 60-head gate has no species filter for `auto_scraper` (unlike `robotic_milker` or `egg_collector`), so any 60 head of livestock - the opening is exactly 60 layer hens (`src/farmbench/engine/scenario.ts` 223-237) - qualifies a manure scraper. This is recorded as a scope note rather than a defect in stage 2.
- `AutomationAssetState` carries `lastMaintenanceYearIndex`; its stamping behaviour is examined in stage 12 / AS-F14.

## Findings

- None specific to identity. See [findings-and-fixes.md](findings-and-fixes.md) for cross-stage findings.

Back to the [pack index](README.md).
