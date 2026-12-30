# Gate 9 — Settled and durable

**Verdict: PASS (source-verified; runtime not re-probed).**

Every peach ledger line posts once, lot removal and structure release are idempotent against retries, and cash is always derived from the ledger. The only settlement weakness is that the refusal is not reflected in NAV (F3) and disposal can bypass a lien (F7).

## Trace tuple

- **Public tool / action and schema.** `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block`, plus refusal disposal.
- **Registration and availability predicate.** `perennialBlockToolEntries` (`registry/perennial-blocks.ts:140`).
- **Handler.** Engine functions post through `postLedgerEntry` (`src/farmbench/engine/ledger.ts`) and recompute `finance.cashCents = accountBalanceCents(ledger, 'cash')`.
- **Engine mutation.** Ledger append + state maps in the same returned state object (atomic; guards run before any posting).
- **Scheduler / Night caller.** None for settlement; wear writes NAV state only (no cash).
- **Persisted state.** `state.ledger` (append-only), `state.finance.cashCents`, `state.structures`, `state.inventory`, `state.fields`, `state.extendedSystems.wellbeing.workedHoursToday`.
- **Observation / alert.** `buildObservation` and `get_perennial_status` read the same post-state.
- **Recovery action.** Disposal/removal post once; no compensating duplicate path.
- **Buyer / disposal gate.** See gate 8.
- **Ledger / NAV settlement.** Entries:
  - Establish: `equipment` debit / `cash` credit `costCents`.
  - Prune: `labor` debit / `cash` credit `acres × 22,000`.
  - Thin: `labor` debit / `cash` credit `acres × 30,000`.
  - Sale: `cash` debit / `crop_sales` credit `lot.valueCents`.
  - Disposal: `losses` debit / `cash` credit 2,500.
  - Removal: `cash` debit / `equipment` credit `salvageValueCents` (skipped when 0).
- **Exact source symbols.** `postLedgerEntry`, `accountBalanceCents`, `consumeInventoryQuantity`, `establishBlock`, `applyBlockWork`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock`, `perennialBlockValueCents`, `blockStructureId`.
- **Evidence class.** source-verified.

## Idempotence and duplicate guards

| Duplicate / replay | Guard | Result |
|---|---|---|
| Establish twice | `field.perennialBlock !== undefined` → `PRECONDITION_FAILED` | no second block/structure/ledger |
| Establish after harvest in same crop year | `field.lastPerennialHarvestYearIndex === clock.yearIndex` | `PRECONDITION_FAILED` |
| Establish after removal in same crop year | `field.lastPerennialRemovalYearIndex === clock.yearIndex` | `PRECONDITION_FAILED` |
| Prune twice in one season | `lastPruneSeasonStartYear(block) === pruneSeasonStartYear` | `PRECONDITION_FAILED`, no ledger |
| Thin twice in one crop year | `block.lastThinYearIndex === clock.yearIndex` | `PRECONDITION_FAILED`, no ledger |
| Harvest twice in one crop year | `field.lastPerennialHarvestYearIndex === clock.yearIndex`; history; lot id | `ALREADY_HARVESTED` / `PRECONDITION_FAILED`, one lot max |
| Sell twice | `consumeInventoryQuantity` removes lot | second `NO_SUCH_LOT` |
| Dispose twice | lot removed | second `NO_SUCH_LOT` |
| Remove twice | `field.perennialBlock === undefined` | `NO_PERENNIAL_BLOCK` |
| Retry after rejected capacity gate | gate returns before engine call | no state mutation |

## NAV settlement

- The block's value lives in the `structures` bucket via `PERENNIAL-<fieldId>`; holding NAV uses `resaleValueCents` (after condition wear) and forced NAV applies the 0.5 `structures` haircut.
- Removal returns only `structure.resaleValueCents` (same-year harvest clawback branch is unreachable for peach, F15) and deletes the structure; no cash is minted above the carried asset.
- Inventory NAV sums `lot.valueCents` and subtracts `refusedLotNavHaircutCents`; **F3** means a refused `sample` lot is not written down until disposal removes it.
- No double-post path was found in source: ledger lines are append-only and every mutation recomputes cash from the ledger.

## Caveats

- F3 (refused lot invariance), F7 (lien bypass on disposal), F15 (establish→remove within 30 days returns full cost), F4 (advisory history eviction can change future settlement through the factor).
