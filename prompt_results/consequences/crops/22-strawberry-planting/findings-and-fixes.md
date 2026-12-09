# Findings and fixes — strawberry planting

Counts: **0 Critical, 0 High, 3 Medium, 5 Low.** Enhanced: **+5 new** (NEW-01, NEW-02 High;
NEW-03, NEW-04 Medium; NEW-05 Low), so the enhanced tally is 0 Critical, 2 High, 5 Medium, 6 Low.

## Resolved since prior audit
No prior `prompt_results/` artifacts exist here. Prompt premises reconciled:
- "`ROTATION_PATHOGEN_HOST_GROUPS` has no `strawberry`" → **resolved**: `strawberry:
  'orchard_replant'` (`src/farmbench/engine/crop-quality.ts:1639`).
- "no disease state exists in `perennial-blocks.ts`" → **resolved** for disease: persisted
  `diseasePressurePct` (`src/farmbench/engine/perennial-blocks.ts:54-61,1297-1299`). Still open:
  no stand-loss state.

## STRAWBERRY-M1 — Skipped-year marker has no live writer
- **Severity:** Medium. **Evidence:** source-verified.
- **Symbol:** `recordBlockSkippedYear` (`src/farmbench/engine/perennial-blocks.ts:773-815`);
  `backfillSkippedYears` (`822-847`).
- **Why:** exported but never called; markers only appear at a later harvest. A skipped
  first- or second-season harvest leaves no durable history if the block is never harvested
  again (Gate 5, N4).
- **Fix:** call it at season/year rollover for bearing blocks with no real record, keeping the
  collision guards.
- **Positive regression:** establish strawberry, skip the harvest, roll over; assert
  `{year, score:0, skipped:true}` in `yieldHistory` and exclusion from the biennial mean.
  **Negative regression:** harvest the year; assert no skip marker and a no-op call.
- Re-verified: `recordBlockSkippedYear` still has no caller anywhere in `src/farmbench` (grep
  returns only its definition at `perennial-blocks.ts:773`); `backfillSkippedYears` is reached
  only from `harvestBlock` (`perennial-blocks.ts:919-936`). (source-verified)

