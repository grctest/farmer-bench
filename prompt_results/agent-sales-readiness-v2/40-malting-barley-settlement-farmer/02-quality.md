# Stage 2 - Quality

Does `maltingBarleyQuality` compute the spec from real crop state, not a
displayed label?

## What works

- `maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts:1892-1940`)
  validates finite inputs and decides acceptance from the published protein
  band (`MALTING_PROTEIN_BAND_PCT` 9-12.5, `:1860-1863`), moisture ≤ 13.5%,
  germination ≥ 95%, DON/Fusarium rejection (`MALTING_DON_REJECT_RISK_PCT` 50,
  `:1867`) and cumulative quality ≥ 0.75. It returns a reason string.
- At harvest it is called with a protein value derived from the field's
  persisted N program (`field.proteinInputs`, `barleyProteinPctFromNitrogen`)
  or soil supply, harvest moisture, seed-derived germination and stand
  cumulative quality (`src/farmbench/engine/crop-completion-harvest.ts:750-788`).
  Its grade feeds `worstGrade` (`:1338`) and its value factor feeds lot value
  (`:1255`).
- The shared sale refusal re-checks malting lots from lot-carried state
  (`src/farmbench/engine/crop-quality.ts:2325-2350`), so a caller grade label
  cannot bypass it.
- The harvest report stamps `proteinPct` (when available) and `germinationPct`
  for barley (`crop-completion-harvest.ts:1380-1387`).

## What is broken or missing

- **Germination is the seed lot's germination, not the harvested grain's.**
  `harvestGerminationPct = resolvedSeedGerminationPct(harvestSeedLot, clock)`
  (`crop-completion-harvest.ts:756`), which returns `96` when no seed lot is
  found and applies storage-condition and seed-age factors
  (`src/farmbench/engine/crop-completion.ts:378-398`). No post-harvest
  germination test exists, so the malting gate is not measuring the grain.
- **No protein spec silently becomes feed.** Without `field.proteinInputs`,
  harvest forces `maltingFactor = 0.7` and `maltingGrade = 'feed'`
  (`crop-completion-harvest.ts:783-788`); that is a big value cut with only the
  lot grade to show for it.
- **`valueFactor` and settlement disagree.** The quality curve's `valueFactor`
  (`crop-quality.ts:1932-1937`) prices the lot at harvest, while settlement pays
  market price plus a flat constant premium (`markets-specialty.ts:1542`), so
  the protein-optimizing curve is not what the malting sale pays.

## How to fix

1. Model a post-harvest germination test (or derive germination from lot
   storage quality) so the malting gate reads harvested grain.
2. Emit a notice when a barley harvest has no recorded N program and drops to
   feed.
3. Use `maltingBarleyQuality.valueFactor` in the settlement premium (or remove
   it from lot valuation) so one curve prices the spec.
