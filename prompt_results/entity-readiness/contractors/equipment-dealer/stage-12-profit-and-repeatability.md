# Stage 12 — Profit and repeatability

**Verdict: Partially functional; economic viability Not verifiable.** Technical support exists (a purchase/loan/sale cycle is wired in source), but a second financed cycle has a harness-crash path, and no fixed-seed 365-day run was authorized or executed, so entity profitability cannot be claimed.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | All required dealer tools registered. |
| Reachable | Pass | Cash/loan gates only. |
| Executed | Source-verified only | No runtime probe. |
| Effective | Pass | Machine asset, loan liability and fees change real cash/NAV. |
| Observable + recoverable | Partial | Costs visible in tool results and ledger; no cancellation path. |
| Settled + durable | Pass for one cycle | ED-01 breaks a second financed cycle after a sale. |
| Repeatable + economical | Partial / not verified | Fresh quote and lead time exist per catalog; profitability unknown from source-only. |

## Evidence matrix

| Element | Current reality | Source symbol (file:line) | Evidence class |
|---|---|---|---|
| Public tool / action + schema | `buy_machine(financed:true)`, `repair_machine`, `sell_machine`, auction/relist | `src/farmbench/tools/registry/machinery.ts:309, 511`; `machinery-repair.ts:33`; `machinery-auction.ts:29, 115, 321` | source-verified |
| Registration / availability | All single entries, phase `M/A/E` | `src/farmbench/tools/registry.ts:113-193` | source-verified |
| Handler | Cost = catalog price + options; loan principal = full cost; interest 800 bps × 365 days | `machinery.ts:352-354, 384-416`; `src/farmbench/engine/machinery.ts:1107-1115` | source-verified |
| Engine mutation | Equipment debit, cash credit, term-loan liability; resale/asset on sale | `machinery.ts:463-483, 559-610` | source-verified |
| Scheduler / Night caller | Night interest accrual and settlement sweeps service the loan | `src/farmbench/engine/finance/lending-night.ts` (`interestAccrualNight`, `settlementSweepsNight`); `src/farmbench/engine/finance.ts:541` `serviceDueTermLoans` | source-verified |
| Persisted state + invariants | Loan balance reconciles to ledger `term_loan`; machine ids unique among live machines | `src/farmbench/engine/state/invariants.ts:696-710, 795-799` | source-verified |
| Observation / alert | Cost breakdown and financing due date returned; no NAV delta projection per purchase | `machinery.ts:487-503` | source-verified |
| Ledger / NAV settlement | Terminal payout subtracts accrued loan interest; NAV counts machine + loan | `src/farmbench/engine/scoring.ts:461-464, 501-505, 1065-1073` | source-verified |
| Reference artifact | Published scripted-year baseline is a deterministic regression driver, not a dealer persona run and not an AI evaluation | `README.md:3-7`; `docs/reference/scripted-year-baseline.json` (committed) | committed-artifact |
| Runtime evidence | None — dispatcher/native provider probes not authorized | this audit's scope | not re-probed |

## Full trace

Source arithmetic for one cycle: a new `combine_class9` costs 24,000,000¢ plus options; a used one costs 12,600,000¢ at condition 58 / 2,000 h; a financed new purchase issues a 24,000,000¢ term loan at 800 bps due 365 days out, with roughly 1,920,000¢ of annual interest accrued through `accruedLiabilitiesCents` (`scoring.ts:1065-1073`). Sale nets `gross − 3% commission − 15,000¢ transport` (`machinery.ts:1300-1319`), and relist costs another 7,500¢. These are real cash/NAV deltas, so the technical loop is supported.

Two reasons not to claim economic viability: (1) no fixed-seed 365-day run through the dealer was executed (runtime not re-probed), and the committed scripted-year baseline is a different driver (`README.md:3-7`); (2) the financing path is below the advertised `dealer_financing` product (ED-05), so any "profit" computed with `buy_machine(financed:true)` would not represent the published underwriting terms. A second cycle with a fresh quote and lead time is source-supported, but ED-01 makes a second *financed* purchase after selling the first machine raise `HARNESS_ERROR` via a recycled loan id. **Overall economic result: Not verifiable.**
