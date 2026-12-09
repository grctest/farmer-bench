# Findings and fixes — cherry orchard

Counts: **0 Critical, 0 High, 3 Medium, 4 Low.**
Enhancement pass: one High was subsequently source-verified (NEW-01), so the enhanced totals are **0 Critical, 1 High, 5 Medium, 6 Low** (5 new findings included).

## Resolved since prior audit
No prior `prompt_results/` artifacts exist here. Prompt premises reconciled:
- "`ROTATION_PATHOGEN_HOST_GROUPS` has no `cherry`" → **resolved**: `cherry: 'orchard_replant'`
  (`src/farmbench/engine/crop-quality.ts:1637`).
- "no disease state exists in `perennial-blocks.ts`" → **resolved**: `diseasePressurePct` exists
  and is consumed (`src/farmbench/engine/perennial-blocks.ts:54-61,1297-1299`).

## CHERRY-M1 (Medium, confirmed) — Skipped-year marker has no live writer
- **Severity:** Medium. **Evidence:** source-verified.
- **Symbol:** `recordBlockSkippedYear` (`src/farmbench/engine/perennial-blocks.ts:773-815`);
  `backfillSkippedYears` (`822-847`).
- **Why:** exported but never called; markers only appear at a later harvest. With a 5-year
  bearing age and a 4-slot history, a permanently skipped bearing year leaves no durable
  history and can silently drop out of the biennial series (Gate 5, N4).
- **Fix:** call it at season/year rollover for bearing blocks with no real record, keeping the
  collision guards.
- **Positive regression:** establish cherry, reach age 5, skip harvest, roll over; assert
  `{year, score:0, skipped:true}` in `yieldHistory` and exclusion from the biennial mean.
  **Negative regression:** harvest the year; assert no skip marker and a no-op call.
- Re-verified: `recordBlockSkippedYear` (`perennial-blocks.ts:773-815`) still has no caller (grep: definition only); `backfillSkippedYears` `:822-847` runs only inside `harvestBlock` `:919-936` (source-verified). Fix valid; run at rollover before the year index advances.

## CHERRY-M2 (Medium, confirmed) — Disease-pressure writer has no live caller
- **Severity:** Medium. **Evidence:** source-verified.
- **Symbol:** `recordBlockDiseasePressure` (`src/farmbench/engine/perennial-blocks.ts:702-724`);
  `perennialBlockHealthFactor` (`src/farmbench/engine/crop-quality.ts:2534-2540`).
- **Why:** disease is consumed and carried to replant but never raised by the tick, so N5 is not
  reachable from a clean farm.
- **Fix:** wire a bounded increment from an agronomy/rotation event (beside
  `agronomy.ts:1310-1320`) or document opening-state-only disease.
- **Positive regression:** seed `diseasePressurePct: 50`; assert health term `0.925`, `high`
  alert, removal records 50. **Negative regression:** clean block; assert no alert, health
  `1.000`, successor pressure `0`.
- Re-verified: `recordBlockDiseasePressure` (`perennial-blocks.ts:702-724`) has no caller (grep: definition only); `perennialBlockHealthFactor` `crop-quality.ts:2534-2540` (health 0.5 → 0.925) (source-verified). Establishment can still inherit disease via `orchardReplantSuccessorPressure` (`:363-366`), so wire the in-season increment without duplicating that path.

## CHERRY-M3 (Medium, confirmed) — Establishment outside the dormant window carries automatic ×0.85
- **Severity:** Medium. **Evidence:** source-verified (arithmetic).
- **Symbol:** prune term (`src/farmbench/engine/perennial-blocks.ts:1286`); window guard
  (`443-448`); cherry dormancy `355–65` (`138-139`).
- **Why:** a block established in the growing season cannot be pruned yet is penalized all year,
  with no first-year caveat in the profile disclosure.
- **Fix:** waive the penalty in the establishment year before the first dormant window, or
  disclose `firstPruneWindow`.
