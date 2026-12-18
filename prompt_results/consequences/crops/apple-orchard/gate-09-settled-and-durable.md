# Gate 9 — Settled and durable (apple)

**Verdict: Pass with caveats.** Care, sale, disposal and removal post exactly one balanced ledger entry per successful action, and the block/lot/structure mutations are plain persisted state that survives snapshots and replay. Duplicate calls are rejected by persisted guards rather than re-posted. Harvest itself posts no ledger entry (the lot is the asset), consistent with the other crop-sale paths, so the ledger's inventory account does not mirror the fruit lot.

## Trace tuple

| Trace item | Evidence |
|---|---|
| Public tool/action and schema | Care/sale/remove tools as registered [source-verified]. |
| Registration / availability predicate | `TOOL_REGISTRY`, `M/A/E` [source-verified]. |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts` lines 138–706 [source-verified]. |
| Engine mutation | `#applyBlockWork`, `#harvestBlock`, `#sellPerennialFruitLot`, `#disposePerennialFruitLot`, `#removeBlock` [source-verified]. |
| Scheduler / Night caller | None for settlement; monthly structure wear is the only background write [source-verified]. |
| Persisted state | Ledger, cash, block stamps, lot, structure, field history [source-verified]. |
| Observation / alert | Ledger/postings surface through the observation's postings; no settlement is written by a read [source-verified]. |
| Recovery action | n/a for settlement; disposal is the refused-lot exit. |
| Buyer / disposal gate | Sale/disposal guards (gate 8). |
| Ledger / NAV settlement | `postLedgerEntry` with balanced entries; `finance.cashCents = accountBalanceCents(ledger, 'cash')` after every posting (perennial-blocks lines 624–642, 1198–1225, 1286–1309, 1417–1449) [source-verified]. |
| Exact source symbol | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` (1125), `#removeBlock` (1325) [source-verified]. |
| Evidence class | source-verified. |

## Single-posting proofs

- **Prune/thin.** The stamp is written in the same state replacement as the posting
  (`applyBlockWork` lines 622–642). A retry in the same season/year reads the new stamp and
  returns `PRECONDITION_FAILED` before any posting (prune 533–535; thin 585–587)
  [source-verified].
- **Harvest.** `lastPerennialHarvestYearIndex` and the non-advisory `yieldHistory` entry are
  checked before minting (977–1003), and `DUPLICATE_LOT` checks the deterministic lot id
  `FRUIT-<fieldId>-<year>` (1000–1003) [source-verified]. A retry cannot mint a second lot or a
  second history row.
- **Sale.** The lot is consumed with `consumeInventoryQuantity`; a retry finds no lot and
  returns `NO_SUCH_LOT` (1164–1169) [source-verified].
- **Disposal.** Same lot-consumption guard; a retry is `NO_SUCH_LOT` and posts nothing
  (1274–1284) [source-verified].
- **Removal.** The block and structure are removed in the returned state; a retry is
  `NO_PERENNIAL_BLOCK` (1332–1333) [source-verified].
- **Replay.** All apple paths are pure functions of `FarmState` + `SimClock` + seed; the only
  randomness at harvest is `uniform(seed, 'agronomy.yield_noise', day, phase, 0)` with a
  deterministic phase from `rngPhaseCoordinate` (`src/farmbench/core/rng.ts` 99–123). No
  `Date.now`, no mutable module state, so a replayed tick produces the same ledger and lot
  [source-verified].
- **Snapshots.** Every mutated section is a plain serialisable field of `FarmState`
  (`fields`, `structures`, `inventory`, `ledger`, `finance`, `programsState`, `extendedSystems`);
  the dispatcher commits replacement state only after validation (`lat.md/tools.md` line 21)
  [source-verified].

## Caveats

1. **Harvest is off-ledger.** `harvestBlock` appends the lot without an `inventory` ledger entry; the sale posts `cash`/`crop_sales` without crediting `inventory` (1203–1208). This matches the existing specialty-sale convention (`src/farmbench/tools/registry/markets-specialty.ts` 1787–1800; `src/farmbench/engine/markets.ts` 1055–1093), but it means the ledger's `inventory` account does not track fruit lots; NAV reads `state.inventory` directly (`scoring.ts` 771–779).
2. **No explicit unharvested settlement.** Nothing posts at year rollover for an unharvested bearing block; the block simply carries forward (see gate 5). No carry cost is invented here, matching the documented design ("No carry cost is posted: the marker is inspectable history, not a charge", `perennial-blocks.ts` 1029–1031).
3. **Structure salvage basis.** Removal credits `equipment` for the worn resale value (1417–1436). The original establishment debit was `equipment` at full cost (467–479), so a worn removal leaves a residual `equipment` balance that no apple-specific posting clears. NAV prices structures from `structures[]`, not the ledger, so the score is unaffected; the ledger carries the residual.
