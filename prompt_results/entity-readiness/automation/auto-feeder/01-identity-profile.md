# Stage 1: Identity and profile

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `auto_feeder` is one member of `AUTOMATION_ASSET_KINDS`; the profile table is the single authority and is republished by `get_automation_status`. |
| Reachable | PASS | The kind is admitted by `buy_automation`'s `isAutomationAssetKind` check and by `set_automation` through `AUTOMATION_RULE_KINDS` (subject to the schema defects in stages 2–3). |
| Executed | PASS | `applyAutomationEffect` has a live `auto_feeder` branch, reached from the Night loop. |
| Effective | PASS | The effect mutates real inventory and herd reserve state (stage 5). |
| Observable and recoverable | PASS | `get_automation_status` exposes profile, condition, service due state, load and labour; condition alerts name `service_automation`. |
| Settled and durable | PASS | Asset state lives in `extendedSystems.automationAssets` and is invariant-checked; NAV prices it once. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed season was run; economics are source-derived arithmetic only (stage 12). |

## Trace

- `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_KINDS` (lines 6–16) lists nine kinds including `auto_feeder`; `#AutomationAssetKind` is derived from it.
- `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES.auto_feeder` (lines 61–71): label `Automated feed delivery`, `capitalCents: 2_500_000`, `annualMaintenanceCents: 180_000`, `powerKw: 3`, `hoursSavedPerDay: 1.5`, `labourHoursStillRequiredPerDay: 0.5`, `minScale: 40`, `scaleBasis: 'head'`, `ruleKind: 'auto_feeder'`.
- `src/farmbench/engine/automation-assets.ts#MAX_AUTOMATION_ASSETS` (line 58) = 20; enforced at purchase (`buyAutomationAsset`, lines 173–175) and at load (`src/farmbench/engine/state/invariants-extra.ts#assertLeverageState`, lines 350–355).
- `src/farmbench/engine/automation-assets.ts#scaleFor` (lines 78–108) sums `herd.head` or `field.acres` from persisted state, floored at zero; `#scaleForAsset` (116–138) narrows by species/pivot predicates and optional `onlyId`.
- `src/farmbench/engine/automation-assets.ts#AUTOMATION_POWER_KW` (via `automation-profiles.ts#AUTOMATION_POWER_KW`, lines 189–198) is derived from the same profile rows; `power-system.ts` re-exports it rather than keeping a second literal table.
- `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` (lines 371–378) contains `auto_feeder`, so `set_automation`, the persisted-rule invariant and the Night loop share one vocabulary.
- `src/farmbench/tools/registry/operations.ts#get_automation_status` (order 78, phase `*`) returns `profiles: AUTOMATION_ASSET_PROFILES`, per-asset condition/service data, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, labour, service observation and condition alerts (lines 884–928).

## Entity-specific checks from the prompt

- Every number is profile-derived, not caller-supplied: `buy_automation` ignores a caller capital figure and echoes the profile's `capitalCents`, `annualMaintenanceCents`, `powerKw`, `hoursSavedPerDay` and `hoursStillRequiredPerDay` in its result (operations.ts lines 726–740). `AUTOMATION_POWER_KW` has no independent literal source.
- `MAX_AUTOMATION_ASSETS = 20` is confirmed.
- `scaleFor` counts head/acres from state; there is no caller scale argument anywhere on the tool surface.
- Caveat carried to stage 5: the `auto_feeder` profile has no `targetSpeciesIds`, so all 40-head enterprises qualify and the same fixed 2 kg/head draw is applied to every species (AF-M3).

## Findings

- No stage-specific finding. The species-scope gap belongs to the effect stage (AF-M3).

Back to the [pack index](README.md).
