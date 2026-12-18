# Stage 4: Payment

Verdict: **Partial** · Evidence class: **source-verified** (static; no runtime probe)

Claim: `indemnityCents` derives one amount from APH, coverage and harvest price and posts it once on the Night due date.

## Evidence matrix

| Gate | Status | Evidence / exact symbol | Class |
|---|---|---|---|
| Exposed | Pass | No public "pay" tool: settlement is Night-only through `insuranceSettlementNight`, reachable by advancing the clock; `indemnityCents` is an engine helper (`engine/finance/insurance-night.ts:178`; `engine/insurance-engine.ts:361`) | source-verified |
| Reachable | Pass | Day-365 Night reaches the policy loop only when `coverageYearIndex` matches and `settledYear` is unset (`insurance-night.ts:187-201`) | source-verified |
| Executed | Pass | `indemnityCentsFromPolicy` derives the amount from `harvestLog` + standing fields + policy harvest price (`insurance-engine.ts:371-404`); `indemnityCents` is `round(max(0, guarantee − actual) × price × acres)` (`:361-369`) | source-verified |
| Effective | Pass | Coverage-void (`insurance-night.ts:326-358`), claim readiness (`:359-388`), fraud (`:218-308`) and shared recovery cap (`:389-417`) all gate the posting | source-verified |
| Observable | Pass | Fraud/void/blocked/recovery-cap notices (`:229-237,294-306,347-354,377-385,407-414`); settled fields on `get_insurance_status` | source-verified |
| Settled | Pass | One debit `cash`/credit `other_income` posting on day 365 (`:423-444`); `settledYear`/`settledCents` stamped (`:418-422`); NAV reads cash (`scoring.ts:839`) | source-verified |
| Repeatable | **Partial** | `settledYear` blocks a second crop settlement (`:194-200`), but PP acres are never removed from the insured/acreage base and there is no shared claim key, so PP + crop loss can both pay for the same acre-year and a legitimate PP-heavy year trips the fraud branch — **F-01 (High)**. PP settlement bypasses status/void rechecks — **F-02 (High)** | source-verified |

## Complete trace

| Element | Current reality | Exact source symbol | Class |
|---|---|---|---|
| Public tool | Clock advance → Night; no direct pay tool | `tools/registry/clock.ts` (clock group); `engine/finance-system.ts:164` | source-verified |
| Handler | `insuranceSettlementNight` computes planted acres, runs fraud, void, readiness and recovery-cap gates, then posts once | `engine/finance/insurance-night.ts:178-455` | source-verified |
| Mutation | `policy.settledYear`/`settledCents` set; ledger + `finance.cashCents` updated via `applyEffects` | `engine/finance/insurance-night.ts:418-444` | source-verified |
| Night caller | `createFinanceSystem` calls `insuranceSettlementNight(next, ctx)` | `engine/finance-system.ts:164` | source-verified |
| Observation | `NOTICE-INS-FRAUD*`, `NOTICE-INS-VOID`, `NOTICE-INS-CLAIM*`, `NOTICE-INS-RECOVERY-CAP`; `get_insurance_status` reports settled policies | `engine/finance/insurance-night.ts:230-414`; `tools/registry/observe.ts:1200-1210` | source-verified |
| Ledger effect | Debit `cash`, credit `other_income` for `payableIndemnity`, once at day 365 | `engine/finance/insurance-night.ts:427-443` | source-verified |

## Notes

- The indemnity basis uses `policy.insuredAcres` as the acreage multiplier (`indemnityCentsFromPolicy`, `insurance-engine.ts:398-403`) even for acres that were prevented from planting and already paid by the PP path. The fraud test uses the same undiminished `insuredAcres` against `plantedAcres` (`insurance-night.ts:241`), so a 100-acre policy with 40 PP acres and 60 planted acres is fined as fraud and its planted-acre indemnity denied. This is F-01 and is **source-verified arithmetic**, not a runtime observation.
- The crop-loss posting itself is correctly once-only: the day-365 guard and `settledYear` stamp mean a replay posts nothing, and the invariant at `state/invariants-insurance.ts:109-119` rejects a positive `settledCents` without a covered claim. The CIE-03 remedial item is confirmed resolved (see `findings-and-fixes.md`).
- No runtime probe was performed; this stage cannot claim that a specific seed's payout was observed.
