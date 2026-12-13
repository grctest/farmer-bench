# Stage 11 - Observation and the next enabling tool

Verdict: **Fully functional** (one Low: the pending alert names the action tool before the reply is ready, VET-09).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Pending consult and reply day | `consultationAlerts` emits an event alert per unresolved request with `arrivalDay`, `arrivalYearIndex`, `briefQuality`, `costCents` and the enabling tool | source-verified: `src/farmbench/engine/consultation.ts:1329-1370`; spread into observation at `src/farmbench/engine/observe-views.ts:4410` |
| Budget used 24/6 | alerts carry `used/max` and `perSpecialist/maxPerSpecialist`; status carries `requestsUsed` and `perSpecialistUsed` | source-verified: `consultation.ts:1333-1345`; `src/farmbench/tools/registry/consultation.ts:188-195` |
| Suggestion disclosed | advice alerts carry `suggestion` and `confidence` | source-verified: `consultation.ts:1366-1390` |
| `CONSULT_REPLY_READY` notice | emitted at Night for each newly due reply | source-verified: `consultation.ts:683-694` |
| Suggestion vocabulary | one of the five published values (invariant-checked) | source-verified: `consultation.ts:170-190`; `src/farmbench/engine/state/invariants-extra.ts:1485-1497` |
| Low confidence -> seek second opinion | `confidence < 0.6` override | source-verified: `consultation.ts:570-575` |
| Conflict -> seek second opinion | vet has no conflict; the crop-only override does not apply | source-verified: `consultation.ts:36-43,628-633` |
| Concrete next tool | health requests map to `manage_livestock action=call_vet` | source-verified: `consultation.ts:1112-1114` |
| Next tool only when ready | **no**: `consultEnablingTool` ignores arrival, so the pending alert already says to use `call_vet` before the reply exists | source-verified: `consultation.ts:1112-1114,1348-1365` (VET-09) |

## Notes

- The ready-reply advisory (S-03 in older reports) is present in current source: both the pending alert and the advice alert are emitted for the vet, and the Night notice marks arrival. The older caveat does not reproduce as described.
- The per-specialist counter in the alert is a lifetime count against a per-year cap (VET-01), so the observation can overstate exhaustion.
