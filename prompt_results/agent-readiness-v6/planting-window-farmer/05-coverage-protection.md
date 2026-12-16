# Stage 5 - Coverage protection

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `enroll_insurance`, `file_acreage_report`, `claim_prevented_planting`, `get_insurance_status` registered |
| Reachable | Pass - M/A/E; policy; filed acreage |
| Executed | Pass (source) - settlement sweep at Night |
| Effective | Pass (source) - late planting voids cover at 0.7; prevented planting settles once |
| Observable/recoverable | Pass - `CLAIM_LATE`, `INSURANCE_CLAIM_FILED`, coverage-readiness reasons |
| Settled/durable | Pass (source) - indemnity ledger/NAV once |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Prevented planting settles at Night | `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting`, called from `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` | SV |
| Insurance settlement is day-365 only and audits planted acres | `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` | SV |
| Filing voids are computed from persisted filings | `src/farmbench/engine/insurance-engine.ts#coverageVoidForFilings` | SV |
| Filed acreage reads current-year evidence | `src/farmbench/engine/programs.ts#filedAcreageFor` | SV |
| Prevented-planting claims are once per policy/event/year | `src/farmbench/engine/insurance-engine.ts#preventedPlantingClaimKey` | SV |
| FSA election day is catalog-derived | `src/farmbench/engine/programs.ts#fsaElectionDayFor` | SV |

## Trace

- Tools: `enroll_insurance`, `file_acreage_report`, `claim_prevented_planting` (M/A/E), `get_insurance_status` (`*`).
- Availability: before sales-closing for enrollment; active event and acreage report for prevented planting.
- Handler mutation: policy state, application markers, indemnity.
- Scheduler/Night: lending settlement sweeps; day-365 insurance settlement.
- Persisted state: policies validated by `src/farmbench/engine/state/invariants-insurance.ts#assertInsuranceState`.
- Observation: claim deadlines, status.
- Ledger/NAV: premium billed Night; indemnity posted once.
- Rejection/recovery: `CLAIM_LATE`, missing document, no active event - specific.

## Notes

Renewal is limited to the RMA sales-closing day; a later renewal cannot attach to an earlier loss.
