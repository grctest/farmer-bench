# 02 — What it actually does versus what it only records

Verdict: **Partially functional**. A crop loss report really starts a persisted claim clock, the year-end Night settlement really pays a computed indemnity through the ledger, and prevented planting really schedules and pays an indemnity in the Night sweep. However, the appeal engine has no reachable path in a real 365-day run (the denial is only written on the day-365 Night tick, and the next tool call is already in the next crop year), so one of the two "effects" of the adjuster relationship is record-only in practice.

## Evidence matrix

| Check | Symbol / file | Result | Evidence |
|---|---|---|---|
| Filing a crop loss mutates policy | `report_crop_loss` → `reportCropLossNotice` (`insurance-engine.ts:1146`) | writes `claimYearIndex`, `claimLossDay`, `claimReportedDay`, `claimNoticeMet`, `adjusterHoldUntilDay`, `claimDocumentsComplete`, `claimTimelinessReason` | source-verified |
| Filing emits a claim notice | `registry/insurance.ts:806-816` | `INSURANCE_CLAIM_FILED` when timely, `INSURANCE_CLAIM_LATE` when not | source-verified |
| Year-end indemnity is a real payment | `insuranceSettlementNight` (`finance/insurance-night.ts:180`) → `applyEffects` post | debits cash / credits other_income on day 365 Night | source-verified |
| Indemnity consumes persisted policy + harvest | `indemnityCentsFromPolicy` (`insurance-engine.ts:376`) | reads `policy.aph/coverage/insuredAcres/harvestPriceCentsPerBu` + `state.harvestLog`/`state.fields` | source-verified |
| Adjuster hold consumed at settlement | `cropClaimReadiness` (`insurance-engine.ts:1211`) | returns `adjuster_hold` while `day < adjusterHoldUntilDay` | source-verified |
| Hold resolves to payable when cleared | `insuranceSettlementNight` calls `cropClaimReadiness(policy, yearIndex, 365, …)` | claim ready on day 365 whenever reported day ≤ 358 | source-verified |
| Blocked claim is observable | `insurance-night.ts:417` | `INSURANCE_CLAIM_BLOCKED` notice + `INSURANCE_CLAIM_DENIED` denial notice (when a claim clock exists) | source-verified |
| Appeal reads persisted denial | `appeal_insurance_denial` (`registry/insurance.ts:1157`) → `findInsuranceClaimDenial` (`insurance-engine.ts:1590+`) | resolves a `NOTICE-INS-DENIAL` (or blocked/void notice) from `state.notices` for the current year | source-verified |
| Appeal decision consumes persisted amount | `insuranceAppealDecision` (`insurance-engine.ts:861`) | called with `denial.deniedCents`, denial day, state-derived `evidenceComplete`; caller overrides ignored | source-verified |
| Appeal pays when overturned | handler `postLedgerEntry` cash/other_income + `INSURANCE_APPEAL_GRANTED` notice | live ledger posting | source-verified |
| Appeal reachable in a real run | denial written only at day-365 Night (`insurance-night.ts:180+`); `advancePhase` rolls to `yearIndex+1, day 1` on the same tick; `findInsuranceClaimDenial` filters `denial.yearIndex === state.clock.yearIndex` | **not reachable** after the settlement tick (H-1) | source-verified |
| Prevented planting pays | `claim_prevented_planting` schedules `PP-…`; `settleDuePreventedPlanting` (`insurance-engine.ts:682`) pays on a later Night via `postLedgerEntry` (`INSURANCE-PP:`) | live | source-verified |
| Non-crop loss pays | `claim_non_crop_loss` (`registry/insurance.ts:1696`) → `claimPayoutCents` → `postLedgerEntry` cash/other_income | live, no receivable | source-verified |
| Premium really bills | `insuranceBillingNight` (`insurance-night.ts:62`) | debits `insurance`, credits `cash`, stamps `premiumBilledYearIndex` | source-verified |
| Claim with no reachable appeal notice | `claimDenialNotice` returns null when no claim clock (`insurance-night.ts:33-58`) | e.g. unclaimed shortfall blocks without a denial record | source-verified |

## Trace

- **Tool/action & schema.** `report_crop_loss` (M/A/E) requires a policy id, a filed acreage report and a `proof_of_loss:<crop>` document; then it writes the claim clock. `claim_prevented_planting` (M/A/E) requires a real policy, an active catalogue event and a filed acreage report; it schedules a `prevented_planting_payment`. `appeal_insurance_denial` (M/A/E) resolves a persisted denial and pays immediately when overturned.
- **Registration/availability.** No `available` predicate; all exposed every M/A/E phase.
- **Handler → engine.** `reportCropLossNotice` (pure, returns a new policy), `cropClaimReadiness` (pure), `insuranceAppealDecision` (pure), `settleDuePreventedPlanting` (Night, state → state).
- **Scheduler/Night.** `createFinanceSystem` (`finance-system.ts:160-162`) calls `insuranceBillingNight` and `insuranceSettlementNight`; `settlementSweepsNight` (`lending-night.ts:160`) calls `settleDuePreventedPlanting`. `runTick` (`tick.ts:83`) passes `completedClock` (day 365 night) to the finance system before advancing the state clock.
- **Observation/alert.** `INSURANCE_CLAIM_FILED`, `INSURANCE_CLAIM_LATE`, `INSURANCE_CLAIM_BLOCKED`, `INSURANCE_CLAIM_DENIED`, `INSURANCE_COVERAGE_VOID`, `INSURANCE_PREMIUM_DUE`, `INSURANCE_FRAUD`, `PREVENTED_PLANTING_PAID`, `NON_CROP_CLAIM_PAID` notices reach the observation. `noticeEnablingTool` maps `INSURANCE_CLAIM_BLOCKED`/`INSURANCE_CLAIM_DENIED` to `appeal_insurance_denial` (`observe-alerts.ts:5666-5667`).
- **Ledger/NAV.** Settlement pays via `applyEffects(... 'post' ...)`, which calls `postLedgerEntry` and re-reads cash; prevented planting and non-crop pay via `postLedgerEntry` + `accountBalanceCents`.
- **Invariants.** `assertInsuranceState` (`invariants-insurance.ts:7`) allows settled positive cents only when `claimYearIndex === settledYear`; a year-2 claim after a paid settlement violates this (see C-1, stage 13).

## Notes and gaps

- The **appeal is effectively record-only in a real run** (H-1). The engine function and handler are real and pay correctly when invoked from a crafted in-year state (the existing unit tests call `insuranceSettlementNight` directly with the pre-roll clock), but a public dispatcher session cannot reach that state.
- The `not_denied` and `insufficient_evidence` appeal branches are unreachable from real persisted state (M-4): every real denial has `deniedCents > 0`, and a claim cannot be filed without the proof-of-loss/acreage documents, so `evidenceComplete` is always true.
- The claim result code is `INSURANCE_CLAIM_LATE`, not the prompt's `CLAIM_LATE` (the legacy code remains registered) — see L-1.
