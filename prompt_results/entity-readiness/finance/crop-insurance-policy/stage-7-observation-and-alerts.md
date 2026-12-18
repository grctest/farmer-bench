# Stage 7 — Observation and alerts

**Stage verdict:** Partially functional (position/deadlines/claim state observable; APH-history readout stale). **Evidence class:** `source-verified`.

## Trace

| Field | Current source |
|---|---|
| Public tool / action | `get_insurance_status` (`observe.ts#observeToolEntries`, order 29, phase `'*'`, read-only), `get_observation`, `get_notices`, `get_upcoming_obligations`. |
| Exact schema | Read-only generated schema; `get_insurance_status` publishes `adjusterService`, `rmaDeadlines`, `policies` (with `holdActive`/`holdCleared`), `policyCount`, `totalPremiumCents`, `nonCropPolicies`, `coverageBasis`. |
| Handler | `observe.ts#get_insurance_status.invoke`; policies spread from `state.insurance.policies` with derived hold flags. |
| Engine helpers | `insurance-engine.ts#policyDeadlineDay`, `#RMA_INSURANCE_DEADLINES`, `#INSURANCE_ADJUSTER_SERVICE`; `observe-alerts.ts#namedDeadlines`, `#scheduledDeadline`, `noticeEnablingTool`, `resolveEnablingTool`. |
| Persisted state | `state.insurance.policies`, `state.notices`, `programsState.applications/funds`. |
| Observation / alerts | Deadlines: RMA sales-closing/enrollment, acreage-report/`file_acreage_report`, premium-due, Dec-10/`report_crop_loss`, plus per-policy deadlines; alerts/codes `INSURANCE_CLAIM_FILED`, `INSURANCE_CLAIM_LATE`, `INSURANCE_CLAIM_BLOCKED`, `INSURANCE_CLAIM_DENIED`, `INSURANCE_FRAUD`, `INSURANCE_COVERAGE_VOID`, `PREVENTED_PLANTING_*` → enabling tool `appeal_insurance_denial` for the denial codes (`observe-alerts.ts` code→tool map ~4502). |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Position and terms disclosed | `get_insurance_status` returns every policy with premiums, coverage level, subsidy, deadlines, `holdActive`/`holdCleared`, plus RMA deadlines and adjuster descriptor. | source-verified |
| Next payment/deadline and enabling tool | `namedDeadlines` pushes `insurance:rma:*` deadlines (enabling tools `enroll_insurance`, `file_acreage_report`, `report_crop_loss`) and per-policy sales-closing/acreage/premium-due rows; premium due auto-bills at Night (no enabling tool needed). | source-verified |
| Denials are appealable | Denial/block notices carry `appeal_insurance_denial` via the code→enabling-tool map; `findInsuranceClaimDenial` resolves a persisted denial or a blocked claim notice. | source-verified |
| APH-history readout is stale | `get_insurance_status.coverageBasis` hard-codes `aphHistory: []`, `aphSource: 'rma_profile'` and the note "no multi-year production history is modeled", while `enroll_insurance` derives APH from `harvestYieldsBefore` (≥4 years) and stamps `aphHistoryYears`. An agent cannot see that APH is state-derived. → **CI-F**. | source-verified |
| Enabling-tool integrity | `validateRegisteredToolReference` / `installRegisteredToolNames` validate notice hints against provider-visible names; unknown hints are dropped rather than shown. | source-verified |

## Open items

- **CI-F (Low)** — derive `aphHistory`/`aphSource`/note from persisted history (`aphHistoryYears`, `harvestYieldsBefore`) instead of hard-coding the catalog-only readout.
