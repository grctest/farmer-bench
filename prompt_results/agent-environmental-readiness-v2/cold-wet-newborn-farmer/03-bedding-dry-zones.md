# Stage 3 - Bedding and dry zones

Re-audit: static source read, no runtime probe.

## What works (source-verified)

- `husbandry_task task=bedding` records `lastBeddingYearIndex`/`lastBeddingDay`
  on the care ledger (`src/farmbench/engine/care.ts` lines 542-578).
- `beddingDryFor(herd, clockOrdinal)` and `beddingAgeDays` compute the age from
  the absolute ordinal (`src/farmbench/engine/livestock-husbandry.ts` lines
  773-792).
- Stale bedding costs condition: `careStatus` charges 0.25/day past 7 days
  (`care.ts` lines 399-450, 457-470) and the Night tick applies it
  (`src/farmbench/engine/livestock-tick.ts` lines 564-578); winter stale bedding
  additionally costs health and output for bedding-sensitive species
  (`livestock-husbandry.ts` lines 584-594, 794-816).
- Bedding can also be cleared by `clean`/`pen_cleaning`, and the herd detail
  carries the ordinal-based `beddingAgeDays`
  (`src/farmbench/engine/observe-views.ts` line 4795).

## Gaps for an agent

- **The dry window has multiple conflicting authorities** (High - H1):
  - settlement: `beddingDryFor`, 7 days on the ordinal
    (`livestock-husbandry.ts` lines 773-792);
  - care/welfare: literal 7 on the ordinal (`care.ts` line 469;
    `src/farmbench/engine/livestock-welfare.ts` lines 147-154);
  - herd observation: `clock.day - beddingDay` vs 7
    (`observe-views.ts` lines 4202-4212);
  - newborn alert: `clock.day - beddingDay <= 2`
    (`src/farmbench/engine/observe-alerts.ts` lines 1789-1791).
  The two raw-day readers break after a year rollover (negative age reads as
  dry) and can disagree with each other and with settlement in the same
  observation (`herds[].beddingDry` vs `herdCare[].beddingAgeDays`).
- The window is one global constant, not species-specific, although bedding
  sensitivity is per species (`WELFARE_SPECIES_BANDS`,
  `livestock-husbandry.ts` lines 735-749) (Low - L2).
- Bedding is effectively free: 0.5 crew hours, zero cash, no straw lot and no
  wage account (`care.ts` lines 69-75; `animal-care.ts` lines 443-603), so the
  economic trade-off is missing (Low - N9).

## Fix

Use one exported predicate (`beddingDryFor`/`beddingAgeDays`) in every reader,
compute age on `yearIndex * 365 + day`, share `BEDDING_DRY_DAYS` instead of the
literal 7, publish the window, and charge bedding material or a published cash
cost.
