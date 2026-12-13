# Stage 4 - Booking, lead time and capacity

Verdict: **Partially functional** (VET-01: the global 24-record cap never resets or prunes).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Global cap 24 | `requests.length >= MAX_CONSULTATIONS` -> `RECORD_CAP_EXCEEDED` | source-verified: `src/farmbench/engine/consultation.ts:95,388-391` |
| Per-specialist cap 6 per year | counts only `requestedYearIndex === clock.yearIndex` | source-verified: `consultation.ts:392-398` |
| Cap enforcement in invariants | `assertConsultationState` rejects > 24 records and > 6 per `requestedYearIndex:specialistId` | source-verified: `src/farmbench/engine/state/invariants-extra.ts:1438-1520` |
| Brief 12 chars | trimmed length `< MIN_BRIEF_CHARS` -> `VALIDATION_ERROR` | source-verified: `consultation.ts:103,351-353` |
| Reply two days ahead | `addInfoDays(..., lagDays)` | source-verified: `consultation.ts:415-418` |
| Exhausted budget rejects without charge | both cap checks return before the fee/ledger code | source-verified: `consultation.ts:388-398,400-435` |
| Short brief rejects without charge | brief check is before the ledger | source-verified: `consultation.ts:351-353,415-435` |
| No forged reply | `suggestion`/`confidence` are written only by `advanceConsultationNight` | source-verified: `consultation.ts:527-722` |
| Reply queued with an activation path | booking returns id, cost and arrival day; status/alert expose the enabling tool | source-verified: `tools/registry/consultation.ts:150-175`; `consultation.ts:1329-1365` |
| Global cap resets or prunes | **no**: requests are never pruned; `cancelConsultation` works only on unreplied records, so resolved records accumulate forever | source-verified: `consultation.ts:1412-1435` (VET-01) |
| Per-specialist readout is per-year | **no**: `perSpecialistUsed` counts every retained request, not the current year, so year 2 can display 6/6 while the booking path would allow more | source-verified: `tools/registry/consultation.ts:188-195`; `consultation.ts:1330-1340` (VET-01) |

## Notes

- The per-year cap is intentional ("leaves second-year headroom"), but the global cap is lifetime, so the two budgets disagree about what resets.
- Duplicate briefs within 90 days are rejected (`DUPLICATE_CONSULT`), which further reduces usable capacity.
