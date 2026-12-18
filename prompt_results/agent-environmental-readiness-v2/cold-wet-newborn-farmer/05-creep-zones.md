# Stage 5 - Creep zones

Re-audit: static source read, no runtime probe.

## What works (source-verified)

- `src/farmbench/engine/livestock-ration.ts#assessCreepZone` (lines 688-704)
  returns `CREEP_OK` with no loss when warmed, otherwise `CREEP_CHILLED`
  losing `max(1, ceil(pigletsBorn * 0.25))`.
- It is applied in the Night husbandry pass for swine herds that calved this
  tick or are within 21 days of birth (`creepDue`,
  `src/farmbench/engine/livestock-husbandry.ts` lines 460-472), and
  `creepZoneWarmed` is a persisted herd field settable through
  `manage_livestock action=microclimate` (2,000 cents on change,
  `registry-livestock-husbandry.ts` lines 1198-1304).
- The welfare score reads the creep facility
  (`src/farmbench/engine/livestock-welfare.ts` lines 121-141).

## Gaps for an agent

- **Inert for tracked animals** (Medium - M1): `HerdDetailTickInput` has no
  creep field (`src/farmbench/engine/livestock-detail-tick.ts` lines 39-63) and
  the detail path has no creep read, so warming the zone changes no tracked
  animal's fate; only aggregate head moves.
- **Wrong cohort and wrong night** (Medium - N3): `creepDue` keys on
  `daysSinceBirth`, which is the dam's age and never resets at farrowing
  (`src/farmbench/engine/livestock-tick.ts` lines 791-794, 1037-1040). The
  check therefore runs once on the farrowing tick - before the litter exists
  (birth at lines 1829-1833) - and never during the 21-day window.
- **Herd-head fallback** (High, folded into N1): `newbornHeadFor(herd,
  herd.head)` returns the whole herd when no newborn seam exists, so an
  unwarmed zone can remove 25% of adults, repeated each night for a herd with
  `daysSinceBirth <= 21`.
- **Housing default not wired** (Medium - N4): `defaultCreepZoneWarmed` is
  `true` for confinement/freestall/brooder (`src/farmbench/engine/housing.ts`
  lines 171-180, 221-268) but is read only by welfare; the herd field stays
  undefined and the loss path treats undefined as chilled, so welfare says
  "adequate" while piglets are lost.
- The loss is an all-or-nothing 25% of a count; there is no temperature curve
  and no partial protection (Low, folded into M3/N1).

## Fix

Drive the check from the live newborn cohort after the birth is recorded,
route creep warmth and zone temperature through `advanceHerdDetail` so tracked
piglets can die or survive on their own exposure, seed the herd field from the
housing default, and grade the loss by measured zone temperature rather than a
boolean.
