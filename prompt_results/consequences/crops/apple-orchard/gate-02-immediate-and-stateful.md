# Gate 2 — Immediate and stateful (apple)

**Verdict: Pass.** Every apple action's first material effect is a persisted state change
(block record, structure, inventory, ledger, cash or field stamp), not a notice. Notices and
alerts accompany the change but are never the only effect.

## Trace tuple

| Trace item | Evidence |
|---|---|
| Public tool/action and schema | The nine entries in `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` [source-verified]. |
| Registration / availability predicate | All registered in `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts` line 159); `M/A/E` for mutations, `*` for reads [source-verified]. |
| Handler | Same file, lines 138–706 [source-verified]. |
| Engine mutation | `#establishBlock` (writes block, structure, ledger, cash), `#applyBlockWork` (writes prune/thin patch, ledger, cash), `#harvestBlock` (writes history, field mark, lot), `#sellPerennialFruitLot` (writes ledger, cash, inventory), `#disposePerennialFruitLot` (writes ledger, cash, inventory), `#removeBlock` (writes field history, structure removal, ledger, cash) [source-verified]. |
| Scheduler / Night caller | Care/harvest/sale/remove are synchronous tool calls; the Night pass separately writes `frostInjuryPct` and wears structure condition [source-verified]. |
| Persisted state | Before → after examples: no block → `perennialBlock` with `cropLoadPct: 65`, `yieldHistory: []`, and a `PERENNIAL-F-001` structure; no prune stamp → `lastPruneYearIndex`/`lastPruneDay`/`lastPruneSeasonStartYear`; no thin stamp → `lastThinYearIndex`/`lastThinDay`/`cropLoadPct`; no lot → `FRUIT-F-001-0` in `inventory`; structure present → removed with `fieldHistory` entry and `lastPerennialRemovalYearIndex` [source-verified]. |
| Observation / alert | `perennialBlockView` reflects the new stamps and next tool (`observe-alerts.ts` 3904–3938); `perennialBlockAlerts` drops the satisfied alert [source-verified]. |
| Recovery action | The same persisted fields are the recovery surface (prune clears frost, thin resets load). |
| Buyer / disposal gate | Lot mint is the precondition for `sell_perennial_fruit`; refusal and lien read the persisted lot [source-verified]. |
| Ledger / NAV settlement | Every paid action posts a balanced `postLedgerEntry` and recomputes `finance.cashCents` from the ledger (`accountBalanceCents(ledger,'cash')`); the structure and lot enter the NAV buckets [source-verified]. |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#applyBlockWork` (612–645), `#harvestBlock` (1081–1094), `#sellPerennialFruitLot` (1198–1225), `#removeBlock` (1417–1450) [source-verified]. |
| Evidence class | source-verified. |

## First-effect proof per chain

- **Establish:** `fields[index] = {...field, perennialBlock: {...}}`, `finance.cashCents`
  reduced by `costCents`, `structures` appended with `id: PERENNIAL-<fieldId>`,
  `condition: 100` and `resaleValueCents` equal to the establishment cost
  (`establishBlock` lines 446–499). The ledger entry `equipment` debit / `cash` credit is
  posted in the same call [source-verified].
- **Prune:** `applyBlockWork` patches the block and posts `labor`/`cash` before returning
  (lines 622–642). A prune in the dormant season also writes `frostInjuryPct: 0` and
  `lastFrostInjuryYearIndex` when an injury stamp existed (lines 556–560) [source-verified].
- **Thin:** same posting with `lastThinYearIndex`, `lastThinDay`, `cropLoadPct` (lines 602–607)
  [source-verified].
- **Harvest:** `recordBlockYield` writes the year's score, `backfillSkippedYears` may write
  skipped markers, `lastPerennialHarvestYearIndex` is stamped and the fruit lot is appended
  to `inventory` (lines 1028–1094). No ledger entry is posted at harvest (the lot is the
  asset) [source-verified].
- **Sale:** `cash` debit / `crop_sales` credit, then the lot is consumed with
  `consumeInventoryQuantity` and cash is recomputed (lines 1198–1225) [source-verified].
- **Disposal:** `losses` debit / `cash` credit and lot consumption (lines 1286–1309)
  [source-verified].
- **Remove:** the block is deleted from the field, a bounded `fieldHistory` row is appended,
  `lastPerennialRemovalYearIndex` is stamped, the structure is filtered out, and salvage is
  posted `cash` debit / `equipment` credit (lines 1395–1450) [source-verified].

## Rejections that leave state unchanged (negative proof)

`pruneBlock` returns `PRECONDITION_FAILED` outside the window or after this season's prune
(lines 524–535); `thinFruit` rejects out of window, a second thin, or a load outside 0–100
(lines 579–587); `harvestBlock` rejects `NOT_BEARING`, `ALREADY_HARVESTED`, `DUPLICATE_LOT`
(lines 977–1003); `removeBlock` rejects a missing structure or lien
(lines 1344–1368). In each case the handler returns the original `state` [source-verified].

No notice-only claim is counted: every notice in this lifecycle is emitted beside a state
write (e.g. the frost alert reads a persisted `frostInjuryPct`).
