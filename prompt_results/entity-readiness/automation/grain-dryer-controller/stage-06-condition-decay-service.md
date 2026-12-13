# Stage 6 - Condition decay and service

**Verdict: Partially functional.** Wear/exclusion works; repair price multiplies the annual fee (GD-M2).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Wear -1 per executed Night | Pass | source-verified | `automation-assets.ts#useAutomationAsset` (249-272); `automation.ts:188-222` |
| Worn-out -> undefined | Pass | source-verified | 259 |
| Worn stops executing | Pass | source-verified | `assetsForRuleKind` (349-358) |
| Service restores 100 at 70,000 | Pass | source-verified | `#serviceAutomationAsset` (530-571), 539-540 |
| Full-condition guard | Tool only | source-verified | `operations.ts:758-764` |
| Due threshold/alert | Pass | source-verified | `#AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` (643); observation (668-708); alerts (801-827) |
| Annual maintenance once | Pass | source-verified | `#chargeAutomationAnnualMaintenance` (469-527) |

## Defects

- **GD-M2 (Medium):** ~100-night wear cycle -> ~3.65 repairs/yr at 70,000 plus the 70,000 annual charge (~325k/yr vs the advertised 70,000). Fix: pro-rate the repair or fold one repair into the annual fee. Positive regression: two repairs cost less than 2x the annual fee while the annual charge posts once. Negative: a worn controller repaired once is at 100 and the year stamp blocks a second annual charge.
- **GD-L6 (Low):** move the 100% guard into the engine function.
