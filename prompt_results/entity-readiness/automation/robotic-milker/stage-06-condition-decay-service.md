# Stage 6 - Condition decay and service

**Verdict: Partially functional.** Wear and wear-out exclusion work; repair pricing multiplies the advertised annual fee (RM-M2).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Wear -1 per executed Night | Pass | source-verified | `src/farmbench/engine/automation-assets.ts#useAutomationAsset` (249-272); call site `automation.ts:188-222` |
| Worn-out -> undefined | Pass | source-verified | 259 |
| Worn stops executing | Pass | source-verified | `assetsForRuleKind` filters condition > 0 (349-358) |
| Service restores 100 | Pass | source-verified | `#serviceAutomationAsset` (530-571), cost = `annualMaintenanceCents` = 900,000 for the milker (539-540) |
| Full-condition refusal | Tool only | source-verified | `operations.ts:758-764`; engine has no guard |
| Due threshold / alert | Pass | source-verified | `#AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` (643); `#automationServiceObservation` (668-708); `#automationAssetConditionAlerts` (801-827) |
| Annual maintenance | Pass | source-verified | `#chargeAutomationAnnualMaintenance` (469-527), once per asset-year |

## Defect

**RM-M2 (Medium).** One wear point per working Night gives a ~100-night cycle, so a milker that runs nightly needs ~3.65 repairs/year at 900,000 each plus the 900,000 annual charge: ~4.19M/year against the advertised 900,000/year. Fix: price the repair from condition restored or fold one repair into the annual fee. Positive regression: two repairs in a year cost less than 2x the annual fee while the annual charge posts once. Negative: a worn asset repaired once is back to 100 and the year stamp still blocks a second annual charge.

**RM-L6 (Low).** Move the `NO_REPAIR_NEEDED` guard into `serviceAutomationAsset`.
