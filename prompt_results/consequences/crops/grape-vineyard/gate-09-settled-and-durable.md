# Gate 9 — Settled and durable (grape vineyard)

Run identity: seed `1`, `realism_v1`, opening `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. No runtime probe authorized.

**Verdict: Pass on once-only settlement and durability; one Medium ledger-account defect.** Every action is guarded so a retry cannot post a second ledger line, remove a second lot or take a second salvage. The block's capital posting uses the `equipment` account instead of `structures`, and removal does not write off the impaired residual.

## Trace tuple

| Element | Value | Evidence |
|---|---|---|
| Public tool/action and schema | Establish/prune/thin/harvest/record/remove/sell | source-verified |
| Registration / availability predicate | `M/A/E`; dispatcher idempotency by call id + content hash | source-verified: `tools.md#Dispatcher sessions` |
| Handler | `registry/perennial-blocks.ts` | source-verified |
| Engine mutation | `postLedgerEntry` → `ledger.postings`; `finance.cashCents = accountBalanceCents(ledger,'cash')` | source-verified: `ledger.ts#postLedgerEntry` |
| Scheduler / Night caller | None for these actions | source-verified |
| Persisted state | `ledger.postings`, `finance.cashCents`, block, structure, inventory | source-verified |
| Observation / alert | Tool result codes (`OK`, `PRECONDITION_FAILED`, `ALREADY_HARVESTED`, `NO_SUCH_LOT`, `SALE_REQUIRES_LIEN_RELEASE`, …) | source-verified |
| Recovery action | Remove/replant; next season's prune | source-verified |
| Buyer / disposal gate | Sale/disposal consume the lot exactly once | source-verified |
| Ledger / NAV settlement | Balanced entries; NAV structures + environmental quality; inventory | source-verified: `scoring.ts:431-458,949-971` |
| Exact source symbols | `postLedgerEntry`, `accountBalanceCents`, `consumeInventoryQuantity`, `establishBlock`, `removeBlock`, `applyBlockWork`, `harvestBlock`, `sellPerennialFruitLot` | source-verified |
| Evidence class | source-verified | — |

## Once-only attempts

| Attempt | Guard | Result on retry |
|---|---|---|
| Establish a second block on the same field | `field.perennialBlock !== undefined` | `PRECONDITION_FAILED` |
| Re-establish in the harvest/removal year | `lastPerennialHarvestYearIndex === year` or `lastPerennialRemovalYearIndex === year` | `PRECONDITION_FAILED` |
| Prune twice in one dormant season | `lastPruneSeasonStartYear === careSeasonStartYear` | `PRECONDITION_FAILED` |
| Thin twice in one crop year | `lastThinYearIndex === clock.yearIndex` | `PRECONDITION_FAILED` |
| Harvest twice in one year | `lastPerennialHarvestYearIndex` + real history entry + `FRUIT-...` lot id | `ALREADY_HARVESTED` / `PRECONDITION_FAILED` (duplicate lot mapped) |
| Sell twice | `consumeInventoryQuantity` removes the lot | second call `NO_SUCH_LOT` |
| Dispose twice | same | second call `NO_SUCH_LOT` |
| Remove twice | block key removed | `NO_PERENNIAL_BLOCK` |
| Establish + harvest + remove in one year | `sameYearRemovalChargeCents = carriedSalvage` | salvage 0; no cash refund |

## Ledger reconciliation findings

1. **Establishment debits `equipment`, not `structures`.** `establishBlock` posts `debit equipment / credit cash` (`perennial-blocks.ts:467-479`). Every other structure build posts `structures` (`infrastructure-assets.ts#buildFixedStructure:798-814`, `#buildGrainBinStructure:859-875`), and `sell_structure` credits `structures` with a gain/loss (`registry/structures.ts:260-297`). Before: cash 10,000,000, equipment 0. After 1 acre open_center: cash 7,800,000, equipment 2,200,000, NAV structure +2,200,000.
2. **Removal leaves a stranded asset.** `removeBlock` credits `equipment` only the salvage (condition-scaled resale) and debits cash the same. After 12 wear events (condition 94, resale 2,068,000): cash +2,068,000, equipment 2,200,000 − 2,068,000 = 132,000¢ retained although the block and structure are gone. The chart already defines `equipment_disposal_loss` (`ledger.ts:100`), unused here. Fix: post `debit cash salvage`, `debit losses (navBasis − salvage)`, `credit equipment navBasis` (and change establishment to `structures`).
3. **NAV is neutral at removal.** Structures bucket drops by `fullResaleValueCents`, the environmental-quality write-down reverses by the same difference, and cash rises by resale: net 0. So the defect is bookkeeping, not a NAV mint.
4. **Ledger always balances.** Each entry pairs equal debit/credit; `postLedgerEntry` refuses an unbalanced posting.

## Durability

- Block, structure, lot and ledger are part of `FarmState`; phase commits persist the whole state with a content hash and replay restores it (`persistence.md`, `persistence-formats.md`). No action here is stored outside state.
- Day-365 rollover changes only the clock; guards keyed on `yearIndex` reopen naturally, while `lastPruneSeasonStartYear` and `lastPerennialHarvestYearIndex` keep their cross-year meaning.
- Replay determinism: the only stochastic input is `uniform(seed,'agronomy.yield_noise',day,phase,0)` addressed by year/day/field, so the same call on the same state reproduces the same lot value.

Positive regression (specified): establish 1 acre, sell nothing, remove at condition 94 → assert `equipment` balance returns to 0 with a 132,000¢ disposal loss; NAV delta 0. Negative: current code leaves equipment at 132,000¢.