- **Positive regression:** establish day 200; assert ×0.85 and prune alert `nextOpenDay: 355`.
  **Negative regression:** establish day 20, prune; assert no ×0.85.
- Re-verified: prune term `perennial-blocks.ts:1286`; window guard `:443-448`; cherry dormancy `355-65` `:137-138` (source-verified). Scope note: in-horizon cherry harvest is impossible anyway (bearing is year 4), so this affects the published factor/status, not a 365/730-day lot.

## CHERRY-L1 (Low, confirmed) — Removal does not reconcile the removed asset basis
- **Severity:** Low. **Evidence:** source-verified.
- **Symbol:** `removeBlock` posting (`src/farmbench/engine/perennial-blocks.ts:1236-1248`).
- **Why:** establishment debits equipment by full cost (`388-400`); removal credits only
  salvage, leaving a residual debit with no loss line. NAV is unaffected.
- **Fix:** post a loss for `basis - salvage` so the asset account clears.
- **Positive regression:** establish then remove; assert zero block equipment balance and a loss
  line. **Negative regression:** retry removal; assert `NO_PERENNIAL_BLOCK`, no second posting.
- Re-verified: establishment `equipment` debit `perennial-blocks.ts:388-400`; removal credits only salvage `:1236-1248` (source-verified).
- **Improved fix:** credit `equipment` for the residual `cost basis - salvage` against a `losses` debit in the same posting, and key the regression to the block's memo because `equipment` is shared. Do not use structure resale as the loss basis - it belongs to the `structures` account.

## CHERRY-L2 (Low, confirmed) — Block NAV is priced in the structures bucket
- **Severity:** Low. **Evidence:** source-verified.
- **Symbol:** structure creation (`perennial-blocks.ts:401-408`); NAV (`scoring.ts:584-590`);
  haircuts (`798-820`).
- **Why:** `PERENNIAL-<fieldId>` is a `structures[]` row, so forced liquidation uses `0.5`, not
  the `perennial: 0.85` bucket. Conservative but inconsistent; removal at holding resale is
  relatively attractive.
- **Fix:** classify block structures into the perennial NAV bucket or document the intent.
- **Positive regression:** terminal NAV with a block reports the documented bucket/haircut.
  **Negative regression:** no block leaves the perennial bucket unchanged.
- Re-verified: structure `perennial-blocks.ts:401-408`; NAV `scoring.ts:584-590`; haircuts `structures: 0.5` vs `perennial: 0.85` `:798-820` (source-verified). Precision: at condition 94 the holding NAV share is ≈0.94 of basis, the forced mark ≈0.44, and removal pays ≈0.94 cash - the discrepancy is larger than the original text implies.

## CHERRY-L3 (Low, confirmed) — No cold-chain seam for fruit lots (documented limitation)
- **Severity:** Low. **Evidence:** source-verified.
- **Symbol:** `FRUIT_INSTANT_SALE_BASIS` (`perennial-blocks.ts:280-284`); sale (`1001-1124`).
- **Why:** holding warm/long cannot change settlement; explicit instant-sale design.
- **Fix:** none unless cold storage is wanted; then persist a holding stamp and route through
  the cooler-held path.
- **Positive regression:** sell fresh lot at book value. **Negative regression:** relabel as
  cooled; assert `INSTANT_SALE_ONLY`.
- Re-verified: instant-sale basis `perennial-blocks.ts:280-284`; relabel guard `:1049-1051`; sale `:1001-1124` (source-verified). No fix required.

## CHERRY-L4 (Low, confirmed) — Disposal accepts any perennial fruit lot
- **Severity:** Low. **Evidence:** source-verified.
- **Symbol:** `disposePerennialFruitLot` (`perennial-blocks.ts:1133-1190`).
- **Why:** documented as the refusal exit but does not require a refused grade; destroys a sound
  lot for `2,500¢`. Mints nothing.
