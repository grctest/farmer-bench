# Stage 4 - Bedding

## What works (source-verified)

- `WINTER_BEDDING_MULTIPLIER` (1.5) raises daily bedding demand in winter
  inside `winterRationForHousing`
  (`src/farmbench/engine/grazing.ts`:140-141, 627-628), and the farm-wide
  draw consumes `straw-bedding` inventory and posts its value
  (`src/farmbench/engine/livestock.ts`:438-446, 487-518).
- Bedding condition is persisted and ages; stale bedding in freezing weather
  drives a health/output debit for bedding-sensitive species
  (`src/farmbench/engine/livestock-husbandry.ts#winterBeddingShortfall`:
  799-816, applied at 584-594), and `mastitisRiskFromBedding` prices dairy
  risk from stale bedding (`src/farmbench/engine/livestock-tick.ts`:1078).
- Bedding can be refreshed through `husbandry_task task=bedding`, and straw
  can be baled from residue (`bale_straw`) or bought.

## Gaps for an agent

- **The inventory shortfall only hurts poultry.** `beddingShort` feeds a
  0.25 health debit for layers/broilers only
  (`adjustedHealthPct`, livestock-tick.ts:371-390); ruminants get a notice but
  no direct penalty, although the notice says "housed stock health is
  slipping" (livestock.ts:520-534) (Medium, N6).
- **The bedding care task is free and consumes no straw**, yet it resets the
  age-based winter penalty (`src/farmbench/engine/care.ts`:69-75, 559-561).
- **A herd that has never been bedded escapes the winter penalty**:
  `winterBeddingShortfall` needs a non-null bedding age
  (livestock-husbandry.ts:804-809), while bedding once and letting it age is
  penalized (Medium, N6).
- **`beddingShort` is a boolean**, not a days-of-cover figure, so purchases
  cannot be planned ahead of the shortfall (Low).
- **The winter multiplier is a flat 1.5x**, independent of temperature,
  precipitation or wind (Low, N12).
- `WINTER_BEDDING_SHORT` has no enabling-tool mapping while `BEDDING_SHORT`
  does (`src/farmbench/engine/observe-alerts.ts`:4508), so the winter notice
  arrives passive (Low, N15).

## Verdict

**Partially functional**: straw is consumed and stale bedding is penalized,
but the inventory path, the care task and the penalty path do not share state.
