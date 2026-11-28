# Stage 7 — NAV, decommission and resale

## Claim under audit

Verify NAV basis, condition write-down and no double counting.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status` / NAV reports |
| Registration + availability predicate | info/finance registry |
| Handler | scoring.ts#structureNavBasisCents:276-282 / #structureWriteDownCents:285-298 / #computeNav:757 / #computeDetailedNav:1484 |
| Engine mutation | NAV figures read from state |
| Scheduler / Night caller | Night scoring |
| Persisted state + invariants | Ledger payable + structure records |
| Observation / alert | NAV breakdown published |
| Ledger / NAV settlement | Ledger accounts_payable enters NAV |
| Exact source symbols | scoring.ts:276-298,343-346,503-513,561; diversified-enterprises.ts:264-266 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Resale share 0.6 | diversified-enterprises.ts:264,384,671 | source-verified | PASS |
| 2 | Liability enters NAV via ledger | scoring.ts accounts_payable path | source-verified | PASS |
| 3 | Condition write-down uses structureWriteDownCents | scoring.ts:285-298,343-346 | source-verified | GAP — SO-02 |
| 4 | No double count of crop NAV for converted field | energyUse seam removes crop stand | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PARTIAL | SO-02 doc drift |
| Observable and recoverable | PASS | pass |
| Settled and durable | PARTIAL | SO-01 |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **SO-02 (Low, open)** — Prompt cites `energyCapacityFactor` as the NAV path; NAV uses a separate write-down

## Stage verdict

Stage 7 verdict: NAV effects exist; the prompt cites the wrong helper and the liability never discharges.
