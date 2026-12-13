# Stage 3 - Follow-ups

Source-only: no probe. Claims **source-verified**.

Symbols: `advanceLabourComplianceNight` and `labourFollowUpPenaltyCents` (`src/farmbench/engine/labour-compliance.ts`), `payrollPenaltyNight` (`src/farmbench/engine/finance/payroll-night.ts`), caller `labor-system.ts#runNightDomainPasses` and the finance composer (`finance-system.ts`).

| Check | Source-verified behaviour |
| --- | --- |
| Once-per-year follow-up | Each late filing record is charged at most once per year: `penalizedYears` is appended, and the charge is `max(0, followUp - record.penaltyCents)` so it cannot exceed the 2-day follow-up amount. |
| `penalizedYears` persistence | Stored on the filing record; validated by `assertStateInvariants` (labour-compliance block). |
| Night caller | `runNightDomainPasses` (labor system, Night, both owner-only and crew farms) and the finance composer for payroll. |
| No duplicate daily charges | The unfiled marker `labour_filing_unfiled:<year>:<id>` blocks repeats. |
| Amount for a never-filed obligation | `advanceLabourComplianceNight` charges `compliancePenaltyCents(day - dueDay, ...)` on the first Night after the due day (e.g. 1,500 cents one day late), then the marker blocks any further charge - the cap (45,000) is never accrued unless the agent files late. `payrollPenaltyNight` independently charges the 2-day follow-up if the marker is absent (no labour-compliance seam). |
| Second authority interaction | If the farm has no labour-compliance seam, `payrollPenaltyNight` charges the follow-up and writes the marker. `fileLabourFiling` later reads `obligations` (none) and charges the full late penalty again, so the agent pays both (LC-2). The status tool exposes `unfiledMarkers`/`obligations` but not the payroll-night charge. |

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective partial, Observable partial, Settled partial, Repeatable pass.

Stage verdict: **partially functional** - bounded once, but the penalty does not accrue toward the published cap (LC-1) and the two Night authorities can both charge for the same unfiled filing (LC-2).
