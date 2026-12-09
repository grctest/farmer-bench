# Findings and fixes — apple orchard

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

## Resolved since prior audit
No prior apple-orchard consequence report existed under `prompt_results/`, so there are no old findings to resolve or carry.

## Open findings

### AP-01 (Medium, confirmed) — No in-horizon economic return for a new apple block (design/horizon)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/perennial-blocks.ts:93` (`bearingAgeYears: 4`), harvest gate `:864`, establishment cost `:96`.
- **Why it matters:** neither 365 nor 730 days can bear fruit on a newly established apple block, so the apple economic loop is untestable in the default audit horizon. This is disclosed (`perennialBlockView:1354`) but is a real viability limit.
- **Exact fix:** none required to correctness; add a docs note in `lat.md/crops.md` and a regression that asserts `NOT_BEARING` before year 4 and a bearing harvest at year 4.
- **Positive regression:** year-4 block → `harvestBlock` succeeds, one lot.
- **Negative regression:** year-3 block → `NOT_BEARING`, no lot, no posting.
- Re-verified: `bearingAgeYears: 4` at `perennial-blocks.ts:93`, age gate `:863-864`, establishment cost `:96` (source-verified). A 730-day run ends at yearIndex 1 (age 2), so the first harvest is year 3, day 1096+.

### AP-02 (Low, corrected) — Prompt premise drift: disease spread exists
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/crop-quality.ts:1635` (`apple: 'orchard_replant'`), `perennial-blocks.ts:702` (`recordBlockDiseasePressure`), `:1225` (removal history row).
- **Why it matters:** the prompt instructs the auditor to report a missing disease path; the code has one. Recording it prevents a false gap finding.
- **Exact fix:** update the audit map in `lat.md`, not the prompt.
- **Positive regression:** remove a diseased block → successor on the same field sees reduced quality.
- **Negative regression:** clean block removal records zero pressure and leaves the successor neutral.
- Re-verified: `apple: 'orchard_replant'` at `crop-quality.ts:1635`; stamp writer at `perennial-blocks.ts:702-724`; removal history row at `:1225-1233` (source-verified).
- **Correction (enhancement pass):** the disease path is only partly live. `recordBlockDiseasePressure` has no caller in `src/farmbench` (grep: definition only), so disease can arrive only from an opening/seed state or from `orchardReplantSuccessorPressure` at establishment (`perennial-blocks.ts:363-366`). The prompt premise is stale, but the spread path is not fully implemented; the positive regression above needs a seeded or inherited disease stamp to be reachable.
- **Improved fix:** update the audit map in `lat.md` **and** either wire a bounded in-season disease increment through `recordBlockDiseasePressure` or document opening-state-only disease. The same shared fix is claimed by `19-grape-vineyard` (GRAPE-M2), `20-peach-orchard` (PEACH-M2) and `21-cherry-orchard` (CHERRY-M2); apply it once in `perennial-blocks.ts`.

### AP-03 (Low, confirmed) — Frost hardiness provisional for `apple` (calibration)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/water-rights.ts:1177` (`apple: -2`), `FROST_HARDINESS_PROVISIONAL_CROP_IDS` (`:1194`).
- **Why it matters:** winter injury priced at harvest/removal from an uncalibrated threshold.
- **Exact fix:** source a calibrated hardiness value.
- **Positive regression:** cold night below hardiness → `frostInjuryPct > 0` and factor drag.
- **Negative regression:** mild winter → zero injury.
- Re-verified: `apple: -2` at `water-rights.ts:1177`, listed provisional at `:1194`; the stamp has a live weather caller (`winterInjuryStampedField`, `perennial-blocks.ts:672-689`, called from `agronomy.ts:1315-1320`) and is priced at harvest through `perennialBlockFactor` (`:1293-1296`) (source-verified). Wording note: removal does not price winter injury; only the factor does.

## Non-findings
- Establishment, care windows/once-per-year guards, factor clamps, bearing gate, refuse/lien/instant-sale gates, and resale-basis salvage are implemented and source-verified.

## New findings (enhancement pass)

