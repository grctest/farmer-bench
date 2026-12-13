# Stage 5 - Booking, lead time and capacity

Verdict: **Partially functional** (ACT-03: the global 24 cap is lifetime).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| One trackable consultation | record `CONSULT-<year>-<day>-<index>` appended to `extendedSystems.consultations.requests` | source-verified: `src/farmbench/engine/consultation.ts:436-450` |
| Unique ids | id includes the current request count; invariant rejects duplicates | source-verified: `consultation.ts:436-450`; `src/farmbench/engine/state/invariants-extra.ts:1444-1448` |
| Night counts down to ready | `advanceConsultationNight` resolves at the arrival ordinal | source-verified: `consultation.ts:527-545`; `src/farmbench/engine/finance-system.ts:196` |
| Reply exactly at the fifth night | arrival = request day + 5; Night of that day resolves | source-verified: `consultation.ts:415-418,527-545` |
| Duplicate requests rejected | requestKey and identical-brief-within-90-days -> `DUPLICATE_CONSULT` | source-verified: `consultation.ts:356-387` |
| Double-booking/double-billing | each accepted request is a separate paid record; duplicate keys prevent the same request twice; no idempotency on a *different* brief | source-verified: `consultation.ts:356-387,452-475` |
| Integer day arithmetic | `addInfoDays` on absolute days, wraps at 365 | source-verified: `src/farmbench/engine/info-state.ts#addInfoDays` |
| Global cap resets/prunes | **no** (24 lifetime) | source-verified: `consultation.ts:95,388-391,1412-1435` (ACT-03) |
| Per-specialist readout is per-year | **no** | source-verified: `src/farmbench/tools/registry/consultation.ts:188-195` (ACT-03) |

## Notes

- The per-specialist cap is per year, so the sixth accountant consult of a year is refused without charge; the global cap is independent and permanent.
