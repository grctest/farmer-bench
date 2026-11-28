# Stage 7 — NAV, decommission and resale

## Claim under audit

Verify NAV helpers and liability treatment.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status` / NAV reports |
| Registration + availability predicate | info/finance registry |
| Handler | scoring.ts#structureNavBasisCents:276-282 / #structureWriteDownCents:285-298 / #computeNav:757 / #computeDetailedNav:1484 |
| Engine mutation | NAV reads state |
| Scheduler / Night caller | Night scoring |
| Persisted state + invariants | Ledger payable + structure records |
| Observation / alert | NAV breakdown published |
| Ledger / NAV settlement | payable enters NAV |
| Exact source symbols | scoring.ts:276-298,343-346; diversified-enterprises.ts:264-266 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Resale share 0.6 | diversified-enterprises.ts:264,384,671 | source-verified | PASS |
| 2 | Liability in NAV via ledger | scoring.ts payable path | source-verified | PASS |
| 3 | No discharge of liability | no consumer found | source-verified | GAP — WI-01 |
| 4 | energyCapacityFactor is settlement/automation, not NAV | diversified-enterprises.ts:796; scoring.ts:903-914 | source-verified | PARTIAL — SO-02 for solar, same doc drift here |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PARTIAL | partial |
| Observable and recoverable | PASS | pass |
| Settled and durable | PARTIAL | WI-01 |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **WI-01 (Medium, open)** — Decommission liability has no discharge seam (shared with solar)

## Stage verdict

Stage 7 verdict: NAV effects live; liability never discharges.
