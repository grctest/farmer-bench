# Stage 7 — Per-specialist cap

Spamming one specialist is blocked by a per-year cap; a global record cap can exhaust the seam earlier. **Works with seam — findings F1, F3.** [source-verified] [runtime-probed]

- Per-specialist: `MAX_CONSULTS_PER_SPECIALIST = 6`, counted on `requestedYearIndex === clock.yearIndex`; exceeding returns `RECORD_CAP_EXCEEDED` (`src/farmbench/engine/consultation.ts:96,380-388`). Probe constant `= 6`. [runtime-probed]
- Global: `MAX_CONSULTATIONS = 24` checked via `requests.length >= MAX_CONSULTATIONS` (`:90,377-379`). `consultationsFor(state)` returns **all** stored requests with no year filter and no pruning (`:276-281`), so year 2 inherits year 1's count. The comment at `:92-94` claims the cap "leaves second-year headroom", which the global cap contradicts (F1).
- Near year end, `arrival.yearIndex > clock.yearIndex` rejects the booking outright (`:408-419`), so a lawyer (lag 6) after day 359 is unbookable (F3).
- Duplicate briefs are deduped within a 90-day window (`:101-102,356-376`). [source-verified]