## STRAWBERRY-M2 — Disease-pressure writer has no live caller
- **Severity:** Medium. **Evidence:** source-verified.
- **Symbol:** `recordBlockDiseasePressure (`src/farmbench/engine/perennial-blocks.ts:702-724`);
  `perennialBlockHealthFactor` (`src/farmbench/engine/crop-quality.ts:2534-2540`).
- **Why:** disease is consumed and carried to replant but never raised by the tick; N5 is not
  reachable from a clean farm.
- **Fix:** wire a bounded increment from an agronomy/rotation event (beside
  `agronomy.ts:1310-1320`) or document opening-state-only disease.
- **Positive regression:** seed `diseasePressurePct: 50`; assert health term `0.925`, `high`
  alert, removal records 50. **Negative regression:** clean block; assert no alert, health
  `1.000`, successor pressure `0`.
- Re-verified: `recordBlockDiseasePressure` still has no caller in `src/farmbench` (grep returns
  only the definition at `perennial-blocks.ts:702`); the only writer of `diseasePressurePct` is
  `establishBlock`'s successor-pressure seed (`perennial-blocks.ts:377-385`). Health factor is
  `0.85 + health × 0.15` (`crop-quality.ts:2534-2540`). (source-verified)

## STRAWBERRY-M3 — Establishment outside the dormant window carries automatic ×0.85
- **Severity:** Medium. **Evidence:** source-verified (arithmetic).
- **Symbol:** prune term (`src/farmbench/engine/perennial-blocks.ts:1286`); window guard
  (`443-448`); strawberry dormancy `340–60` (`158-159`).
- **Why:** a block established in the growing season cannot be pruned yet is penalized all
  year, directly hitting the only in-horizon-bearing profile's first-year lot.
- **Fix:** waive the penalty in the establishment year before the first dormant window, or
  disclose `firstPruneWindow`.
- **Positive regression:** establish day 200; assert ×0.85 and prune alert `nextOpenDay: 340`.
  **Negative regression:** establish day 20, prune; assert no ×0.85.
- Re-verified: `factor *= 0.85` when `lastPruneYearIndex !== clock.yearIndex`
  (`perennial-blocks.ts:1286`); the prune window guard is at `443-445`; strawberry dormancy is
  `340`/`60` (`158-159`). (source-verified)

## STRAWBERRY-L1 — Removal does not reconcile the removed asset basis
- **Severity:** Low. **Evidence:** source-verified.
- **Symbol:** `removeBlock` posting (`src/farmbench/engine/perennial-blocks.ts:1236-1248`).
- **Why:** establishment debits equipment by full cost (`388-400`); removal credits only
  salvage, leaving a residual debit with no loss line. NAV is unaffected.
- **Fix:** post a loss for `basis - salvage` so the asset account clears.
- **Positive regression:** establish then remove; assert zero block equipment balance and a
  loss line. **Negative regression:** retry removal; assert `NO_PERENNIAL_BLOCK`, no second
  posting.
- Re-verified: establishment debits `equipment` at full cost (`perennial-blocks.ts:388-400`);
  removal credits `equipment` only by `structure.resaleValueCents` (`:1213`, `:1236-1248`).

## STRAWBERRY-L2 — Block NAV is priced in the structures bucket
- **Severity:** Low. **Evidence:** source-verified.
- **Symbol:** structure creation (`perennial-blocks.ts:401-408`); NAV (`scoring.ts:584-590`);
  haircuts (`798-820`).
- **Why:** `PERENNIAL-<fieldId>` is a `structures[]` row, so forced liquidation uses `0.5`, not
  the `perennial: 0.85` bucket.
- **Fix:** classify block structures into the perennial NAV bucket or document the intent.
- **Positive regression:** terminal NAV with a block reports the documented bucket/haircut.
  **Negative regression:** no block leaves the perennial bucket unchanged.
- Re-verified: block asset is pushed to `state.structures` (`perennial-blocks.ts:401-415`);
  structures sum at `scoring.ts:584-590`; `FORCED_LIQUIDATION_HAIRCUTS` keeps `structures: 0.5`
  and `perennial: 0.85` (`scoring.ts:798-820`). (source-verified)

## STRAWBERRY-L3 — No cold-chain seam for fruit lots (documented limitation)
- **Severity:** Low. **Evidence:** source-verified.
- **Symbol:** `FRUIT_INSTANT_SALE_BASIS` (`perennial-blocks.ts:280-284`); sale (`1001-1124`).
- **Why:** holding warm/long cannot change settlement; explicit instant-sale design.
- **Fix:** none unless cold storage is wanted; then persist a holding stamp and route through
  the cooler-held path.
- **Positive regression:** sell fresh lot at book value. **Negative regression:** relabel as
  cooled; assert `INSTANT_SALE_ONLY`.
- Re-verified: basis is `{saleBasis:'instant-sale', holdingWindow:'none',
  holdingTimeDiscountCents:0}` (`perennial-blocks.ts:280-284`); the sale settles `lot.valueCents`
  and rejects a relabelled basis with `INSTANT_SALE_ONLY` (`:1049-1051`, `:1070`).

## STRAWBERRY-L4 — Disposal accepts any perennial fruit lot
- **Severity:** Low. **Evidence:** source-verified.
- **Symbol:** `disposePerennialFruitLot` (`perennial-blocks.ts:1133-1190`).
- **Why:** documented as the refusal exit but does not require a refused grade; destroys a
  sound lot for `2,500¢`. Mints nothing.
- **Fix:** require a refused grade or an explicit `force` flag.
- **Positive regression:** dispose a `sample` lot; assert loss and removal. **Negative
  regression:** dispose a US No.1 lot; assert rejection and no ledger move.
- Re-verified: the only despatch guards are flower-lot and `NO_SUCH_LOT` (`:1150-1160`); no
  refused-grade check exists before the `losses`/`cash` posting (`:1161-1170`).

## STRAWBERRY-L5 — Register tolerance is used as a haircut percentage
- **Severity:** Low. **Evidence:** source-verified.
- **Symbol:** `fastBearingProvisionalHaircutPct` (`src/farmbench/engine/perennial-blocks.ts:189-203`);
  register row `perennial-fast-bearing-yield-price` with `tolerancePct: 50`
  (`src/farmbench/catalog/source-register.ts:1422-1437`).
- **Why:** `tolerancePct` semantically bounds estimation error (±50%), but the code applies it
  as a flat 50% value discount. It is conservative (never mints), yet it conflates uncertainty
  with price and makes the lot value depend on a field not intended as a haircut.
- **Fix:** introduce an explicit `haircutPct` (or derive a documented function of tolerance)
  on the register entry, and keep `tolerancePct` for uncertainty disclosure.
- **Positive regression:** haircut equals the explicit field; sale value equals
  `round(unhaircut × (1 - haircut/100))`. **Negative regression:** changing `tolerancePct`
  alone does not change the sale value once the explicit field exists.
- Re-verified: the haircut is `Math.round(Math.max(0, Math.min(99, tolerance)))` where
  `tolerance = source?.tolerancePct` (`perennial-blocks.ts:189-203`); the register entry is
  `tolerancePct: 50` (`source-register.ts:1422-1437`). (source-verified)

## New findings (enhancement pass)

### NEW-01 — Same-year harvest guard resets on remove/re-establish; establishment capital is refunded

- **Severity:** High. **Evidence:** source-verified (arithmetic).
- **Location/symbol:** once-per-year guard `harvestBlock`
  (`src/farmbench/engine/perennial-blocks.ts:873-886`); lot id
  `FRUIT-<fieldId>-<yearIndex>` (`:883`); `removeBlock` clears the block and credits structure
  resale (`:1193-1272`, especially `:1213` and `:1236-1248`); `establishBlock` checks only
  field occupancy (`:342-355`); age reset `perennialBlockFactor` (`:1284-1285`).
- **Why it matters:** the annual guard lives on the block instance (`yieldHistory`) and the
  lot-id guard fires only while the previous lot still exists. Selling the lot, calling
  `remove_perennial_block`, then `establish_perennial_block` on the same field in the same year
  resets both guards and the block age. Because removal credits the structure's resale value -
  the full establishment cost on the same day (`:407`, `:1213`) - the 600,000¢ outlay is
  refunded, so each cycle nets the fruit sale minus care instead of a one-off investment. For
  one acre of strawberry at age 1: pruned lot `706,090¢` − prune `12,000¢` ≈ `+694,090¢` per
  cycle; unpruned (US No.2) lot `509,856¢` ≈ `+509,856¢` per cycle. The only limits are owner
  hours (11 h per cycle vs the 12 h/day cap, `tools/registry/perennial-blocks.ts:31-33`) and,
  for the better pruned lot, the dormant window. This also bypasses `skipped`/biennial history
  because the history is destroyed with the block.
- **Exact fix:** persist a field-level year marker independent of the block instance
  (e.g. `FieldState.lastPerennialHarvestYearIndex` or a `fieldHistory` row) and check it in
  `harvestBlock`; refuse establishment on a field whose block was removed or harvested in the
  same year; and make `removeBlock` settle at book basis net of a same-year removal charge
  rather than returning the full structure resale. Keep the lot-id guard even after the lot is
  sold.
- **Positive regression:** establish, prune, harvest, sell, remove, re-establish on the same
  field in the same year, harvest → second harvest is rejected (`ALREADY_HARVESTED` or a
  same-year establishment refusal) and no second fruit lot exists.
- **Negative regression:** remove an unharvested block, establish on the same field next year,
  harvest → exactly one lot is allowed.

### NEW-02 — Block NAV structure is sellable while the block stays live, and removal then throws
- **Severity:** High. **Evidence class:** source-verified.
- **Location:** `PERENNIAL-<fieldId>` structure created at `perennial-blocks.ts:401-415`;
  `structureInUse` (`src/farmbench/tools/registry/structures.ts:51-119`) has no block check;
  `removeBlock` salvage read (`perennial-blocks.ts:1213`) and posting (`:1236-1248`); ledger
  rejects non-positive amounts (`src/farmbench/engine/ledger.ts:565-569`).
- **Why it matters:** `sell_structure` accepts the block's structure because occupancy only
  checks inventory, fuel deliveries, herds, laid-up machines and work orders. The block stays on
  the field and keeps bearing after its NAV-bearing structure is converted to cash. A following
  `remove_perennial_block` finds no structure, computes `salvageValueCents = 0`, and posts a
  zero amount, which throws `TypeError` - an uncaught handler throw rather than a coded refusal.
- **Exact fix:** treat `field.perennialBlock` as structure occupancy in `structureInUse`
  (reason `structure belongs to a perennial block`, enabling tool `remove_perennial_block`), and
  make `removeBlock` refuse a missing structure or skip the posting when `salvageValueCents <= 0`.
- **Positive regression:** establish a strawberry block, then `sell_structure` with
  `structureId: PERENNIAL-<fieldId>` → `PRECONDITION_FAILED` naming the block; then
  `remove_perennial_block` → OK with a positive salvage posting.
- **Negative regression:** `remove_perennial_block` first, then `sell_structure` on the same id →
  `UNKNOWN_STRUCTURE`; a fully depreciated structure removed → OK, no ledger entry, no throw.
- **Collision:** same root cause as `18-apple-orchard NEW-01` (canonical); the fix is shared with
  reports 18/19/20/21 and must be applied once in `structures.ts`/`perennial-blocks.ts`.

### NEW-03 — Removal bypasses the lien sale guard
- **Severity:** Medium. **Evidence class:** source-verified.
- **Location:** `removeBlock` (`perennial-blocks.ts:1193-1272`) has no `lienSaleGuard`; contrast
  `sellPerennialFruitLot` (`perennial-blocks.ts:1058-1061`) and `sell_structure`
  (`tools/registry/structures.ts:176-190`); guard contract `src/farmbench/engine/lender.ts`.
- **Why it matters:** a lien pledged against `PERENNIAL-<fieldId>` can be cashed out through
  `remove_perennial_block`, which pays salvage to the farmer and deletes the collateral without
  the `SALE_REQUIRES_LIEN_RELEASE` check every other outlet applies.
- **Exact fix:** call `lienSaleGuard(state.programsState?.applications ?? [],
  blockStructureId(fieldId))` in `removeBlock` before the posting and return
  `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'pay_off_lien'` when refused.
- **Positive regression:** pledge `PERENNIAL-<fieldId>` as collateral; `remove_perennial_block`
  → refused; release the lien → removal OK.
- **Negative regression:** an unpledged block removes exactly as today with one salvage posting.
- **Collision:** same root cause as `18-apple-orchard NEW-02` (canonical).

### NEW-04 — Thinning has no beneficial path; a skipped thin is consequence-free at the seeded load
- **Severity:** Medium. **Evidence class:** source-verified.
- **Location:** `establishBlock` seeds `cropLoadPct = targetCropLoadPct` (`perennial-blocks.ts:375`);
  the overload penalty applies only when `load > target` (`:1287-1290`); `thinFruit` is the only
  other writer (`:478-521`, `:517`).
- **Why it matters:** crop load never rises on its own, so the overload penalty can only be
  self-inflicted and thinning at or below target changes nothing. The prompt's mandated annual
  thin is a paid no-op unless the agent first raises the load itself.
- **Exact fix:** model natural load growth per bearing year, or add a bounded fruit-size/quality
  benefit for lower load; otherwise document load as a pure agent-set parameter.
- **Positive regression:** a block with load above target shows the published overload term; an
  in-window thin to target recovers exactly that term while paying the care cost.
- **Negative regression:** thinning to 0 yields no bonus above the clamp and never mints value;
  skipping thin at target leaves the factor unchanged.
- **Collision:** same root cause as `18-apple-orchard NEW-04` (canonical).

### NEW-05 — `nextOpenYearIndex` is one year late for the wrap prune window
- **Severity:** Low. **Evidence class:** source-verified.
- **Location:** `perennialBlockAlerts` (`perennial-blocks.ts:1436`), `daysPastWindow`
  (`:1386-1392`), strawberry dormancy `340-60` (`:158-159`).
- **Why it matters:** for the wrap window at day 200, `daysPastWindow` returns 140 and the alert
  sets `nextOpenYearIndex: yearIndex + 1`, but the prune window reopens at day 340 of the *same*
  `yearIndex`; a prune then stamps the current year. The formula is correct only for non-wrap
  windows.
- **Exact fix:** derive the next opening ordinal from day arithmetic
  (`day < startDay ? yearIndex : yearIndex + 1`) instead of `late > 0`.
- **Positive regression:** at day 200 the prune alert shows `nextOpenDay: 340` and
  `nextOpenYearIndex === clock.yearIndex`.
- **Negative regression:** after the non-wrap thin window, `nextOpenYearIndex` remains the
  following year.
- **Collision:** same root cause as `18-apple-orchard NEW-06` (canonical).

## Enhancement pass summary

| ID | Disposition |
|---|---|
| STRAWBERRY-M1 | Confirmed (`recordBlockSkippedYear` uncalled) |
| STRAWBERRY-M2 | Confirmed (`recordBlockDiseasePressure` uncalled) |
| STRAWBERRY-M3 | Confirmed |
| STRAWBERRY-L1 | Confirmed |
| STRAWBERRY-L2 | Confirmed |
| STRAWBERRY-L3 | Confirmed (documented limitation) |
| STRAWBERRY-L4 | Confirmed |
| STRAWBERRY-L5 | Confirmed |
| NEW-01 | New (High) |
| NEW-02 | New (High), superseded to `18-apple-orchard NEW-01` |
| NEW-03 | New (Medium), superseded to `18-apple-orchard NEW-02` |
| NEW-04 | New (Medium), superseded to `18-apple-orchard NEW-04` |
| NEW-05 | New (Low), superseded to `18-apple-orchard NEW-06` |

Counts: 8 confirmed / 0 corrected / 0 invalidated / 5 new. All strawberry findings are
source-verified; none is runtime-probed.

Fix assessment: every fix proposed for a confirmed original finding is valid as written. The
NEW-02..NEW-05 fixes are the same fixes as the sibling orchard reports - apply them once in the
shared code rather than per report. NEW-01's fix must not rely on `DUPLICATE_LOT` alone (it
disappears when the prior lot is sold).

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-PERENNIAL-NAV` - Perennial block structure not sellable while live; lien/harvest guards. Source: `engine/perennial-blocks.ts; tools/registry/structures.ts`. Test: `tests/unit/engine/enh-perennial-block-sale.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
