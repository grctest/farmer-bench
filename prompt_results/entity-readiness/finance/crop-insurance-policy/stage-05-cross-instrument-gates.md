# Stage 5 — Cross-instrument gates (crop insurance)

Verdict: **pass** — insurance-maintained covenant, lien guard and contract gates are state-derived; coverage-void filings block indemnity. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `insurance_maintained` in `LENDER_COVENANTS` | source-verified | `lender.ts:61` | pass |
| Covenant derived from policy presence | source-verified | `lender.ts#covenantInputsFromState:761` | pass (proxy, F-12) |
| `lienSaleGuard` at 16 live sale call sites | source-verified | `lender.ts:650`; grep | pass |
| `coverageVoidForFilings` blocks indemnity | source-verified | `insurance-night.ts:247-278` | pass |
| Acreage report required for prevented planting | source-verified | `insurance.ts:356-...` (`filedAcreageFor`) | pass |

## Full trace

- **Public tool/action + schema:** `file_acreage_report`, `claim_prevented_planting`, all sale tools, `release_lien`.
- **Registration/availability:** single registrations; no extra state gate.
- **Handler:** `lender.ts#checkLenderCovenants`, `#lienSaleGuard`, `insurance-engine.ts#coverageVoidForFilings`, `programs.ts#filedAcreageFor`.
- **Engine mutation:** covenant markers; no cash on blocked sale/claim.
- **Scheduler/Night:** `covenantsNight` from day 306; `insuranceSettlementNight` day 365.
- **Persisted state/invariants:** filing markers in `programsState.applications`; policy claim fields.
- **Observation/alert:** `INSURANCE_COVERAGE_VOID`, `INSURANCE_CLAIM_BLOCKED`, `SALE_REQUIRES_LIEN_RELEASE → release_lien`.
- **Ledger/NAV:** no indemnity posted when gate fails.
- **Fix refs:** F-12 (shallow insurance-maintained test).
