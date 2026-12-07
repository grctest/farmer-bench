# Findings and fixes

Ranked Critical / High / Medium / Low. Setup: seed 42, current ruleset, "standard diversified farm", 365 days, runtime not re-probed.

## CRE-01 (High) — Crew economics unproven
- Evidence class: source-verified absence / historical.
- File/symbol: `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots`, `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- Why: The prompt's own notes flag crew economics as unproven. Source proves hands add capacity (`capacity.ts:635`), but nothing proves the added wages/hiring/comp/compliance cost is repaid. No committed fixed-seed 365-day crew artifact exists in this audit.
- Exact fix: Add a committed fixed-seed (42) 365-day crew fixture that records payroll, hiring, comp, compliance and completed work, and assert `scoreFarmRun` NAV delta is positive for a foreman-led team; publish it in `lat.md/agent-readiness.md`.
- Positive regression: a seeded run with 2 foremen + 8 hands completes delegated work, settles payroll, and ends with NAV above the solo baseline.
- Negative regression: a run with the same crew but no delegated work must show NAV below the solo baseline (costs without output).

## CRE-04 (Medium) — Compliance status hides charged unfiled penalties
- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/compliance.ts#get_labour_compliance_status` (data block `:933-955`); markers written at `src/farmbench/engine/finance/payroll-night.ts:35` and `src/farmbench/engine/labour-compliance.ts:406`.
- Why: Night charges `labour_filing_unfiled:<year>:<id>` penalties and records them in `programsState.applications` / `compliance.obligations`, but the status tool returns only requirements, filings, ppe, allocation, hazard factor and liability previews. An agent polling status cannot see penalties already charged (only `observe-alerts.ts:3227` exposes the markers).
- Exact fix: In `get_labour_compliance_status`, add `unfiledMarkers: (state.programsState?.applications ?? []).filter(m => m.startsWith('labour_filing_unfiled:'))` and `obligations: state.extendedSystems?.labourCompliance?.obligations ?? []`.
- Positive regression: after an overdue unfiled year, status lists the marker and charged cents; filing the requirement clears it.
- Negative regression: a filed requirement must never appear as an unfiled marker.

## CRE-L1 (Medium) — Status views truncate delegated tasks to the last 50
- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/delegation.ts#delegationView` (`:140`), `src/farmbench/tools/registry/delegation.ts#get_task_queue` (`:151`), `#get_delegation_status` (`:362`).
- Why: `slice(-50)` keeps only the newest 50 tasks. On a large crew with many completed tickets, older still-open tasks can silently disappear from every status surface, so the owner may miss an unreviewed critical task before Night fails it closed.
- Exact fix: Filter to non-terminal tasks before slicing, or return all open tasks plus the last 50 terminal ones: `.filter(t => t.status !== 'verified' && t.status !== 'done').concat(terminal.slice(-50))`.
- Positive regression: 60 tasks where an old open task exists still returns that task.
- Negative regression: terminal history remains bounded to 50 entries.