### NEW-01 (High) — Block NAV structure is sellable while the block stays live, and removal then throws
- **Evidence class:** source-verified.
- **Location:** structure created as `PERENNIAL-<fieldId>` (`src/farmbench/engine/perennial-blocks.ts:246-248,401-408`); salvage read `:1213`; removal posting `:1236-1248`; `structureInUse` (`src/farmbench/tools/registry/structures.ts:51-119`) has no block check; `sell_structure` handler `:137-299`; ledger rejects non-positive amounts (`src/farmbench/engine/ledger.ts:552-570`, amount check `:565-569`).
- **Why it matters:** `sell_structure` accepts the block's `PERENNIAL-<fieldId>` structure because occupancy only checks inventory, fuel deliveries, herds, laid-up machines and work orders. The block stays on the field (and keeps bearing) after its NAV-bearing structure has been converted to cash. A following `remove_perennial_block` finds no structure, computes `salvageValueCents = 0` (`:1213`), and calls `postLedgerEntry` with a zero amount, which throws `TypeError` - an uncaught handler throw / harness error rather than a coded refusal. Even without removal, the block is decapitalised while still producing.
- **Fix:** treat `field.perennialBlock` as structure occupancy in `structureInUse` (reason `structure belongs to a perennial block`, enabling tool `remove_perennial_block`), and make `removeBlock` refuse a missing structure or skip the posting when `salvageValueCents <= 0` instead of posting zero.
- **Positive regression:** establish an apple block, then `sell_structure` with `structureId: PERENNIAL-<fieldId>` → `PRECONDITION_FAILED` naming the block; then `remove_perennial_block` → OK with a positive salvage posting.
- **Negative regression:** `remove_perennial_block` first, then `sell_structure` on the same id → `UNKNOWN_STRUCTURE`; a fully depreciated structure (`resaleValueCents = 0`) removed → OK, no ledger entry, no throw.

### NEW-02 (Medium) — Removal bypasses the lien sale guard
- **Evidence class:** source-verified.
- **Location:** `removeBlock` (`perennial-blocks.ts:1193-1272`, no `lienSaleGuard`); contrast `sell_structure` (`structures.ts:176-190`) and `sellPerennialFruitLot` (`perennial-blocks.ts:1058-1061`); guard contract (`src/farmbench/engine/lender.ts:807-825`).
- **Why it matters:** a lien pledged against the block's structure id can be cashed out through `remove_perennial_block`, which pays salvage to the farmer and deletes the collateral without the `SALE_REQUIRES_LIEN_RELEASE` check every other sale outlet applies. The lender marker survives against an asset that no longer exists.
- **Fix:** call `lienSaleGuard(state.programsState?.applications ?? [], blockStructureId(fieldId))` in `removeBlock` before the posting and return `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'pay_off_lien'` when refused. Shared with reports 19/20/21; apply once.
- **Positive regression:** pledge `PERENNIAL-<fieldId>` as collateral; `remove_perennial_block` → refused; pay off/release the lien → removal OK.
- **Negative regression:** an unpledged block removes exactly as today with one salvage posting.

### NEW-03 (Medium) — A skipped bearing year leaves no durable marker unless the block is harvested later
- **Evidence class:** source-verified.
- **Location:** `recordBlockSkippedYear` (`perennial-blocks.ts:773-815`) is exported but has no caller in `src/farmbench` (grep: definition only); `backfillSkippedYears` (`:822-847`) runs only inside `harvestBlock` (`:919-936`).
- **Why it matters:** the harvest-year gap is only marked as `skipped` when a later harvest occurs. If an apple block skips a bearing year and is then removed or left unharvested, no persisted history records the gap, contrary to Gate 5 and scenario N4. (Same root cause as GRAPE-M1/PEACH-M1/CHERRY-M1; apple had no equivalent open finding.)
- **Fix:** call `recordBlockSkippedYear` at year rollover for every bearing block with no real record for the closing year, keeping the existing collision guards; shared fix across the four orchard reports.
- **Positive regression:** establish apple, reach a bearing year, skip harvest, roll the year → `yieldHistory` contains `{year, score: 0, skipped: true}` and the biennial mean excludes it.
- **Negative regression:** harvest that year → no skip marker and `recordBlockSkippedYear` is a no-op.

