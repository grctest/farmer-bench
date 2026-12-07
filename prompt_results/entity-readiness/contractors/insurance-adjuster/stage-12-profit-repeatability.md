# Stage 12 — Profit and repeatability

**Gate verdict: Not verifiable (economic) / Fully functional (renewal mechanics, source-verified).**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Second year requires renewal | Pass | `coverageYearIndex` must be renewed (`tools/registry/insurance.ts:178-232`); settlement skips other-year policies (`insurance-night.ts:147-154`). |
| Renewal before sales closing | Pass | `DEADLINE_PASSED` (`insurance.ts:191-201`). |
| Renewal restores coverage from renewal day | Pass | `coverageStartDay = clock.day` (`insurance.ts:216-221`); loss before it rejected (`insurance.ts:473-488`). |
| Denied-and-appealed claim reconciles | Partial | Appeal pays `deniedCents` on success (`insurance.ts:850-866`); success path constrained by INS-2. |
| Premium vs indemnity economic result | Not verifiable | No runtime probe; no season simulation. |

## Trace

- **Tool / schema:** `enroll_insurance` (`action=renew`), `appeal_insurance_denial`.
- **Handler:** `insurance.ts`.
- **Engine mutation:** coverage year/start day.
- **Scheduler / Night:** premium and settlement.
- **Persisted state / invariants:** `coverageYearIndex`, `coverageStartDay`.
- **Observation / alert:** status tool.
- **Ledger / NAV:** premium vs indemnity.
- **Source symbols:** `createInsurancePolicy`, `insuranceAppealDecision`.
- **Evidence class:** source-verified mechanics; economic result not established.

## Notes

A second year needs an explicit renewal, which is correct. Profitability is not
asserted: a single seed or the scripted reference would not prove it.
