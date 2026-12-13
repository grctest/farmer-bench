# Stage 4 - Booking, lead time and capacity

Verdict: **Partially functional** (AGR-01: the global 24 cap is lifetime).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Global cap 24 | `requests.length >= MAX_CONSULTATIONS` -> `RECORD_CAP_EXCEEDED` | source-verified: `src/farmbench/engine/consultation.ts:95,388-391` |
| Per-specialist cap 6 per year | counts the current `requestedYearIndex` only | source-verified: `consultation.ts:392-398` |
| Invariant backs both | `assertConsultationState` | source-verified: `src/farmbench/engine/state/invariants-extra.ts:1438-1520` |
| Brief 12 chars | trimmed length check | source-verified: `consultation.ts:103,351-353` |
| Reply 3 days ahead | `addInfoDays` with lag | source-verified: `consultation.ts:415-418` |
| Exhaustion/short brief reject without charge | checks precede the fee | source-verified: `consultation.ts:351-353,388-398` |
| No forged reply | `suggestion` set only at Night | source-verified: `consultation.ts:527-722` |
| Queue has an activation path | status/alert expose the enabling tool | source-verified: `consultation.ts:1329-1390`; `src/farmbench/tools/registry/consultation.ts:150-175` |
| Global cap resets/prunes | **no**: resolved requests are never removed and cancel is only for unreplied ones | source-verified: `consultation.ts:1412-1435` (AGR-01) |
| Per-specialist readout is per-year | **no**: status counts lifetime requests | source-verified: `src/farmbench/tools/registry/consultation.ts:188-195` (AGR-01) |

## Notes

- Duplicate briefs within 90 days are also rejected (`DUPLICATE_CONSULT`), further shrinking usable budget (`consultation.ts:356-387`).
