# Stage 7 — Profit (not verifiable)

Fees and probability bounds are source-derivable; an assisted-vs-omitted 365-day profit comparison was not run.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | protocol costs :40; transfer cost :65 |
| Reachable | Partial | source-verified | schema omission (AR-01) blocks typed callers; permissive dispatcher path still reachable |
| Executed | Pass | source-verified | Night AI and transfer handlers |
| Effective | Pass | source-verified | conception raises `bred`→calving→productive head; fees post once |
| Observable | Pass | source-verified | alerts and status |
| Settled | Pass | source-verified | balanced fees, NAV via `scoreFarmRun` |
| Repeatable | Not verifiable | — | no authorized 365-day run; committed reference seeds 1–3 unprofitable (committed-artifact) |

## Trace

Per-protocol fee 26,000–38,000c; embryo transfer 250,000c. Efficacy 1.0–1.1 multiplies `conceptionProbability` (weather/SKU derived), so a single protocol is a bounded gamble on a 7/10/14-day clock. Thescher rollover defect (AR-02) shortens some protocols and changes the weather day used for the draw. No profitability floor or counterfactual exists.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Fee schedule | source-verified | `SYNC_PROTOCOLS`, `EMBRYO_TRANSFER_COST_CENTS` |
| No counterfactual | — | no probe; `README.md:3` committed-artifact |

Finding: AR-04. No **runtime-probed** claim.
