# Stage 2 — Deadstock clock

Question: does `deadStockDeadlineHours` produce a live, enforceable deadline the agent can act on?

## What works

- **source-verified** `deadStockDeadlineHours(severity)` interpolates `DEAD_STOCK_DEADLINE_MIN_HOURS` 24 to `DEAD_STOCK_DEADLINE_MAX_HOURS` 72 by condition severity (0..1), rejecting out-of-range input (`src/farmbench/engine/waste-system.ts:350-360`).
- **source-verified** `deadStockCompliance(severity, hoursElapsed)` compares elapsed hours to that deadline (`:363-371`).
- **source-verified** Live callers: `deadStockDisposalStatus` (fine/notice, `livestock-husbandry.ts:1480-1500`), `staleDisposalClock` (the Night compounding clock, `:1560-1580`), and observation/preview (`observe-views.ts:1598`, `livestock-husbandry.ts:1580-1620`).
- **source-verified** `disposalCompoundingNight` runs in the finance Night chain (`finance-system.ts:176`; `finance/lifecycle-night.ts:42`), posting a geometric charge up to the cap, cutting neighbour standing and seeding an enteric outbreak.

## What is broken

- **source-verified** The clock pairs death movements to completed `dispose` care tasks purely by ordinal (`pairedDisposalClear`), so a disposal recorded on the same day as a different death can clear the wrong one; there is no per-animal id pairing.
- **source-verified** Severity is read from the herd's current health/disease, not the state at death, so a herd that recovers gets a longer deadline retroactively.

Fix: pair disposal to a specific death id and freeze the severity at death.
