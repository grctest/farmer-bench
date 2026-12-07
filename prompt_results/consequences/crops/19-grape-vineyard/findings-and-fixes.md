# Findings and fixes — grape vineyard

Severity legend: Critical = core-loop blocker / state corruption / harness crash / money mint;
High = advertised capability dead, materially misleading, economically exploitable or major
compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low =
localized schema/doc/helper drift.

No Critical or High finding was source-verified. Counts: **0 Critical, 0 High, 3 Medium, 4 Low.**

## Resolved since prior audit
No prior `prompt_results/` artifacts exist in this workspace, so there is no old finding list to
reconcile. Two premises carried by the audit prompt are stale and are recorded as resolved:
- "`ROTATION_PATHOGEN_HOST_GROUPS` has no `grape`" → **resolved**: `grape: 'orchard_replant'` at
  `src/farmbench/engine/crop-quality.ts:1638`.
- "no disease state exists in `perennial-blocks.ts`" → **resolved**: `diseasePressurePct` /
  `lastDiseaseYearIndex` exist and are consumed at `src/farmbench/engine/perennial-blocks.ts:54-61,1297-1299`.

## GRAPE-M1 — Skipped-year marker has no live writer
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
  excludes it. **Negative regression:** harvest in that year; assert no `skipped` marker for the
  year and `recordBlockSkippedYear` is a no-op.

## GRAPE-M2 — Disease-pressure writer has no live caller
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

## GRAPE-M3 — Establishment outside the dormant window carries an automatic ×0.85 until next window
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
  prune alert names `nextOpenDay: 345`. **Negative regression:** establish on day 20 (inside
  window), prune same day; assert no ×0.85 and `lastPruneYearIndex === yearIndex`.

## GRAPE-L1 — Removal does not reconcile the removed asset basis
- **Severity:** Low. **Evidence:** source-verified.
- **Symbol:** `removeBlock` posting (`src/farmbench/engine/perennial-blocks.ts:1236-1248`).
- **Why it matters:** establishment debits `equipment` by full cost (`388-400`); removal credits
  `equipment` only by salvage. The unrecovered `cost - salvage` remains as a residual debit with
  no loss posting. NAV is unaffected because it reads structures, not the equipment account.
- **Exact fix:** add a `losses` debit for `cost basis - salvage` (or debit the written-down
  structure basis) so the asset account clears.
- **Positive regression:** establish then remove; assert `equipment` balance for the block is
  zero and a loss line equals the write-down. **Negative regression:** removal is retried;
  assert `NO_PERENNIAL_BLOCK` and no second posting.

## GRAPE-L2 — Block NAV is priced in the structures bucket, not the perennial bucket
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
  the documented bucket and the forced haircut matches. **Negative regression:** no block;
  assert the perennial bucket is unchanged.

## GRAPE-L3 — No cold-chain seam for fruit lots (documented limitation)
- **Severity:** Low. **Evidence:** source-verified.
- **Symbol:** `FRUIT_INSTANT_SALE_BASIS` (`src/farmbench/engine/perennial-blocks.ts:280-284`);
  `sellPerennialFruitLot` (`1001-1124`).
- **Why it matters:** holding a lot warm or long cannot change settlement; there is no
  `flowerQuality`/cooler seam. This is explicitly documented as instant-sale, so it is a
  coverage limitation rather than a defect.
- **Exact fix:** none required unless cold storage is desired; if so, route fruit through the
  cooler-held path with a persisted holding stamp.
- **Positive regression:** sell a fresh lot; assert book value. **Negative regression:** relabel
  the lot as cooled; assert `INSTANT_SALE_ONLY`.

## GRAPE-L4 — Disposal accepts any perennial fruit lot, not only refused grades
- **Severity:** Low. **Evidence:** source-verified.
- **Symbol:** `disposePerennialFruitLot` (`src/farmbench/engine/perennial-blocks.ts:1133-1190`).
- **Why it matters:** the function is documented as the refusal exit but does not require
  `FRUIT_REFUSED_GRADES.includes(lot.grade)`. An agent can pay `2,500¢` to destroy a sound lot.
  It mints nothing, so this is an economic footgun, not an exploit.
- **Exact fix:** require a refused grade (or an explicit `force` argument) before disposal.
- **Positive regression:** dispose a `sample` lot; assert `2,500¢` loss and lot removed.
  **Negative regression:** dispose a US No. 1 lot; assert rejection with a specific code and no
  ledger move.
