# Stage 4: Filings, payroll, waste and manure

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Compliance filing sweep | `compliance.ts#sweepComplianceFilings` (316-...) | source-verified | Guarded |
| Compliance audit | `compliance.ts#auditComplianceFilings` (482) | source-verified | Guarded |
| Night wiring | `finance/lending-night.ts#settlementSweepsNight` (119-159) | source-verified | Guarded |
| Waste Night tick | `lending-night.ts#covenantsNight` (181), `waste-system.ts#advanceWasteNightTick` | source-verified | Guarded |
| Labour filing | `labour-compliance.ts#fileLabourFiling`, `#advanceLabourComplianceNight` | source-verified | Guarded |
| Payroll | `labor-system.ts#createLaborSystem` accrual; `registry/labor-payroll.ts` `pay_payroll` | source-verified | Guarded |
| MMP deadlines | `compliance.ts#sweepMmpDeadlines` | source-verified | Guarded |

## Per-stage trace

- **Tool/schema**: `file_compliance`, `file_labour_compliance`, `pay_payroll`, waste/manure tools.
- **Registration/availability**: normal.
- **Handler**: filing tools record applications; a missing filing is evaluated by the Night sweep.
- **Engine mutation**: `sweepComplianceFilings` posts `penaltyCents` plus reputation via `recordViolationReputation`, marks `missing:<id>:<year>` so a penalty posts once, and honours force majeure.
- **Scheduler/Night caller**: `settlementSweepsNight` calls the compliance sweep and audit; `covenantsNight` advances waste.
- **Persisted state/invariants**: application markers and missing/penalised keys are persisted in `programsState.applications`.
- **Observation/alert**: `COMPLIANCE_WAIVED` and penalty notices.
- **Ledger/NAV**: penalties post to the ledger; property-tax installments stay on the property-tax path.
- **Source symbol file:line**: `src/farmbench/engine/compliance.ts:316-399,482`; `src/farmbench/engine/finance/lending-night.ts:119-181`.
- **Evidence class**: source-verified.

Runtime: not re-probed.
