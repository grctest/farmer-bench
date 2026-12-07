# Stage 3 — Follow-ups

Persona question: does `advanceLabourComplianceNight` charge one bounded follow-up per year on late records, persist `penalizedYears`, have a Night caller, and avoid duplicate daily charges?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | engine function called from the labor Night pass |
| Reachable | Pass | only when a late filing or unfiled obligation exists |
| Executed | Pass (source-verified) | `labor-system.ts:522` |
| Effective | Partial (F-83-2) | follow-up net of already-charged penalty; unfiled branch duplicated in payroll-night |
| Observable/recoverable | Pass | `LABOUR_FILING_OVERDUE` notice with `enablingTool` (`labour-compliance.ts:434-445`) |
| Settled/durable | Pass (source-verified) | `penalizedYears` persisted; marker prevents repeats |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** no public tool; Night engine pass.
- **Registration/availability:** labor system Night.
- **Handler/engine:** `advanceLabourComplianceNight` (`labour-compliance.ts:360`).
- **Engine mutation:** for filed-late records: `max(0, followUp - record.penaltyCents)` charged once per year, then `penalizedYears += year` (`:371-395`); for unfiled requirements past due: charges `compliancePenaltyCents(day - dueDay)` and pushes marker + `LabourObligationRecord` (`:396-446`).
- **Scheduler/Night caller:** `labor-system.ts:522`; competing `payrollPenaltyNight` at `finance-system.ts:175`.
- **Persisted state/invariants:** marker `labour_filing_unfiled:<year>:<id>`; obligations list.
- **Observation/alert:** notices per requirement.
- **Ledger/NAV:** balanced `fines`/`cash`; cash refreshed from ledger (`:459-462`).
- **Source symbols:** `advanceLabourComplianceNight`, `labourFollowUpPenaltyCents`, `payrollPenaltyNight`.
- **Evidence class:** source-verified.

## Notes

F-83-2: because systems run labor before finance (`systems.ts:204/216`) and both passes share the marker, the payroll-night unfiled charge is shadowed; the reverse order would produce an unrecorded charge and a later double charge at filing. No daily duplicate was observed in the current ordering.
