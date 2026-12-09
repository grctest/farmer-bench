# Findings and fixes — grape vineyard

Severity legend: Critical = core-loop blocker / state corruption / harness crash / money mint;
High = advertised capability dead, materially misleading, economically exploitable or major
compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low =
localized schema/doc/helper drift.

No Critical or High finding was source-verified. Counts: **0 Critical, 0 High, 3 Medium, 4 Low.**
Enhancement pass: one High was subsequently source-verified (NEW-01), so the enhanced totals are **0 Critical, 1 High, 5 Medium, 6 Low** (5 new findings included).

## Resolved since prior audit
No prior `prompt_results/` artifacts exist in this workspace, so there is no old finding list to
reconcile. Two premises carried by the audit prompt are stale and are recorded as resolved:
- "`ROTATION_PATHOGEN_HOST_GROUPS` has no `grape`" → **resolved**: `grape: 'orchard_replant'` at
  `src/farmbench/engine/crop-quality.ts:1638`.
- "no disease state exists in `perennial-blocks.ts`" → **resolved**: `diseasePressurePct` /
  `lastDiseaseYearIndex` exist and are consumed at `src/farmbench/engine/perennial-blocks.ts:54-61,1297-1299`.

## GRAPE-M1 (Medium, confirmed) — Skipped-year marker has no live writer
- **Severity:** Medium. **Evidence:** source-verified.
- **Symbol:** `recordBlockSkippedYear` (`src/farmbench/engine/perennial-blocks.ts:773-815`);
  `backfillSkippedYears` (`822-847`).
- **Why it matters:** `recordBlockSkippedYear` is exported but never called anywhere in
  `src/farmbench` (grep: only the definition). The only skipped markers ever written are
  backfilled inside `harvestBlock` after a later harvest (`919-936`). If a bearing year is
  skipped and the block is never harvested again, no persisted marker exists; the year leaves
  no durable history, contrary to Gate 5 and scenario N4.
- **Exact fix:** call `recordBlockSkippedYear` from the season/year rollover (or from the
  `perennial:harvest` alert path) for every bearing block with no real record before the year
  index advances; keep the existing collision guards.
- **Positive regression:** establish grape, advance to a bearing year, do not harvest, roll the
  year; assert `yieldHistory` contains `{year, score: 0, skipped: true}` and the biennial mean
  excludes it.   **Negative regression:** harvest in that year; assert no `skipped` marker for the
  year and `recordBlockSkippedYear` is a no-op.
- Re-verified: `recordBlockSkippedYear` at `perennial-blocks.ts:773-815` still has no caller in `src/farmbench` (grep: definition only); `backfillSkippedYears` `:822-847` is called only from `harvestBlock` `:919-936` (source-verified). Fix is valid as written; run it at rollover before `yearIndex` advances so the closing year is the one marked.

## GRAPE-M2 (Medium, confirmed) — Disease-pressure writer has no live caller
- **Severity:** Medium. **Evidence:** source-verified.
- **Symbol:** `recordBlockDiseasePressure` (`src/farmbench/engine/perennial-blocks.ts:702-724`);
  `blockStandHealth01` (`692-695`); `perennialBlockHealthFactor` (`src/farmbench/engine/crop-quality.ts:2534-2540`).
- **Why it matters:** disease pressure is consumed by the factor and the disease alert, and is
  carried into a replant, but nothing in the tick ever raises it. A block can only be diseased
  if an opening/seed state or a prior replant already stamped it. The "move disease from one
  block to another" path (N5) is therefore not reachable from a clean farm.
- **Exact fix:** wire a bounded disease increment from the relevant agronomy/rotation event
  (e.g. in `agronomy.ts` beside the winter-injury caller at `1310-1320`) through
  `recordBlockDiseasePressure`, or document explicitly that disease is opening-state only.
- **Positive regression:** seed a block with `diseasePressurePct: 50`; assert factor includes
  `0.925` health term, disease alert is `high`, and removal records 50 in `fieldHistory`.
  **Negative regression:** clean block; assert no disease alert, health factor `1.000`, and
  successor pressure `0`.
- Re-verified: `recordBlockDiseasePressure` at `perennial-blocks.ts:702-724` has no caller (grep: definition only); `blockStandHealth01` `:692-695`; `perennialBlockHealthFactor` `crop-quality.ts:2534-2540` (health 0.5 → 0.925) (source-verified). Disease can still be inherited at establishment from `orchardReplantSuccessorPressure` (`:363-366,736-765`), so the fix should wire a bounded in-season increment rather than duplicate that path.

## GRAPE-M3 (Medium, confirmed) — Establishment outside the dormant window carries an automatic ×0.85 until next window
- **Severity:** Medium. **Evidence:** source-verified (arithmetic).
- **Symbol:** `perennialBlockFactor` prune term (`src/farmbench/engine/perennial-blocks.ts:1286`);
  `pruneBlock` window guard (`443-448`); grape dormancy `345–60` (`105-106`).
