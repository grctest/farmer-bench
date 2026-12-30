# Stage 3 — Plan and cash-flow evidence

**Requirement:** the farm plan and cash-flow inputs come from persisted state, not caller text.

**Outcome:** Partially functional (`source-verified`, not runtime-probed).

## End-to-end trace

| Layer | Symbol | Observed behaviour | Evidence |
|---|---|---|---|
| Public tool | `request_credit` (`src/farmbench/tools/registry/finance-credit.ts:239`) | Reads `farmPlanFiled` / `cashFlowProjectionFiled` from state (340-350); caller keys of the same name are added to `ignoredArgs` (317-322) | source-verified |
| Cash-flow evidence | `lenderFiledDocuments` (`src/farmbench/engine/lender.ts:630`), `resolveProjectionArtifact` (`src/farmbench/engine/consultation.ts:1892`) | A `cash_flow_projection` requires a year-stamped `lender_doc:cash_flow_projection:<consultId>` marker whose consultation is an accountant finance deliverable with quality ≥ `MIN_PROJECTION_QUALITY` and `basisYearIndex === clock.yearIndex` | source-verified |
| Writer | `file_lender_package` (`finance-credit.ts:745`) | Rejects a bare name or unresolved artifact with `MISSING_DOCUMENT`; persists only year-stamped verified keys | source-verified |
| Farm-plan evidence | handler branch `finance-credit.ts:345-350` | True when `state.extendedSystems.farmPlan.plans` is non-empty, or `lenderFiledDocuments` includes `crop_plan` (crop plans filtered to the current year in `lenderDocumentEvidence`, 220-230), or a `COMPLIANCE_FILED_PREFIX farm_plan:` marker exists | source-verified |
| Writer | `record_farm_plan` (`src/farmbench/tools/registry/farm-plan.ts:22`) → `recordFarmPlan` (`src/farmbench/engine/farm-plan.ts`) | Persists a year-stamped `FarmPlan` into `extendedSystems.farmPlan.plans` | source-verified |
| Downstream | `creditDecision` (`src/farmbench/engine/credit.ts:437-447`) | `cashFlowProjectionFiled !== true || farmPlanFiled !== true` → `FILING_REQUIRED` | source-verified |
| Readout | `get_credit_status` (`finance.ts:1355-1382`) | Re-derives both flags with the same helpers so a status query cannot report a different filing state | source-verified |
| Engine mutation | none in this stage | evidence is read only | source-verified |

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Caller booleans cannot set the flags | Yes — `cashFlowProjectionFiled` / `farmPlanFiled` are echoed in `ignoredArgs` | source-verified |
| Cash-flow projection requires a verified accountant artifact for the current year | Yes — `resolveProjectionArtifact` checks kind, quality and `basisYearIndex` | source-verified |
| Farm plan is persisted state | Yes — `extendedSystems.farmPlan.plans` | source-verified |
| Farm-plan flag is year-scoped | No — the branch tests only `plans.length > 0`, not `yearIndex === clock.yearIndex` (GDC-08) | source-verified |
| `COMPLIANCE_FILED_PREFIX` farm-plan / cash-flow markers have a live writer | No — no writer in `src/`; the branches are dead fallbacks | source-verified |
| The filing gates apply to `government_direct` | Yes | source-verified |
| The filing gates apply to `government_guaranteed` | No — its `creditDecision` branch never checks either flag (GDC-01) | source-verified |
| Evidence survives save/load | Yes — both are `programsState.applications` markers / `extendedSystems`, part of `FarmState` | source-verified |

## Determination

**Partially functional.** For `government_direct`, both evidence inputs are derived from
persisted state and a bare caller boolean is non-authoritative; the accountant artifact path is
properly fail-closed. The farm-plan branch is not year-scoped, and neither filing is required
for the guaranteed product.

