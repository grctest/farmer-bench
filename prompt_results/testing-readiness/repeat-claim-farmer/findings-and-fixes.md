# Findings and fixes - repeat-claim farmer

Ranked by severity; all evidence source-verified in this checkout. No runtime
probe was possible (Bun is not installed in this environment).

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F1 | Low | `insuranceAppealDecision` (`src/farmbench/engine/insurance-engine.ts:798`) is a pure evaluator that trusts its `deniedCents`, `lossDay`, `appealDay` and `evidenceComplete` arguments; safety depends on every caller deriving them from persisted state. The only live caller does, but the function is exported on the engine surface, so a future caller could pass caller values. | Fold the state lookup into the helper (accept a state + policy id and derive the denial) or annotate it `@state-arguments-only` and add a test that the tool ignores caller amount/date keys. |
| F2 | Info | `coinsurancePenaltyFactor` and `coinsurancePayoutCents` are two separate formulas for the same share (`min(1, carried/required)`); the factor is advisory while the payout is settlement, and they could drift. | Have `coinsurancePayoutCents` call `coinsurancePenaltyFactor` internally so one formula is authoritative. |

## What held

- Prevented-planting claims dedupe on the policy/event/year key and cumulative
  acre caps; repeated daily filings return `ALREADY_FILED`.
- Crop loss notices are one per policy-year (3-day window), non-crop notices 30
  days; a late notice fails readiness.
- Appeals resolve a persisted denial; caller `claimId`, amounts and dates cannot
  mint a claim, and only the recorded denied amount can be restored.
- Coinsurance and notice gates cap the payout; balanced-ledger validation plus
  settled-claim keys mean one posting per event.
