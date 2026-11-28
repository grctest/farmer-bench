# Stage 2 — Age proxy

`machineAgeYears` derives whole years from engine hours and is used by both resale and auction settlement; a calendar-date authority now supersedes it when stamped.

**Verified `[SV]`.** `machineAgeYears` (`engine/machinery.ts:1450-1456`) returns `floor(engineHours/1000)` for non-null hours, else 0. `realisticResaleValueCents` calls it at `:488` when no `asOf` date is supplied; `machineAgeYearsAt` (`:1465-1496`) uses acquisition year/day and falls back to the hours proxy when stamps are missing. Auction settlement passes `machineAgeYearsAt` at `:1593`. Seed-1 opening machines have no acquisition stamps, so aging is hours-derived `[SV]`.

**Fix.** None for the helper itself; ensure the sell-side quote and observation both pass the same `asOf` clock (see prompt 48 F-03).
