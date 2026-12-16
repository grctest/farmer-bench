# Stage 2 — Dating primitives

Question: do `addInfoDays` and `offsetInfoDays` advance dates correctly across the 365-day clock?

## What works

- `src/farmbench/engine/info-state.ts#addInfoDays` converts to `yearIndex*365 + day - 1 + days` and back, rejecting non-integer or negative offsets; `#offsetInfoDays` accepts signed offsets and clamps at absolute day 0; `#compareInfoDates` orders on the same absolute day (source-verified, lines 311–349).
- They are used when artifacts are created: imagery expiry (`src/farmbench/engine/imagery.ts` line 195), advice read/decision expiry (`src/farmbench/tools/registry/info-advice.ts` lines 613–614; `src/farmbench/engine/market-advice.ts` lines 328–329), subscription and sensor expiry (`info-subscriptions.ts` line 109; `info-sensors.ts` lines 122/158).

## What is broken or missing

- `offsetInfoDays` has exactly one live caller: `provisionalLabelDay = offsetInfoDays(current, -lagDays)` in `info-advice.ts` line 613, a display label. No signal or read is dated with it, so the suspicion that it dates signals relative to the phase is not confirmed; it is a cosmetic helper (low).

## Evidence

- Source-verified: `info-state.ts`; grep over `src/farmbench` for both symbols.