- **Fix:** require a refused grade or an explicit `force` flag.
- **Positive regression:** dispose a `sample` lot; assert loss and removal. **Negative
  regression:** dispose a US No.1 lot; assert rejection and no ledger move.
- Re-verified: `disposePerennialFruitLot` (`perennial-blocks.ts:1133-1190`) still lacks a refused-grade check; flat `2_500¢` cost `:309` (source-verified). Fix valid.

## New findings (enhancement pass)

### NEW-01 (High) — Block NAV structure is sellable while the block stays live, and removal then throws
- **Evidence class:** source-verified.
- **Location:** structure created as `PERENNIAL-<fieldId>` (`src/farmbench/engine/perennial-blocks.ts:246-248,401-408`); salvage read `:1213`; removal posting `:1236-1248`; `structureInUse` (`src/farmbench/tools/registry/structures.ts:51-119`) has no block check; `sell_structure` handler `:137-299`; ledger rejects non-positive amounts (`src/farmbench/engine/ledger.ts:552-570`, amount check `:565-569`).
- **Why it matters:** `sell_structure` accepts the block's `PERENNIAL-<fieldId>` structure because occupancy only checks inventory, fuel deliveries, herds, laid-up machines and work orders. The block stays on the field (and keeps bearing) after its NAV-bearing structure has been converted to cash. A following `remove_perennial_block` finds no structure, computes `salvageValueCents = 0` (`:1213`), and calls `postLedgerEntry` with a zero amount, which throws `TypeError` - an uncaught handler throw / harness error rather than a coded refusal.
- **Fix:** treat `field.perennialBlock` as structure occupancy in `structureInUse` (reason `structure belongs to a perennial block`, enabling tool `remove_perennial_block`), and make `removeBlock` refuse a missing structure or skip the posting when `salvageValueCents <= 0`.
- **Positive regression:** establish a cherry block, then `sell_structure` with `structureId: PERENNIAL-<fieldId>` → `PRECONDITION_FAILED` naming the block; then `remove_perennial_block` → OK with a positive salvage posting.
- **Negative regression:** `remove_perennial_block` first, then `sell_structure` on the same id → `UNKNOWN_STRUCTURE`; a fully depreciated structure (`resaleValueCents = 0`) removed → OK, no ledger entry, no throw.

### NEW-02 (Medium) — Removal bypasses the lien sale guard
- **Evidence class:** source-verified.
- **Location:** `removeBlock` (`perennial-blocks.ts:1193-1272`, no `lienSaleGuard`); contrast `sell_structure` (`structures.ts:176-190`) and `sellPerennialFruitLot` (`perennial-blocks.ts:1058-1061`); guard contract (`src/farmbench/engine/lender.ts:807-825`).
- **Why it matters:** a lien pledged against the block's structure id can be cashed out through `remove_perennial_block`, which pays salvage to the farmer and deletes the collateral without the `SALE_REQUIRES_LIEN_RELEASE` check every other sale outlet applies.
- **Fix:** call `lienSaleGuard(state.programsState?.applications ?? [], blockStructureId(fieldId))` in `removeBlock` before the posting and return `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'pay_off_lien'` when refused.
- **Positive regression:** pledge `PERENNIAL-<fieldId>` as collateral; `remove_perennial_block` → refused; pay off/release the lien → removal OK.
- **Negative regression:** an unpledged block removes exactly as today with one salvage posting.

### NEW-03 (Medium) — Thinning has no beneficial path; a skipped thin is consequence-free at the seeded load
- **Evidence class:** source-verified.
- **Location:** `establishBlock` seeds `cropLoadPct = targetCropLoadPct` (`perennial-blocks.ts:375`); overload penalty only when `load > target` (`:1287-1290`); `thinFruit` is the only other writer (`:478-521`, `:517`); no other `cropLoadPct` writer in `src/farmbench`.
- **Why it matters:** crop load never rises on its own, so the overload penalty can only be self-inflicted and thinning at or below target changes nothing. The prompt's "overload / skip thinning" failure class has no natural trigger, and the mandated annual thin is a paid no-op unless the agent first raises the load itself.
- **Fix:** model natural load growth per bearing year (fruit set) so in-window thinning to target removes a real penalty, or add a bounded fruit-size/quality benefit for lower load; otherwise document load as a pure agent-set parameter and drop the overload expectation.
- **Positive regression:** a bearing block left unthinned with load above target shows the published overload term; an in-window thin to target recovers exactly that term while paying the care cost.
- **Negative regression:** thinning to 0 yields no bonus above the clamp and never mints value; skipping thin at target leaves the factor unchanged.

