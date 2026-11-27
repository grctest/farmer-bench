# Stage 7: profit

**Verdict:** Not verifiable.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Eligibility and withholding | file_acreage_report, apply_grant | `fsaEligibility` live | `postFsaArcPlc` withholds | Night | notice + no cash | n/a | cash only when all gates pass | programs.ts:168,1219 | source-verified |
| Sequestration | get_fsa_payment | 5.7% published | `fsaNetPaymentCents` | Night | n/a | net readout | net cash | calibrated-finance.ts:289-318 | source-verified |
| Year keys and invariants | end_day / year rollover | clock tools | No program-specific invariant (A-02) | fixed system order | application keys persist | n/a | scoreFarmRun | invariants.ts:104 | source-verified |
| Persona A/B | n/a | No accurate-vs-sloppy filing A/B | n/a | n/a | n/a | n/a | committed reference unprofitable seeds 1–3 | README.md:3 | committed-artifact |

## Complete source trace

Reporting accuracy changes cash only through the documented withholding gates: timely filing, within-tolerance acres and closed documents. Sequestration is a published 5.7% cut and receivables are haircut once. A second filing/payment cycle is keyed by year and survives rollover, but no program-specific invariant guards the applications seam, and no accurate-versus-sloppy A/B is published. Profitability for this persona is therefore not verifiable from source.

## Stage findings

- A-02: missing program invariant; no persona A/B.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
