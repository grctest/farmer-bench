# Stage 7 — Profit (combine-settings farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Not verifiable.**

## Evidence matrix

| Item | Current source / evidence | Evidence class |
|---|---|---|
| Reference-year profitability | Root `README.md`: scripted driver unprofitable on seeds 1–3 | committed-artifact |
| Tuning economics | `harvest.ts#combineLossFromSettings/#headerMismatchOutcome/#rockIngestionOutcome`; `machinery.ts#repairQuoteCents` | source-verified |
| Scoring / invariants | `scoring.ts#computeNav/#scoreFarmRun`; `state/invariants.ts#assertStateInvariants` | source-verified |
| Fixed-seed 365-day persona probe | Not executed | not re-probed |

## Complete trace

- **Technical support:** source-supported. Tuned machines produce more saleable bushels; wrong headers, rocks, poor timing and downtime reduce quantity/value and add costs through real postings. Remaining findings are Low (schema parity, verified guard).
- **Economic viability:** **not verifiable from source alone.** No fixed-seed 365-day dispatcher run; committed reference year unprofitable on seeds 1–3 (committed-artifact) does not prove persona profitability.
- **Repeatability:** a second harvest/settings cycle cannot be confirmed without a probe; guard paths source-supported.
- **Terminal state:** terminal ledger, inventory, NAV and invariants source-present but not runtime-probed.

**Conclusion:** Technical support partially functional (Low seams); persona economics not verifiable. No claim of seed-1 or reference profitability.