### NEW-04 (Low) — `nextTool` advertises harvest on a juvenile block
- **Evidence class:** source-verified.
- **Location:** `perennialBlockView` (`perennial-blocks.ts:1360-1365`), `yearsToBearing` (`:1354`), harvest gate (`:863-864`); published as `enablingTool` (`src/farmbench/engine/observe-alerts.ts:3034-3046`).
- **Why it matters:** after prune and thin in year 0, `nextTool` becomes `harvest_perennial_block` even though the block is juvenile and that tool returns `NOT_BEARING`. The enabling tool contradicts `yearsToBearing`.
- **Fix:** include bearing state in `nextTool` (publish harvest only when `yearsToBearing === 0`, otherwise a wait/status hint).
- **Positive regression:** juvenile block with care done → `nextTool !== 'harvest_perennial_block'`; harvest still returns `NOT_BEARING`.
- **Negative regression:** bearing block with care done → `nextTool === 'harvest_perennial_block'`; harvest succeeds.

### NEW-05 (Low) — `nextOpenYearIndex` is one year late for wrap dormant windows
- **Evidence class:** source-verified.
- **Location:** `perennialBlockAlerts` (`perennial-blocks.ts:1436`, `:1451`, `:1474`), `daysPastWindow` (`:1386-1392`), clock year boundary (`src/farmbench/engine/clock.ts:99-131`).
- **Why it matters:** for a wrap window such as cherry prune 355-65, at day 200 the window reopens at day 355 of the *same* `yearIndex`, but `late > 0` forces `yearIndex + 1`. A prune then would stamp the current year, so the alert makes the agent wait a year too long. The formula is correct only for non-wrap windows (e.g. thin).
- **Fix:** derive the next opening ordinal from day arithmetic (`day < startDay ? yearIndex : yearIndex + 1`) instead of `late > 0`.
- **Positive regression:** at day 200 the prune alert shows `nextOpenDay: 355` and `nextOpenYearIndex === clock.yearIndex`.
- **Negative regression:** after the thin window (non-wrap), `nextOpenYearIndex` remains the following year.

## Enhancement pass summary
Counts: 7 confirmed / 0 corrected / 0 invalidated / 5 new.
- **Confirmed:** CHERRY-M1, CHERRY-M2, CHERRY-M3, CHERRY-L1, CHERRY-L2, CHERRY-L3, CHERRY-L4.
- **Corrected:** none (M3 scope and L2 magnitude annotated; no severity change).
- **Invalidated:** none.
- **Superseded:** none.
- **Needs-runtime:** none - every disposition is source-settled.
- **New:** NEW-01 (High), NEW-02 (Medium), NEW-03 (Medium), NEW-04 (Low), NEW-05 (Low).
- Fix assessment: M1 valid (run before the year index advances); M2 valid (do not duplicate the establishment successor path); M3 valid; L1 needs improvement (shared `equipment` account - see Improved fix); L2 valid; L3 none required; L4 valid.
- Collision: all fixes touch shared perennial-block code also covered by 18-apple-orchard, 19-grape-vineyard and 20-peach-orchard - apply once.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-PERENNIAL-NAV` - Perennial block structure not sellable while live; lien/harvest guards. Source: `engine/perennial-blocks.ts; tools/registry/structures.ts`. Test: `tests/unit/engine/enh-perennial-block-sale.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