- **Why it matters:** a block established in spring/summer cannot be pruned (outside the wrap
  window) yet immediately suffers the unpruned penalty for the rest of the year. This is
  material agent friction and is not disclosed as a first-year caveat by
  `get_perennial_profiles`.
- **Exact fix:** either skip the unpruned penalty in the establishment year before the first
  dormant window, or add a `firstPruneWindow` disclosure to `get_perennial_profiles` and status.
- **Positive regression:** establish grape on day 200; assert factor includes ×0.85 and the
  prune alert names `nextOpenDay: 345`.   **Negative regression:** establish on day 20 (inside
  window), prune same day; assert no ×0.85 and `lastPruneYearIndex === yearIndex`.
- Re-verified: prune penalty `perennial-blocks.ts:1286`; window guard `:443-448`; grape dormancy `345-60` `:105-106` (source-verified). Scope note: for grape the penalty cannot affect a harvest inside 365/730 days (bearing is year 2), but it does drag the published factor/status for the establishment year.

## GRAPE-L1 (Low, confirmed) — Removal does not reconcile the removed asset basis
- **Severity:** Low. **Evidence:** source-verified.
- **Symbol:** `removeBlock` posting (`src/farmbench/engine/perennial-blocks.ts:1236-1248`).
- **Why it matters:** establishment debits `equipment` by full cost (`388-400`); removal credits
  `equipment` only by salvage. The unrecovered `cost - salvage` remains as a residual debit with
  no loss posting. NAV is unaffected because it reads structures, not the equipment account.
- **Exact fix:** add a `losses` debit for `cost basis - salvage` (or debit the written-down
  structure basis) so the asset account clears.
- **Positive regression:** establish then remove; assert `equipment` balance for the block is
  zero and a loss line equals the write-down.   **Negative regression:** removal is retried;
  assert `NO_PERENNIAL_BLOCK` and no second posting.
- Re-verified: establishment `equipment` debit `perennial-blocks.ts:388-400`; removal `equipment` credit only salvage `:1236-1248` (source-verified).
- **Improved fix:** credit `equipment` for the residual `cost basis - salvage` against a `losses` debit in the same posting (or book the written-down basis), and key the regression to the block's memo because `equipment` is a shared account. Do not derive the loss from structure resale: that basis belongs to the `structures` account, not `equipment`.

## GRAPE-L2 (Low, confirmed) — Block NAV is priced in the structures bucket, not the perennial bucket
- **Severity:** Low. **Evidence:** source-verified.
- **Symbol:** structure creation `src/farmbench/engine/perennial-blocks.ts:401-408`; NAV sums
  `src/farmbench/engine/scoring.ts:584-590`; haircuts `798-820`.
- **Why it matters:** `PERENNIAL-<fieldId>` is a `structures[]` row, so forced liquidation
  applies the `structures: 0.5` haircut, while the dedicated `perennial: 0.85` bucket applies to
  `crops.perennial`. This is conservative but inconsistent with the published perennial basis
  and makes `removeBlock` (which pays holding resale) relatively attractive against the forced
  mark.
- **Exact fix:** either classify block structures into the `perennial` NAV bucket or document
  that the structure bucket is intentional.
- **Positive regression:** terminal state with a block; assert the NAV component is reported in
  the documented bucket and the forced haircut matches.   **Negative regression:** no block;
  assert the perennial bucket is unchanged.
- Re-verified: structure row `perennial-blocks.ts:401-408`; NAV structures `scoring.ts:584-590`; haircuts `structures: 0.5` / `perennial: 0.85` `scoring.ts:798-820` (source-verified). Precision: at condition 94 the holding NAV contribution is ≈0.94 of basis while the forced-liquidation mark is ≈0.44, versus ≈0.94 cash on removal - the inconsistency is larger than stated, not smaller.

## GRAPE-L3 (Low, confirmed) — No cold-chain seam for fruit lots (documented limitation)
- **Severity:** Low. **Evidence:** source-verified.
- **Symbol:** `FRUIT_INSTANT_SALE_BASIS` (`src/farmbench/engine/perennial-blocks.ts:280-284`);
  `sellPerennialFruitLot` (`1001-1124`).
- **Why it matters:** holding a lot warm or long cannot change settlement; there is no
  `flowerQuality`/cooler seam. This is explicitly documented as instant-sale, so it is a
  coverage limitation rather than a defect.
- **Exact fix:** none required unless cold storage is desired; if so, route fruit through the
  cooler-held path with a persisted holding stamp.
- **Positive regression:** sell a fresh lot; assert book value.   **Negative regression:** relabel
  the lot as cooled; assert `INSTANT_SALE_ONLY`.
