# Stage 11 - Observation and the next enabling tool

Verdict: **Fully functional** (one Low: the treat alert names `spray_field` even when the conflict hold will refuse it, AGR-06).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Pending consult / reply day | `consultationAlerts` emits per-request events with `arrivalDay`, `arrivalYearIndex`, `briefQuality`, `costCents` | source-verified: `src/farmbench/engine/consultation.ts:1329-1370`; spread at `src/farmbench/engine/observe-views.ts:4410` |
| Budget used | alerts carry `used/max` and `perSpecialist/maxPerSpecialist`; status carries the same | source-verified: `consultation.ts:1333-1345`; `src/farmbench/tools/registry/consultation.ts:188-195` |
| Conflict flag disclosed | record and status carry `conflictOfInterest`/`conflictNoted` | source-verified: `src/farmbench/tools/registry/consultation.ts:220-235` |
| `CONSULT_REPLY_READY` notice | emitted at Night per due reply | source-verified: `consultation.ts:683-694` |
| Suggestion vocabulary | one of the five values; invariant-checked | source-verified: `consultation.ts:170-190`; `src/farmbench/engine/state/invariants-extra.ts:1485-1497` |
| Low confidence -> verification | `confidence < 0.6` override | source-verified: `consultation.ts:570-575` |
| Conflict -> verification | partial (AGR-03) | source-verified: `consultation.ts:628-633` |
| Concrete next tool | treat -> `spray_field`, change_plan -> `record_crop_plan`, investigate -> `scout_field`, seek_second_opinion -> `resolve_second_opinion`, no_action -> `none` | source-verified: `consultation.ts:1112-1128` |
| Next tool agrees with the hold | **no**: a conflicted treat alert says `spray_field`, while `spray_field` then returns `BELOW_ACTION_THRESHOLD` pointing at `resolve_second_opinion` (AGR-06) | source-verified: `consultation.ts:1112-1128`; `field-work-resistance.ts:240-263` |

## Notes

- The alert is advisory but should name the tool that will actually be accepted; the conflict hold is the mismatch.
