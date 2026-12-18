# Stage 1 — Identity and profile

**Verdict: Fully functional.** One published asset kind carries exactly the prompt's numbers, and every number is profile-derived rather than caller-supplied.

## Scope

The `robotic_milker` row of the automation catalogue and the reads that expose it. Constants live in `src/farmbench/engine/automation-profiles.ts` and are re-exported by `src/farmbench/engine/automation-assets.ts`; the prompt's reference to `automation-assets.ts#AUTOMATION_ASSET_KINDS` resolves through that re-export.

## Identity

| Property | Published value | Exact source |
|---|---|---|
| Kind id | `robotic_milker` (second of 9 kinds) | `automation-profiles.ts#AUTOMATION_ASSET_KINDS` |
| Label | `Robotic milker` | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES.robotic_milker.label` |
| Capital | 18,000,000¢ | same profile, `capitalCents` |
| Annual maintenance | 900,000¢ | same profile, `annualMaintenanceCents` |
| Power | 6 kW | same profile, `powerKw`; mirrored by `AUTOMATION_POWER_KW` |
| Hours saved | 4 h/day | same profile, `hoursSavedPerDay` |
| Hours still required | 1.5 h/day | same profile, `labourHoursStillRequiredPerDay` |
| Minimum scale | 40 | same profile, `minScale` |
| Scale basis | `head` | same profile, `scaleBasis` |
| Target species | `dairy_cow` | same profile, `targetSpeciesIds` |
| Rule kind | `set_milking` | same profile, `ruleKind` |
| Effect class | `night_effect` | `automation-assets.ts#AUTOMATION_ASSET_EFFECTS` |

## Trace

- **Exposed.** `buy_automation`, `sell_automation`, `service_automation`, `get_automation_status` and `set_automation` each appear exactly once in `providerVisibleTools()` (checked in-process against `src/farmbench/tools/registry.ts`). `get_automation_status` returns the whole `profiles` table, the per-kind `assetEffects` table, and `ruleAssets` from `automationRuleAssets()`.
- **Reachable.** `buy_automation` has no phase predicate beyond `M/A/E` and no domain prerequisite, so a correct agent can call it from the opening state (and receive `SCALE_NOT_MET` until 40 dairy head exist).
- **Profile-derived.** The `buy_automation` handler (`src/farmbench/tools/registry/operations.ts#buy_automation`) reads only `assetKind`/`kind` and `linkedId`; it never reads a caller price, kW or maintenance value. The success payload copies `capitalCents`, `annualMaintenanceCents`, `powerKw`, `hoursSavedPerDay` and `hoursStillRequiredPerDay` from `AUTOMATION_ASSET_PROFILES[kind]`.
- **Scale from persisted state.** `automation-assets.ts#scaleFor` sums `herd.head` over `state.livestock` (or `field.acres` for acreage kinds) with a non-negative clamp; `#scaleForAsset` narrows by `targetSpeciesIds` (`dairy_cow`) and by `linkedId` when supplied. No caller supplies a scale value.
- **Cap.** `automation-assets.ts#MAX_AUTOMATION_ASSETS` is `20`; it is enforced in `#buyAutomationAsset`, re-checked by `state/invariants-extra.ts#assertLeverageState`, and published by `projectAutomationView`.
- **Status surface.** `get_automation_status` exposes per-asset `conditionPct`, `wornOut`, `serviceDue`, `enablingTool`, `milkingEffect`, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `labour`, `service` and `conditionAlerts` (`operations.ts#get_automation_status`).

## Evidence matrix

| Claim | Class | Exact source |
|---|---|---|
| `robotic_milker` is a published kind with the prompt's nine numbers | source-verified | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` |
| 40-head gate counts only dairy head from persisted herds | source-verified | `automation-assets.ts#scaleFor`, `#scaleForAsset` |
| Cap is 20 and enforced on purchase and invariants | source-verified | `automation-assets.ts#MAX_AUTOMATION_ASSETS`; `invariants-extra.ts#assertLeverageState` |
| Status tool publishes profile, effect and load | source-verified | `operations.ts#get_automation_status` |
| Each in-scope tool is provider-visible exactly once | source-verified (static evaluation) | `providerVisibleTools()` from `tools/registry.ts` |

## Findings

None. No caller-controlled economics were found on the profile read path.