- Re-verified: `FRUIT_INSTANT_SALE_BASIS` `perennial-blocks.ts:280-284`; relabel guard `:295-300,1049-1051`; sale `:1001-1124` (source-verified). No fix required; documented limitation stands.

## GRAPE-L4 (Low, confirmed) — Disposal accepts any perennial fruit lot, not only refused grades
- **Severity:** Low. **Evidence:** source-verified.
- **Symbol:** `disposePerennialFruitLot` (`src/farmbench/engine/perennial-blocks.ts:1133-1190`).
- **Why it matters:** the function is documented as the refusal exit but does not require
  `FRUIT_REFUSED_GRADES.includes(lot.grade)`. An agent can pay `2,500¢` to destroy a sound lot.
  It mints nothing, so this is an economic footgun, not an exploit.
- **Exact fix:** require a refused grade (or an explicit `force` argument) before disposal.
- **Positive regression:** dispose a `sample` lot; assert `2,500¢` loss and lot removed.
  **Negative regression:** dispose a US No. 1 lot; assert rejection with a specific code and no
  ledger move.
- Re-verified: `disposePerennialFruitLot` `perennial-blocks.ts:1133-1190` still has no grade check; flat cost `FRUIT_DISPOSAL_COST_CENTS = 2_500` `:309` (source-verified). Fix is valid as written.

## New findings (enhancement pass)

### NEW-01 (High) — Block NAV structure is sellable while the block stays live, and removal then throws
- **Evidence class:** source-verified.
- **Location:** structure created as `PERENNIAL-<fieldId>` (`src/farmbench/engine/perennial-blocks.ts:246-248,401-408`); salvage read `:1213`; removal posting `:1236-1248`; `structureInUse` (`src/farmbench/tools/registry/structures.ts:51-119`) has no block check; `sell_structure` handler `:137-299`; ledger rejects non-positive amounts (`src/farmbench/engine/ledger.ts:552-570`, amount check `:565-569`).
- **Why it matters:** `sell_structure` accepts the block's `PERENNIAL-<fieldId>` structure because occupancy only checks inventory, fuel deliveries, herds, laid-up machines and work orders. The block stays on the field (and keeps bearing) after its NAV-bearing structure has been converted to cash. A following `remove_perennial_block` finds no structure, computes `salvageValueCents = 0` (`:1213`), and calls `postLedgerEntry` with a zero amount, which throws `TypeError` - an uncaught handler throw / harness error rather than a coded refusal.
- **Fix:** treat `field.perennialBlock` as structure occupancy in `structureInUse` (reason `structure belongs to a perennial block`, enabling tool `remove_perennial_block`), and make `removeBlock` refuse a missing structure or skip the posting when `salvageValueCents <= 0`.
- **Positive regression:** establish a grape block, then `sell_structure` with `structureId: PERENNIAL-<fieldId>` → `PRECONDITION_FAILED` naming the block; then `remove_perennial_block` → OK with a positive salvage posting.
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
- **Why it matters:** for a wrap window such as grape prune 345-60, at day 200 the window reopens at day 345 of the *same* `yearIndex`, but `late > 0` forces `yearIndex + 1`. A prune then would stamp the current year, so the alert makes the agent wait a year too long. The formula is correct only for non-wrap windows (e.g. thin).
- **Fix:** derive the next opening ordinal from day arithmetic (`day < startDay ? yearIndex : yearIndex + 1`) instead of `late > 0`.
- **Positive regression:** at day 200 the prune alert shows `nextOpenDay: 345` and `nextOpenYearIndex === clock.yearIndex`.
- **Negative regression:** after the thin window (non-wrap), `nextOpenYearIndex` remains the following year.

## Enhancement pass summary
Counts: 7 confirmed / 0 corrected / 0 invalidated / 5 new.
- **Confirmed:** GRAPE-M1, GRAPE-M2, GRAPE-M3, GRAPE-L1, GRAPE-L2, GRAPE-L3, GRAPE-L4.
- **Corrected:** none (M3 scope and L2 magnitude annotated; no severity change).
- **Invalidated:** none.
- **Superseded:** none.
- **Needs-runtime:** none - every disposition is source-settled.
- **New:** NEW-01 (High), NEW-02 (Medium), NEW-03 (Medium), NEW-04 (Low), NEW-05 (Low).
- Fix assessment: M1 valid as written (run before the year index advances); M2 valid as written (do not duplicate the establishment successor path); M3 valid as written; L1 needs improvement (shared `equipment` account - see Improved fix); L2 valid as written; L3 none required; L4 valid as written.
- Collision: every fix here touches shared perennial-block code also covered by 18-apple-orchard, 20-peach-orchard and 21-cherry-orchard - apply once.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-PERENNIAL-NAV` - Perennial block structure not sellable while live; lien/harvest guards. Source: `engine/perennial-blocks.ts; tools/registry/structures.ts`. Test: `tests/unit/engine/enh-perennial-block-sale.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
