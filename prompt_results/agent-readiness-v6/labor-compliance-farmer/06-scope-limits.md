# 83 / Stage 6 — Scope limits

Requirement: the full-working-age assumption disables child-labour duties
**without** hiding minimum-wage/guest-worker duties, and no caller can
invent age-gated exemptions.

## Evidence matrix

| Gate | Trace | Evidence | Verdict |
|---|---|---|---|
| Closed filing set | `LABOUR_FILING_IDS` = minimum_wage_report, guest_worker_plan, pesticide_applicator_filing (`engine/labour-compliance.ts:20-24`); `isLabourFilingId` type guard (`:127-129`) | source-verified | Pass |
| Assumption stated in code | Module doc: "Everyone on the farm is assumed to be of full working age, so there are no child-labour duties" (`:14-19`); lat.md `compliance-trade#Employment compliance and PPE` states the same | source-verified | Pass |
| No caller exemption surface | `file_labour_compliance` handler reads only `filingId` (`tools/registry/compliance.ts:849-867`); no age/exemption argument is read anywhere in the handler or `fileLabourFiling(state, filingId, clock)` signature (`labour-compliance.ts:247-251`) | source-verified | Pass |
| Minimum-wage/guest-worker not hidden | Both ids are in `LABOUR_FILING_REQUIREMENTS` with due days and are returned by `get_labour_compliance_status` unconditionally (no domain/crew prerequisite on the tool entry, phase `*`) | source-verified | Pass |
| Unknown id rejection | Non-listed id → `VALIDATION_ERROR {filingId}`, state unchanged (`compliance.ts:852-854`) | source-verified | Pass |

## Stage verdict: Functional (source-level)

Child-labour duties are absent by the stated assumption; the two in-scope
duties (plus the pesticide-applicator record) remain unconditional, and
there is no caller-controlled exemption input.
