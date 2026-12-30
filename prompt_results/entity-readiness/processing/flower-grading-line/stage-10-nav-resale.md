# Stage 10 — NAV and resale

## Question

Do `computeNav`/`computeDetailedNav` count the line once, does resale/auction pay
condition-driven truth, and do cash/inventory post once without double counting? Does
`assertStateInvariants` hold across build, intake, grading, packing, decay and disposal?

## Evidence matrix

| Gate | Tool / source symbol | Evidence class | Result |
|---|---|---|---|
| NAV line valuation | `src/farmbench/engine/scoring.ts#computeNav` (`:1141`) / `#computeDetailedNav` (`:2045`) | source-verified | only `structures[]` are valued (`resaleValueCents`); `valueAdded.lines`/`postharvest.lines` are metadata and not valued again |
| Bench build | `postharvest.ts#buildPostharvestLine` (`:328`) | source-verified | `POST-<year>-<n>` structure with `resaleValueCents = capitalCents = 350_000`, `condition: 100` |
| Resale / auction | `structures.ts` occupancy gate (`valueAddedLineForStructure` / `postharvestLineForStructure`) | source-verified | the structure cannot be sold while its line occupies it (`enablingTool: decommission_*_line`); after decommission, `sell_structure` uses condition-driven resale basis capped at cost |
| Double count | `collectRawSums` | source-verified | the raw-to-made transfer stays in `inventory`; the ledger only posts the transformation cost (`inventory` debit / `cash` credit) |
| Sale settlement | `market-sale-paths.ts#settledLotPriceCents` | source-verified | cash moves once per sale; inventory is consumed via the sale path; no second NAV credit |
| Graded lot expiry write-down | `advancePostharvestNight` / `advanceProcessingNight` | source-verified | cash-neutral `losses`/`inventory` posting, `gradedSpoiled`/`spoiled` latch prevents a second write-down |
| Invariants | `invariants.ts#assertStateInvariants` → `invariants-extra.ts#assertValueAddedState` (`:1030`) | source-verified | lines ≤ 6, batches ≤ 24, unique ids, `producedDay` 1..365, `shelfLifeDays ≥ 1`, processed kg ≤ capacity, batchSequence ≥ highest live id |
| Graded-lot invariants | `invariants-extra.ts` (graded shelf-life stamps) | source-verified | `gradedAtYearIndex ≥ 0`, `gradedAtDay` 1..365, `gradedShelfLifeDays > 0`, unique ids |
| Flower-quality invariants | `invariants-sensing-marketing-water.ts#validFlowerQuality` (`:647`) | source-verified | grade ∈ `FLOWER_GRADES`; percent fields 0..100; stem/bloom > 0; vase life finite ≥ 0 |
| Cooler structure | `buildFlowerCoolerStructure` | source-verified | `costBasisCents` caps resale basis at cost, blocking a build→sell mint |

## Trace

- Building the bench debits `equipment` / credits `cash` 350,000¢ and appends one
  structure; NAV sees the structure in the `structures` bucket once.
- Selling the structure for a live line is refused; the supported exit is
  `decommission_postharvest_line` → `sell_structure`.
- Invariants hold across build, intake (`-GRADED` stamps unique), decay (`gradedSpoiled`
  latch) and expiry disposal (removes the lot).

## Status

- **Outcome: fully functional (source-verified)** for NAV counting, occupancy-gated resale
  and invariants.
- Evidence class: `source-verified` only; runtime unprobed.

