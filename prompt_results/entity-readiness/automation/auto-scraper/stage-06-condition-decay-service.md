# Stage 6 - Condition decay and service

**Verdict: Partially functional.** Wear and exclusion work; repair price multiplies the annual fee (AS-M1).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Wear -1 per executed Night | Pass | source-verified | `automation-assets.ts#useAutomationAsset` (249-272); `automation.ts:188-222` |
| Worn-out -> undefined | Pass | source-verified | 259 |
| Worn stops executing | Pass | source-verified | `assetsForRuleKind` (349-358) |
| Service restores 100 at 240,000 | Pass | source-verified | `#serviceAutomationAsset` (530-571), cost `annualMaintenanceCents` (539-540) |
| Full-condition guard | Tool only | source-verified | `operations.ts:758-764` |
| Due threshold/alert | Pass | source-verified | `#AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` (643); `#automationServiceObservation` (668-708); `#automationAssetConditionAlerts` (801-827) |
| Annual maintenance once | Pass | source-verified | `#chargeAutomationAnnualMaintenance` (469-527) |

## Defects

- **AS-M1 (Medium):** ~100-night wear cycle -> ~3.65 repairs/yr at 240,000 plus the 240,000 annual charge (~1.12M/yr vs the advertised 240,000). Fix: pro-rate the repair or fold one repair into the annual fee. Positive regression: two repairs cost less than 2x the annual fee and the annual charge posts once. Negative: worn asset repaired once returns to 100 and the year stamp still blocks a second annual charge.
- **AS-L5 (Low):** move the 100%-condition guard into `serviceAutomationAsset`.
