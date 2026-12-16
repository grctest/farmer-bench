# Stage 5 - Forecast arming

## What works (source-verified)

- `src/farmbench/engine/water-operations.ts#armFrostProtection` books a priced
  Evening arm (18,000 cents via `FROST_PROTECTION_COST_CENTS`), refuses an
  already-contained field or insufficient cash, stores a target year/day and is
  surfaced through `manage_water_ops`
  (`src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`).
- `#advanceWaterOpsNight` resolves due arms against the seeded `tMinC`, using
  `frostGuardActiveOn` so a stronger previous-night guard is never overwritten,
  and applies `frostProtectionOutcome` (max survival 0.85).
- `MAX_FROST_ARMS_PER_NIGHT` = 4 caps arms per night and the cap is reported in
  the result (`capacity`), resolving the former C-04.
- Eligibility is state-derived: `frostProtectionEligibility` refuses a bare
  field, a non-tender crop, or a forecast above hardiness + 3 C
  (`lat.md/catalog-domains.md#Water, sensors, and contracts`).

## Gaps for an agent

- **Arm records are never pruned.** `FrostArmRecord`s accumulate in
  `extendedSystems.waterOperations.frostArms` (bounded only by the invariant
  list cap), so a season of nightly arms grows state and the status readout
  without releasing resolved records (Medium).
- The one-night offset (stage 3) means "arm tonight for tonight" can miss.
- The 4-arm cap is per night; with many fields the agent must choose, but no
  readout ranks fields by expected loss (Low).

## Verdict

**Reachable and functional**; bookkeeping and timing need tightening.