### NEW-04 (Medium) — Thinning has no beneficial path; a skipped thin is consequence-free at the seeded load
- **Evidence class:** source-verified.
- **Location:** `establishBlock` seeds `cropLoadPct = targetCropLoadPct` (`perennial-blocks.ts:375`); overload penalty only when `load > target` (`:1287-1290`); `thinFruit` is the only other writer (`:478-521`, `:517`); no other `cropLoadPct` writer in `src/farmbench`.
- **Why it matters:** crop load never rises on its own, so the overload penalty can only be self-inflicted and thinning at or below target changes nothing. The prompt's "overload / skip thinning" failure class therefore has no natural trigger and the mandated annual thin is a paid no-op unless the agent first raises the load itself.
- **Fix:** model natural load growth per bearing year (fruit set) so in-window thinning to target removes a real penalty, or add a bounded fruit-size/quality benefit for lower load; otherwise document load as a pure agent-set parameter and drop the overload expectation.
- **Positive regression:** a bearing block left unthinned with load above target shows the published overload term; an in-window thin to target recovers exactly that term while paying the care cost.
- **Negative regression:** thinning to 0 yields no bonus above the clamp and still never mints value; skipping thin at target leaves the factor unchanged (documented, not silently beneficial).

### NEW-05 (Low) — `nextTool` advertises harvest on a juvenile block
- **Evidence class:** source-verified.
- **Location:** `perennialBlockView` (`perennial-blocks.ts:1360-1365`), `yearsToBearing` (`:1354`), harvest gate (`:863-864`); published as `enablingTool` (`src/farmbench/engine/observe-alerts.ts:3034-3046`).
- **Why it matters:** after prune and thin in year 0, `nextTool` becomes `harvest_perennial_block` even though the block is juvenile and that tool returns `NOT_BEARING`. The enabling tool contradicts `yearsToBearing` and sends the agent to an impossible action.
- **Fix:** include bearing state in `nextTool` (e.g. keep `harvest_perennial_block` only when `yearsToBearing === 0`, otherwise publish a wait/status hint).
- **Positive regression:** juvenile block with care done → `nextTool !== 'harvest_perennial_block'`; harvest still returns `NOT_BEARING`.
- **Negative regression:** bearing block with care done → `nextTool === 'harvest_perennial_block'`; harvest succeeds.

### NEW-06 (Low) — `nextOpenYearIndex` is one year late for wrap dormant windows
- **Evidence class:** source-verified.
- **Location:** `perennialBlockAlerts` (`perennial-blocks.ts:1436`, `:1451`, `:1474`), `daysPastWindow` (`:1386-1392`), clock year boundary (`src/farmbench/engine/clock.ts:99-131`).
- **Why it matters:** for a wrap window such as apple prune 350-70, at day 200 the window reopens at day 350 of the *same* `yearIndex`, but `late > 0` forces `yearIndex + 1`. A prune performed then would stamp the current year, so the alert makes the agent wait a year too long. The formula is correct only for non-wrap windows (e.g. thin).
- **Fix:** derive the next opening ordinal from day arithmetic (`day < startDay ? yearIndex : yearIndex + 1`) instead of `late > 0`.
- **Positive regression:** at day 200 the prune alert shows `nextOpenDay: 350` and `nextOpenYearIndex === clock.yearIndex`.
- **Negative regression:** after the thin window (non-wrap), `nextOpenYearIndex` remains the following year.

## Enhancement pass summary
Counts: 2 confirmed / 1 corrected / 0 invalidated / 6 new.
- **Confirmed:** AP-01, AP-03.
- **Corrected:** AP-02 (disease path exists but the in-season writer is dead; fix widened).
- **Invalidated:** none.
- **Superseded:** none.
- **Needs-runtime:** none - every disposition is source-settled.
- **New:** NEW-01 (High), NEW-02 (Medium), NEW-03 (Medium), NEW-04 (Medium), NEW-05 (Low), NEW-06 (Low).
- Shared fixes (NEW-01, NEW-02, NEW-03, NEW-04, NEW-05, NEW-06) also appear in the sibling orchard reports 19/20/21; apply once in the shared engine/registry code.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-PERENNIAL-NAV` - Perennial block structure not sellable while live; lien/harvest guards. Source: `engine/perennial-blocks.ts; tools/registry/structures.ts`. Test: `tests/unit/engine/enh-perennial-block-sale.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
