# 04 — Bedding

## Scope

`WINTER_BEDDING_MULTIPLIER`, bedding consumption, and allocation.

## What the design says

- `lat.md/livestock-systems.md#Nutrition and growth` and
  `#Welfare and husbandry`: husbandry penalties for wet/cold bedding for
  bedding-sensitive stock.
- `lat.md/community-welfare.md#Housing and pasture`: the welfare/bedding
  components of the welfare index.
- `lat.md/livestock-systems.md#Housing and grazing`: the housing facility and
  barn hygiene seams.

## What works

- `WINTER_BEDDING_MULTIPLIER = 1.5` (`grazing.ts:141`) is applied by
  `winterRationForHousing`: 0.5 kg/head/day baseline → **0.75 kg/head/day**
  outside the pasture season (probe day 350/276 = 0.75; day 150 = 0.5).
- The live tick draws real `straw-bedding` from inventory across all herds:
  `ceil(head * beddingKgPerHeadDay / 4)` per tick
  (`livestock.ts` lines 437–520). Probe: a 70-head mixed flock (60 layer + 10
  beef) consumed **14 kg per tick** on day 276.
- Shortfall raises **`WINTER_BEDDING_SHORT`** (night only), not just silently
  consuming; the ledger is debited for the straw actually used
  (`postBedding`).
- The care task `bedding` exists (`husbandry_task action=bedding`, free,
  0.5 health) and updates `lastBeddingDay`; `winterBeddingShortfall` applies
  −0.4 health + 0.9 output to bedding-sensitive species when the bedding is
  >7 days old (`BEDDING_DRY_DAYS = 7`) and `tMinC < 0`.
- The welfare index includes a bedding component (welfare block in
  `get_observation.herds[].welfare.components.bedding`).

## What is broken or missing

- **F-07 (Medium): straw-bedding inventory shortage only penalizes poultry.**
  `adjustedHealthPct` (`livestock-tick.ts` lines 380–392) gates its 0.25
  health debit on `speciesId === 'layer' || 'broiler'`; `beddingShort` has no
  other consumer in `finalizeHerdTick`. A ruminant herd completely out of
  straw suffers no health/output penalty from the inventory shortfall, while a
  poultry flock does.
- **It does not check `beddingSensitive`.** The species band
  (`WELFARE_SPECIES_BANDS.beddingSensitive`) marks sheep/beef/dairy/layer
  sensitive, but the shortfall path ignores it.
- **No orientation**: `get_observation` has no straw-bedding quantity, no
  bedding age, and no forecast bedding need (probe: `straw-bedding` never
  appears in the observation JSON). The agent only learns of a shortfall from
  the Night notice.
- **Two disconnected bedding systems**: `winterBeddingShortfall` (husbandry)
  keys on `care.lastBeddingDay` (updated by the free `bedding` care task), not
  on straw inventory; the tick's `beddingShort` keys on straw inventory but is
  a no-op for ruminants. Doing the care task does not draw straw; drawing
  straw does not refresh the care ledger.
- **Range herds also consume bedding**: the draw iterates every herd with
  `head > 0`, regardless of `herding`/`housing`. Free-range flocks are charged
  for straw-bedding they never use.
- **`WINTER_BEDDING_SHORT` is not tied to the species**: the notice is
  farm-wide (`beddingShort` is a single boolean for all herds) so an agent
  cannot tell which herd lost bedding or how much it needs.

## How to fix

- Generalise `adjustedHealthPct`'s `poultryBedding` branch to
  `WELFARE_SPECIES_BANDS[speciesId]?.beddingSensitive === true` and use the
  same constant for all sensitive species.
- Add `beddingDaysRemaining` and `beddingNeedKgPerDay` to the observation
  (from the straw-bedding lots and the current
  `winterRationForHousing(...).beddingKgPerHeadDay`) with a <3-day alert and
  `enablingTool: 'order_input'`.
- Make the bedding draw per herd / per species band and skip `range` herds
  (or document that range stock consumes straw), and emit a per-herd notice.
- Reconcile the care task and the inventory draw: the `bedding` task should
  either consume straw from inventory or simply set the care ledger with a
  required inventory check.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **bedding demand is live and priced; the shortage consequence is
  poultry-only and invisible in orientation.** F-07.
