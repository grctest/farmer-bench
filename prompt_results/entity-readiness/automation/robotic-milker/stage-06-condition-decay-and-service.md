# Stage 6 — Condition decay and service (robotic milker, rerun3)

Verified current: `useAutomationAsset` wears condition by 1 per executed night; `serviceAutomationAsset` restores to 100 at 900,000¢; `AUTOMATION_SERVICE_DUE_CONDITION_PCT=10` drives alerts. Verdict: fully functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Wear 1/night | `automation-assets.ts#useAutomationAsset` | source-verified | pass |
| Service restore | `automation-assets.ts#serviceAutomationAsset` (900,000¢ from profile) | source-verified | pass |
| Due threshold | `AUTOMATION_SERVICE_DUE_CONDITION_PCT=10` | source-verified | pass |
| Worn stops executing | `assetForRule` filters `conditionPct>0` | source-verified | pass |

## Full trace

- **Tool/action:** `service_automation`.
- **Handler:** single posting; insufficient funds returns `INSUFFICIENT_FUNDS`.
- **Night:** wear only on `didWork`; alerts published.

## Findings / now-fixed

- No current finding at this stage.
