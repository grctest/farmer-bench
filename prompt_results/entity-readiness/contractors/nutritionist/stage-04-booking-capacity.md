# Stage 4 - Booking, lead time and capacity

Verdict: **Partially functional** (NUT-04: lifetime global cap and lifetime per-specialist readout).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Global cap 24 | `requests.length >= MAX_CONSULTATIONS` -> `RECORD_CAP_EXCEEDED` | source-verified: `src/farmbench/engine/consultation.ts:95,388-391` |
| Per-specialist cap 6 per year | counts only the current `requestedYearIndex` | source-verified: `consultation.ts:392-398` |
| Invariant backs both | `assertConsultationState` | source-verified: `src/farmbench/engine/state/invariants-extra.ts:1438-1520` |
| Brief 12 chars | trimmed length check | source-verified: `consultation.ts:103,351-353` |
| Reply two days ahead | `addInfoDays` | source-verified: `consultation.ts:415-418` |
| Rejections without charge | caps/brief precede the fee | source-verified: `consultation.ts:351-353,388-398` |
| No forged reply | `suggestion` set only at Night | source-verified: `consultation.ts:527-722` |
| Activation path | status/alert expose the enabling tool | source-verified: `consultation.ts:1329-1390` |
| Global cap resets/prunes | **no** | source-verified: `consultation.ts:1412-1435` (NUT-04) |
| Readout is per-year | **no**, it sums lifetime requests | source-verified: `src/farmbench/tools/registry/consultation.ts:188-195` (NUT-04) |

## Notes

- Duplicate briefs within 90 days are also rejected (`DUPLICATE_CONSULT`), shrinking usable budget (`consultation.ts:356-387`).
