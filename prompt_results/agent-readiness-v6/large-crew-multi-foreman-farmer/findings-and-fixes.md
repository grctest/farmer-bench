# Findings and fixes

Ranked Critical / High / Medium / Low. Setup: seed 42, current ruleset, "standard diversified farm", 365 days, runtime not re-probed.

## CRE-01 (High) — Crew economics unproven
- Evidence class: source-verified absence / historical.
- File/symbol: `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots`, `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- Why: The prompt's own notes flag crew economics as unproven. Source proves hands add capacity (`capacity.ts:635`), but nothing proves the added wages/hiring/comp/compliance cost is repaid. No committed fixed-seed 365-day crew artifact exists in this audit.
- Re-verified: `schedulableCrewSlots` still exists (`capacity.ts:635`) and `scoreFarmRun` (`scoring.ts:1028`); no committed fixed-seed crew artifact was found in the workspace. Disposition: **Needs-runtime** - source cannot settle net-positive crew economics, so the original evidence class is kept.
- Exact fix: Add a committed fixed-seed (42) 365-day crew fixture that records payroll, hiring, comp, compliance and completed work, and assert `scoreFarmRun` NAV delta is positive for a foreman-led team; publish it in `lat.md/agent-readiness.md`.
- Positive regression: a seeded run with 2 foremen + 8 hands completes delegated work, settles payroll, and ends with NAV above the solo baseline.
- Negative regression: a run with the same crew but no delegated work must show NAV below the solo baseline (costs without output).

## CRE-04 (Medium) — Compliance status hides charged unfiled penalties
- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/compliance.ts#get_labour_compliance_status` (data block `:933-955`); markers written at `src/farmbench/engine/finance/payroll-night.ts:35` and `src/farmbench/engine/labour-compliance.ts:406`.
- Why: Night charges `labour_filing_unfiled:<year>:<id>` penalties and records them in `programsState.applications` / `compliance.obligations`, but the status tool returns only requirements, filings, ppe, allocation, hazard factor and liability previews. An agent polling status cannot see penalties already charged (only `observe-alerts.ts:3227` exposes the markers).
- Re-verified: `get_labour_compliance_status` data still omits the markers and obligations (`compliance.ts:933-955`); markers are written at `payroll-night.ts:35` and `labour-compliance.ts:406`; `observe-alerts.ts` reads them at `:3228` (original citation `:3227` is off by one). `state.extendedSystems.labourCompliance.obligations` exists (`labour-compliance.ts:105`), so the proposed fix is valid (source-verified).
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
- Re-verified: `delegationView` still slices `-50` (`delegation.ts:140`), `get_task_queue` filters by the requested status and then slices `-50` (`registry/delegation.ts:145-151`), and `get_delegation_status` maps `view.tasks` (`:362-368`) - so all three surfaces share the truncation (source-verified). Fix is valid as written; it should be applied in `delegationView` so every consumer inherits it.

## Enhancement pass summary

Re-derived against current source (no runtime; seed 42 / current ruleset / "standard diversified farm" / 365 days not executed).

| Finding | Disposition | Evidence |
|---|---|---|
| CRE-01 | Needs-runtime (kept, High) | `capacity.ts:635`, `scoring.ts:1028`; no committed run artifact |
| CRE-04 | Confirmed (marker read line corrected to `observe-alerts.ts:3228`) | `compliance.ts:933-955`, `payroll-night.ts:35`, `labour-compliance.ts:406`, `:105` |
| CRE-L1 | Confirmed | `delegation.ts:140`, `registry/delegation.ts:151`, `:362` |

Counts: 2 confirmed, 0 corrected, 0 invalidated, 0 new; 1 needs-runtime (CRE-01). No proposed fix was found to regress another consumer; CRE-L1's fix belongs in the shared `delegationView`.
