# Stage 7 — Profit (contract and derivatives marketer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Not verifiable.**

## Evidence matrix

| Item | Current source / evidence | Evidence class |
|---|---|---|
| Reference-year profitability | Root `README.md`: scripted driver unprofitable on seeds 1–3 | committed-artifact |
| Locked-price economics | `marketing-contracts.ts#signForwardContract/#settleDueForwardContracts`; `options.ts` settlement helpers | source-verified |
| Critical defect | V35-01 settle_option money mint | source-verified |
| Scoring / invariants | `scoring.ts#computeNav/#scoreFarmRun`; `state/invariants.ts#assertStateInvariants` | source-verified |
| Fixed-seed 365-day persona probe | Not executed | not re-probed |

## Complete trace

- **Technical support:** **not functional** at the options stage (V35-01 Critical, V35-02 Medium); contract signing/roll/cancel/collection and plans/forecasts are source-supported.
- **Economic viability:** **not verifiable from source alone.** No fixed-seed 365-day dispatcher run. The live money-mint path means any unrepaired persona profit figure would be unreliable. Committed reference year unprofitable on seeds 1–3 (committed-artifact) does not prove persona profitability.
- **Repeatability:** a second contract/option cycle cannot be safely assessed while V35-01 stands; a repeated settlement is exactly the exploit.
- **Terminal state:** terminal ledger, receivables, margin, both NAV bases and invariants source-present but not runtime-probed.

**Conclusion:** Technical support not functional; persona economics not verifiable. No claim of seed-1 or reference profitability.
