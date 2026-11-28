# Stage 7 — Profit (elevator-matrix farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Not verifiable.**

## Evidence matrix

| Item | Current source / evidence | Evidence class |
|---|---|---|
| Reference-year profitability | Root `README.md`: scripted driver unprofitable on seeds 1–3 | committed-artifact |
| Net-of-haul economics | `elevator.ts#destinationRealizedPriceCents:1148`, `logistics.ts#rankHaulDestinations:435`, `market-sale-paths.ts#settledLotPriceCents:205` | source-verified |
| Scoring / invariants | `scoring.ts#computeNav/#scoreFarmRun`; `state/invariants.ts#assertStateInvariants` | source-verified |
| Fixed-seed 365-day persona probe | Not executed | not re-probed |

## Complete trace

- **Technical support:** source-supported. Destination ranking, freight, grade/moisture dockage, reputation terms and missed-window penalties reach real postings; the prior reputation dead-helper gap is fixed. Only V30-02 (verified absence of a public ranking tool) remains, and it is not a capability loss.
- **Economic viability:** **not verifiable from source alone.** No fixed-seed 365-day dispatcher run; committed reference year unprofitable on seeds 1–3 (committed-artifact) does not prove persona profitability.
- **Repeatability:** a second load cannot be confirmed without a probe; guard/rejection paths source-supported.
- **Terminal state:** terminal ledger, inventory, NAV and invariants source-present but not runtime-probed.

**Conclusion:** Technical support partially functional (one verified-absence note); persona economics not verifiable. No claim of seed-1 or reference profitability.
