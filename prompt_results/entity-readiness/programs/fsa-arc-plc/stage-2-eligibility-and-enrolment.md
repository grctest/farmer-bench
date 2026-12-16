# Stage 2: Eligibility and enrolment

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `apply_grant` admits `program_id: arc_plc` with `answers.election ARC|PLC`, `answers.crop`, optional `filedAcres`; `get_programs` reads eligibility | `src/farmbench/tools/registry/programs.ts:504-520`; `observe.ts:1304` |
| Reachable | Phase `M/A/E`, signup window enforced for post-legacy elections; no cash fee | `programs.ts:504`; `programs.ts:177-178` |
| Executed | Handler records `arc_plc:<ARC|PLC>:<crop>` and reads the acreage-report day from state | `programs.ts:504-520` |
| Effective | `fsaEligibility` gates Night payment; a rejected enrollment posts no ledger entry | `src/farmbench/engine/programs.ts#fsaEligibility` (`programs.ts:324-356`); `postFsaArcPlc` (`:1531-1560`) |
| Observable | Election crop list and eligibility reasons surface through `get_programs` | `observe.ts:1328-1348` |
| Settled | No cash moves at enrollment | `programs.ts:504` |
| Repeatable | One election per crop replaced on re-election; `fsaElectionDayFor` recovers the earliest recorded day | `programs.ts:146-185` |

## Trace and notes

- Eligibility reasons are `MISSED_ENROLMENT`, `MISSING_ACREAGE_REPORT`, `NO_BASE_ACRES`, `AGI_CEILING_EXCEEDED`, `CONSERVATION_NONCOMPLIANCE` (`programs.ts:305-355`).
- `fsaEligibilityForState` (`programs.ts:1025-1060`) is the state-derived caller used by both Night and readout; it is in the engine, not the tool registry, and the tool calls it.
- The AGI input is a proxy: `taxLastFiled?.incomeCents ?? cashCents` (`programs.ts:1052-1055`), not a computed adjusted gross income. It can misclassify a cash-rich but low-income farm. Recorded as F-03, not a stage failure: the gate exists and is state-derived, but the measured quantity is not AGI.
- A rejected enrollment leaves `programsState.applications` unchanged and posts nothing, so the rejection is non-destructive.

Findings: F-03.
