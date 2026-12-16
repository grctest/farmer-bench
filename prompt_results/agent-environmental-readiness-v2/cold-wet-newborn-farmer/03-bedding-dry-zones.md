# Stage 3 - Bedding and dry zones

## What works (source-verified)

- `herdDiscipline` (livestock-husbandry.ts) enforces bedding clearance: stale bedding costs condition/health for bedding-sensitive species after `BEDDING_DRY_DAYS` (7) days, and `winterBeddingShortfall` prices freezing-weather bedding gaps.
- Bedding refreshes are recorded on the care ledger, and `beddingDryFor(herd, clockOrdinal)` reads the age from the absolute ordinal.
- Bedding can be bought/allocated and straw baled, so the agent can act.

## Gaps for an agent

- **The bedding-dry window is contradictory.** Settlement (`beddingDryFor`)
  treats bedding as dry for `BEDDING_DRY_DAYS` = 7 days, while the newborn alert
  (`observe-alerts.ts` line ~1781) computes
  `clock.day - beddingDay <= 2`. The same herd is "dry" for one reader and "wet"
  for the other, and the alert ignores the year index: after a year rollover
  `clock.day - beddingDay` goes negative, which the `<= 2` test treats as dry
  forever (High).
- The window is a single global constant, not species-specific, though bedding sensitivity is per species (Low).

## Fix

Export one predicate (`beddingDryFor`) and use it in the alert, computing age on the absolute ordinal (`yearIndex * 365 + day`). Publish the window in the herd readout.
