# Stage 2 — Date arithmetic

**Claim under test:** trace `infoNotExpired` and `offsetInfoDays` to see how validity is computed.

**Source-verified.** `src/farmbench/engine/info-state.ts#infoNotExpired` (lines 285–293) compares absolute days with `<=`, so an item expiring today is still current — matching `lat.md/information-programs.md#Information dating` line 53. `#offsetInfoDays` (lines 296–305) accepts signed integer offsets, computes `max(0, yearIndex*365 + day - 1 + days)` and wraps into the next year; it rejects non-integers. `#addInfoDays` (lines ~265–277) rejects negative input ("information day offset must be non-negative"), so the two helpers serve different purposes. `#compareInfoDates` (lines 280–282) orders on the absolute day.

**Live callers (verified):** `infoNotExpired` → `src/farmbench/engine/imagery.ts#imageryFresh` line 95, `src/farmbench/engine/info-sensors.ts#activeSensors` line 150, `src/farmbench/engine/info-subscriptions.ts` line 128, `src/farmbench/engine/letters.ts` line 126, `src/farmbench/tools/registry/machinery.ts` line 1047, `src/farmbench/tools/registry/info-advice.ts` line 189. `offsetInfoDays` → `tools/registry/info-advice.ts` line 497. No stale symbol.

**Runtime-probed.** In the imagery sweep, `imageryFresh` was `true` at `daysToExpiry: 2` and `false` at `daysToExpiry: -1`, consistent with inclusive `<=`.

**Verdict:** PASS — single shared authority, inclusive boundary, live callers.
