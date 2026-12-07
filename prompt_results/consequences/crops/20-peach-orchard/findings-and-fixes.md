# Findings and fixes — peach orchard

Counts: **0 Critical, 0 High, 3 Medium, 4 Low.**

## Resolved since prior audit
No prior `prompt_results/` artifacts exist here. Prompt premises reconciled:
- "`ROTATION_PATHOGEN_HOST_GROUPS` has no `peach`" → **resolved**: `peach: 'orchard_replant'`
  (`src/farmbench/engine/crop-quality.ts:1636`).
- "no disease state exists in `perennial-blocks.ts`" → **resolved**: `diseasePressurePct` exists
  and is consumed (`src/farmbench/engine/perennial-blocks.ts:54-61,1297-1299`).

## PEACH-M1 — Skipped-year marker has no live writer
- **Severity:** Medium. **Evidence:** source-verified.
- **Symbol:** `recordBlockSkippedYear` (`src/farmbench/engine/perennial-blocks.ts:773-815`);
  `backfillSkippedYears` (`822-847`).
- **Why:** exported but never called; markers only appear at a later harvest, so a permanently
  skipped bearing year leaves no durable history (Gate 5, N4).
- **Fix:** call it at season/year rollover for bearing blocks with no real record, keeping the
  collision guards.
- **Positive regression:** establish peach, reach a bearing year, skip harvest, roll over;
  assert `{year, score:0, skipped:true}` in `yieldHistory` and exclusion from the biennial mean.
  **Negative regression:** harvest the year; assert no skip marker and a no-op call.

## PEACH-M2 — Disease-pressure writer has no live caller
- **Severity:** Medium. **Evidence:** source-verified.
- **Symbol:** `recordBlockDiseasePressure` (`src/farmbench/engine/perennial-blocks.ts:702-724`);
  `perennialBlockHealthFactor` (`src/farmbench/engine/crop-quality.ts:2534-2540`).
- **Why:** disease is consumed and carried to replant but never raised by the tick, so N5 is not
  reachable from a clean farm.
- **Fix:** wire a bounded increment from an agronomy/rotation event (beside
  `agronomy.ts:1310-1320`) or document opening-state-only disease.
- **Positive regression:** seed `diseasePressurePct: 50`; assert health term `0.925`, `high`
  disease alert, and removal records 50. **Negative regression:** clean block; assert no alert,
  health `1.000`, successor pressure `0`.

## PEACH-M3 — Establishment outside the dormant window carries automatic ×0.85
- **Severity:** Medium. **Evidence:** source-verified (arithmetic).
- **Symbol:** prune term (`src/farmbench/engine/perennial-blocks.ts:1286`); window guard
  (`443-448`); peach dormancy `350–60` (`122-123`).
- **Why:** a block established in the growing season cannot be pruned yet is penalized all year,
  with no first-year caveat in the profile disclosure.
- **Fix:** waive the penalty in the establishment year before the first dormant window, or
  disclose `firstPruneWindow`.
- **Positive regression:** establish day 200; assert ×0.85 and prune alert `nextOpenDay: 350`.
  **Negative regression:** establish day 20, prune; assert no ×0.85.

## PEACH-L1 — Removal does not reconcile the removed asset basis
- **Severity:** Low. **Evidence:** source-verified.
- **Symbol:** `removeBlock` posting (`src/farmbench/engine/perennial-blocks.ts:1236-1248`).
- **Why:** establishment debits equipment by full cost (`388-400`); removal credits only
  salvage, leaving a residual debit with no loss line. NAV is unaffected.
- **Fix:** post a loss for `basis - salvage` so the asset account clears.
- **Positive regression:** establish then remove; assert zero block equipment balance and a loss
  line. **Negative regression:** retry removal; assert `NO_PERENNIAL_BLOCK`, no second posting.

## PEACH-L2 — Block NAV is priced in the structures bucket
- **Severity:** Low. **Evidence:** source-verified.
- **Symbol:** structure creation (`perennial-blocks.ts:401-408`); NAV (`scoring.ts:584-590`);
  haircuts (`798-820`).
- **Why:** `PERENNIAL-<fieldId>` is a `structures[]` row, so forced liquidation uses `0.5`, not
  the `perennial: 0.85` bucket. Conservative but inconsistent, and makes removal at holding
  resale relatively attractive.
- **Fix:** classify block structures into the perennial NAV bucket or document the intent.
- **Positive regression:** terminal NAV with a block reports the documented bucket and haircut.
  **Negative regression:** no block leaves the perennial bucket unchanged.

## PEACH-L3 — No cold-chain seam for fruit lots (documented limitation)
- **Severity:** Low. **Evidence:** source-verified.
- **Symbol:** `FRUIT_INSTANT_SALE_BASIS` (`perennial-blocks.ts:280-284`); sale (`1001-1124`).
- **Why:** holding warm/long cannot change settlement; explicit instant-sale design.
- **Fix:** none unless cold storage is wanted; then route through the cooler-held path with a
  persisted holding stamp.
- **Positive regression:** sell fresh lot at book value. **Negative regression:** relabel as
  cooled; assert `INSTANT_SALE_ONLY`.

## PEACH-L4 — Disposal accepts any perennial fruit lot
- **Severity:** Low. **Evidence:** source-verified.
- **Symbol:** `disposePerennialFruitLot` (`perennial-blocks.ts:1133-1190`).
- **Why:** documented as the refusal exit but does not require a refused grade; an agent can pay
  `2,500¢` to destroy a sound lot. Mints nothing.
- **Fix:** require a refused grade or an explicit `force` flag.
- **Positive regression:** dispose a `sample` lot; assert loss and removal. **Negative
  regression:** dispose a US No.1 lot; assert rejection and no ledger move.
