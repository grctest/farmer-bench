# Stage 1 — Orientation

**Verdict: fully functional.** Deadlines, filed records, PPE allocation and the hazard multiplier are exposed before a deadline.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_labour_compliance_status` (compliance domain, phase `*`), `get_safety_status`, `get_upcoming_obligations`, `get_observation` | source-verified |
| Reachable | pass | read-only, no prerequisites | source-verified |
| Executed | pass | status handler reads persisted `labourCompliance`, `programsState` markers, PPE allocation | source-verified |
| Effective | pass | returns `requirements`, `filings`, `ppe`, `ppeAllocation`, `ppeHazardFactor`, `unfiledMarkers`, `obligations`, `chargedUnfiledPenaltyCents`, `liabilityPreviews` | source-verified |
| Observable | pass | due days and annual liability previews per filing; hazard factor; payroll deadline via labour state | source-verified |
| Settled | n/a | read-only | source-verified |

## Trace

- Tool/schema: `get_labour_compliance_status` (`src/farmbench/tools/registry/compliance.ts:982`), `get_safety_status` (`src/farmbench/tools/registry/observe.ts:1446`), `get_upcoming_obligations` (`src/farmbench/tools/registry/finance.ts:1123`).
- Handler/engine read: `ppeStatus`, `ppeHazardFactor`, `labourFilingAnnualLiabilityCents` from `src/farmbench/engine/labour-compliance.ts`; `buildObservation` (`src/farmbench/engine/observe.ts`).
- Persisted state: `extendedSystems.labourCompliance.{filings,ppe,obligations}`, `programsState.applications` markers, `labour.wagesPayableCents`/`payrollDueDay`/`payrollOverdueDays`.
- Observation/alert: `LABOUR_FILING_OVERDUE` notice carries `enablingTool: 'file_labour_compliance'`.
- Ledger/NAV: none at this stage.

## Notes

The status tool is unusually complete: it discloses the marker list behind the Night charge, so an agent can see that an unfiled obligation was assessed. It does not explain that the assessment is frozen (LC-1).
