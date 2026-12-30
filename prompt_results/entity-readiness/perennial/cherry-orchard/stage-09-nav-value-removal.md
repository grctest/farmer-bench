# Stage 09 — NAV, value and removal

**Stage verdict:** partial (source-verified). Value/removal are caller-proof and
single-posting; the block structure is condition-worn rather than carried
undepreciated, and the block card still labels its full basis as net book value
(CH-06).

## Valuation

`perennialBlockValueCents(field, cropId, trainingSystem)`:
`max(1, round(acres × establishmentCostCentsPerAcre × costFactor))`.
For cherry at `open_center` and 1 acre: 2,000,000¢; at 40 acres: 80,000,000¢.
`establishBlock` creates `PERENNIAL-<fieldId>` with `condition: 100` and
`resaleValueCents` equal to this figure (no `fullResaleValueCents` initially).

## NAV path

- `src/farmbench/engine/scoring.ts#structureNavBasisCents` values a structure at
  `fullResaleValueCents` when present, else `resaleValueCents`.
- `structureWriteDownCents` adds the negative condition delta as
  `environmentalQuality.structureConditionCents`, which is part of `computeNav`.
- `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight`
  runs on every Night where `day % 30 === 0` and writes `condition − 0.5` to
  **every** structure via `applyStructureConditionWrite`, including
  `PERENNIAL-*` (it stamps `fullResaleValueCents` and re-prices
  `resaleValueCents`). So after 12 monthly ticks the holding NAV contribution is
  about 94% of establishment cost, not 100%.
- `perennialBlockView.netBookValueCents` returns the full establishment basis and
  is JSDoc'd "Undepreciated establishment cost carried as a NAV-bearing asset";
  the same view also exposes `structureValueCents` (the carried resale).

## Removal

`remove_perennial_block` (`perennialBlockToolEntries`, order 150.7, `M/A/E`,
2 owner hours) → `removeBlock(state, fieldId, clock)`:

1. `UNKNOWN_FIELD` / `NO_PERENNIAL_BLOCK` / `UNKNOWN_PRODUCT`.
2. `UNKNOWN_STRUCTURE` when `PERENNIAL-<fieldId>` is absent (prevents a zero
   ledger post / harness throw).
3. `SALE_REQUIRES_LIEN_RELEASE` when `lienSaleGuard` blocks the structure id
   (enabling tool `pay_off_lien`).
4. `carriedSalvageCents = max(0, structure.resaleValueCents)`; a same-year
   establishment + harvest (strawberry-only path, unreachable for cherry) would
   withhold it.
5. Removes `perennialBlock`, appends a `fieldHistory` row carrying
   `diseasePressurePct`, sets `lastPerennialRemovalYearIndex`, removes the
   structure, and (when salvage > 0) posts one `cash` debit / `equipment` credit.
6. A second call sees no block → `NO_PERENNIAL_BLOCK`; no second posting.
7. No age term exists in salvage — the tool description explicitly says
   "(no age adjustment)" and data reports `salvageBasis: 'structure-resale'`,
   `navBasisCents`, `removalHaircutCents`, `sameYearRemovalChargeCents`.
   `perennialBlockRemovalPreview` mirrors the same computation.

## Evidence matrix

| Aspect | Source symbol | Detail | Evidence |
|---|---|---|---|
| Value formula | `perennialBlockValueCents` | `max(1, round(acres × 2,000,000 × factor))` | source-verified |
| NAV inclusion | `scoring.ts#structureNavBasisCents` | structures included; full basis + condition write-down | source-verified |
| Worn NAV | `structuresWearNight` | monthly −0.5 condition on all structures (CH-06) | source-verified |
| View labels | `perennialBlockView.netBookValueCents` / `structureValueCents` | full basis vs carried resale | source-verified |
| Removal tool | `remove_perennial_block` | order 150.7, `M/A/E`; 2 owner h | source-verified |
| Removal guard | `removeBlock` | `UNKNOWN_STRUCTURE`, lien, one salvage post | source-verified |
| Salvage basis | `removeBlock` / `perennialBlockRemovalPreview` | carried resale; no age term | source-verified |
| Repeat call | `removeBlock` | `NO_PERENNIAL_BLOCK` after first removal | source-verified |

## Finding CH-06 (Medium)

The block structure is worn monthly by the generic structure pass, so NAV and
removal credit the condition-adjusted resale, while `netBookValueCents` and the
`perennialBlockValueCents` JSDoc describe an undepreciated asset. Fix options
and regressions are in [findings-and-fixes.md](findings-and-fixes.md).

## Resolved claim check

The prompt asks to flag a documented-but-false age-based salvage claim. No
current doc, README, CHANGELOG or description claims salvage is age-based; the
removal tool description says "(no age adjustment)" and `removeBlock` has no age
term. No documentation defect remains.
