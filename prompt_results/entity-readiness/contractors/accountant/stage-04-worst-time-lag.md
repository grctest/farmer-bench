# Stage 4 - Worst time to engage and lag consequences

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| `advanceConsultationNight` advances the clock | it runs inside the Night finance composer with `context.completedClock` | source-verified: `src/farmbench/engine/finance-system.ts:143-200` |
| Reply not delivered early | resolves only at/after `arrivalYearIndex*365 + arrivalDay` | source-verified: `src/farmbench/engine/consultation.ts:527-545` |
| Late request cannot be backdated | `requestedYearIndex/Day` come from `clock`, never from arguments | source-verified: `consultation.ts:415-450` |
| Cross-year reply refused | `arrival.yearIndex > clock.yearIndex` -> `VALIDATION_ERROR`, no charge | source-verified: `consultation.ts:419-433` |
| Caller cannot supply a completion day | no such argument exists in the consultation schema | source-verified: `src/farmbench/tools/registry/consultation.ts:50-140` |
| Phase lock | the tool runs in M/A/E only | source-verified: `tools/registry/consultation.ts:39-48` |
| Too-late consequences | a request after day 360 can never reply in the same run year; a request day 26-30 arrives after the day-30 review close (but the day-275+ path stays open) | source-verified: `consultation.ts:419-433`; `lender.ts:38-44,120-128` |
| Too-early consequence | the projection's quality and basis are frozen at reply time; no refresh path exists | source-verified: `consultation.ts:585-598` |

## Notes

- The lag arithmetic is source-derived; no run was executed to observe a late reply.
