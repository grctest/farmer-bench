# Stage 1 — Identity and profile (`irrigation_controller`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| id=irrigation_controller, capital 1,200,000c, maint 90,000c, 2 kW, saved 0.5h, still 0.25h | automation-profiles.ts#AUTOMATION_ASSET_PROFILES | source-verified | pass |
| MAX_AUTOMATION_ASSETS = 20 | automation-assets.ts#MAX_AUTOMATION_ASSETS | source-verified | pass |
| scaleFor counts persisted head/acres with filters | automation-assets.ts#scaleFor / #scaleForAsset | source-verified | pass |
| get_automation_status exposes condition, service, load | operations.ts#get_automation_status (lines 922-964) | source-verified | pass |

## Complete trace

- **Profile:** `irrigation_controller` loads with capital 1,200,000c, annual maintenance 90,000c, power 2 kW, hoursSavedPerDay 0.5, labourHoursStillRequiredPerDay 0.25, minScale 40 acres (acres (needsPivot: true)), ruleKind `irrigation_timer`. [source-verified]
- **Scale authority:** `scaleFor` reduces `state.livestock[].head` or `state.fields[].acres` with non-negative floors and optional species/pivot/linked-id filters; `scaleForAsset` supplies those filters from the profile. No caller value reaches the gate. [source-verified]
- **Availability:** `get_automation_status` has phase `*` and no `available` predicate; `availableToolsForState` admits it in every phase. [source-verified]
- **Observation/persistence:** assets live at `extendedSystems.automationAssets.assets`; condition and `lastMaintenanceYearIndex` persist across ticks. `assertStateInvariants` runs at the end of every `runTick`. [source-verified]

## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.
