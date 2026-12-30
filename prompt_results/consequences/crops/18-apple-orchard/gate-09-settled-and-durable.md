# Gate 09 — Settled and durable

| Trace field | Value |
|---|---|
| Public tool/action and schema | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `dispose` outlets, `remove_perennial_block`; `get_balance_sheet`/`get_nav_breakdown` for reconciliation. |
| Registration / availability predicate | `M/A/E`. |
| Handler | Perennial handlers; `postLedgerEntry`; `consumeInventoryQuantity`; `accountBalanceCents`. |
| Engine mutation | `state.ledger.postings`, `state.finance.cashCents`, `state.inventory`, `state.structures`, field/block state. |
| Scheduler / Night caller | Night-only wear and weather; no perennial ledger posting at Night. |
| Persisted state | All state above is serialized in snapshots; exact integer cents. |
| Observation / alert | `get_nav_breakdown` reconciles the structures and inventory buckets; `get_balance_sheet` shows cash/labour/equipment. |
| Recovery action | Retrying a rejected action is safe: state returned unchanged; successful actions are guarded. |
| Buyer / disposal gate | `lienSaleGuard` on sale/remove; `FRUIT_REFUSED_GRADES`; `INVALID_SALE` on non-positive price. |
| Ledger / NAV settlement | Every posting via `postLedgerEntry` with balanced debit/credit; NAV recomputed from ledger cash and structures/inventory. |
| Source symbols | `postLedgerEntry`, `accountBalanceCents`, `consumeInventoryQuantity`, `removeBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `establishBlock`, `applyBlockWork` |
| Evidence class | **source-verified** |

## Settlement reconciliation (source-derived, 40 ac, open_center)

| Action | Ledger lines | Cash Δ | NAV Δ |
|---|---|---|---|
| Establish | `equipment +72,000,000`, `cash −72,000,000` | −72,000,000 | 0 (cash down, structure up at resale) |
| Prune | `labor +960,000`, `cash −960,000` | −960,000 | −960,000 |
| Thin | `labor +1,280,000`, `cash −1,280,000` | −1,280,000 | −1,280,000 |
| Harvest (age 4) | none | 0 | inventory +lot value (e.g. +33,012,000) |
| Sell | `cash +revenue`, `crop_sales +revenue` | +value | inventory down, cash up; net 0 |
| Dispose | `losses +2,500`, `cash −2,500` | −2,500 | inventory removed; −2,500 |
| Remove | `cash +salvage`, `equipment −salvage` | +salvage | structures down, cash up; net 0 |
| Wear (per 30 days) | none | 0 | structure `resaleValueCents` −0.5% of full basis |

- All amounts are integer cents (`Math.round`); no caller-supplied price reaches
  `sellPerennialFruitLot`.
- Duplicate settlement:
  - establish again → `PRECONDITION_FAILED` (block exists) before posting;
  - prune/thin twice in the same season/year → `PRECONDITION_FAILED`;
  - harvest twice → `ALREADY_HARVESTED` (field marker) or `DUPLICATE_LOT`;
  - sell twice → `NO_SUCH_LOT` (lot consumed by `consumeInventoryQuantity`);
  - dispose twice → `NO_SUCH_LOT`;
  - remove twice → `NO_PERENNIAL_BLOCK`.
  - The dispatcher also rejects an identical failing call after three strikes
    (`LIMIT_REACHED`), and the engine has no random money term.
- Replay: the only seeded term affects lot quantity (`perennialBlockFactor` noise), not ledger
  arithmetic; a replayed seed/day/field yields the same integer quantity.
- Snapshot durability: `FarmState` carries `fields[].perennialBlock`,
  `lastPerennialHarvestYearIndex`, `lastPerennialRemovalYearIndex`, `structures`, `inventory` and
  `ledger`; `assertStateInvariants` validates block shape and `ledger` balance, so a corrupt
  state fails at the phase boundary.

## Gap

- The donation/processing disposal path can destroy a pledged refused lot before the lien
  guard (C16); the ledger posting itself is still balanced and once-only, so this is a gate-8
  covenant gap rather than a double-post.

## Gate verdict

**Fully functional** for settlement and durability of the accounted paths: each action posts
balanced integer ledger lines once, lot removal and salvage cannot double-post, and state survives
snapshots and replay.
