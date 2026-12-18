# Stage 7 — No-mint invariant: cash vs receivables vs inventory vs NAV

## Stage map

The question is whether any spot-sale transition creates cash (or a receivable, or NAV) without a
matching asset leaving the farm or an income leg being recorded. The check is per transition, not
per tool description.

Relevant `lat.md` design docs:

- `lat.md/finance.md` → Ledger ("a posting that does not balance is rejected outright").
- `lat.md/invariants.md` → Invariant hub.
- `lat.md/provenance-integrity.md` → Canonical hashing.
- `lat.md/design-decisions.md` → Immutable state.
- `lat.md/scoring.md` → NAV and outcomes.

## Transition table (spot and adjacent sale paths)

| Transition | Ledger legs | Asset movement | NAV effect | Mint? |
| --- | --- | --- | --- | --- |
| `sellSpotLot` cash sale (`markets.ts`:1053–1093) | debit `cash` revenue; debit `storage` drying fee; credit `crop_sales` gross | inventory −quantity (pro-rata book value), `consumeInventoryQuantity` | cash + revenue; inventory −book; profit = revenue − book | No — income leg matches cash; inventory leaves |
| Tool friction (`sell_spot`:799–825) | debit `marketing`; credit `cash` | none | cash −friction | No — cash decreases |
| Queue idle (`sell_spot`:826–856) | debit `marketing`; credit `cash` | none | cash −queue | No |
| `sellLivestockProduct` (`registry-livestock-sales.ts`:1487–1497) | debit `cash`/`receivables` proceeds; credit `inventory`/`livestock` book; debit `losses` if short; credit `livestock_sales` margin | product lot and/or live head −value | cash + proceeds; assets −book | No — `livestockSaleBookValueEntries` asserts debits = credits (`livestock-value.ts`:431–443) |
| Deferred sale to receivables (`sellSpotLot` with `settlementAccount: 'receivables'`) | debit `receivables`; credit `crop_sales` | inventory leaves | receivables +revenue | No — claim, not cash; later collection debits cash / credits receivables |
| Night limit fill (`market-system.ts`:1785–1811) | same as spot sale | inventory leaves | same | No |
| Dry run (`tools/dry-run.ts#invokeDryRun`) | none (clone) | none | none | No |
| Buyer standing (`buyer-standing.ts#recordBuyerSale` → `reputation.ts#recordSaleReputation`) | none | none | no NAV bucket for reputation directly | No cash |

`src/farmbench/engine/scoring.ts#collectRawSums` prices inventory from the physical lots
(`state.inventory.reduce(... lot.valueCents)`, scoring.ts:771–779), not from the ledger `inventory`
account, so a sale cannot be double-counted as both cash and inventory. `postLedgerEntry` refuses an
unbalanced posting (`ledger.ts`:150–190), and the invariant hub requires ledger cash to equal
`finance.cashCents` (`lat.md/invariants.md`, `assertStateInvariants`).

## What works

- Every cash increase I traced is paired with an inventory/livestock reduction and an income or
  receivable leg; there is no transition that only adds cash.
- Sale quantities are capped by the lot, pro-rated by `consumeInventoryQuantity`
  (storage-logistics.ts:873–917, whose own comment: "uncapped caller quantities mint cash from
  nothing").
- Settlement is idempotent at the dispatcher (content-addressed key, dispatcher.ts:921–924,
  :1039–1069), so a replayed sale cannot post twice.

## Residual risks (not observed mints)

1. **F4** — `sellSpotLot` accepts `priceIsStateDerived` from its caller. Today all live callers derive
   the price, but the invariant is enforced by discipline, not by state.
2. **Certification and advice premiums** add cash above the raw quote with no asset leaving; they are
   engine-bounded incentive stages (≤ published certification rate, ≤ 100 bps advice), not caller
   assertions, so they are not a mint, but they are the only positive cash legs without a
   corresponding asset movement.
3. **F1** shows the opposite failure (cash destroyed by double-charged friction), which the invariant
   does not catch because it only checks balance, not economic reasonableness.
4. **F16** is a latent unit-mismatch hazard: the spot path never compares the lot's booked unit with the
   quote unit, so a mismatched lot could be paid a per-ton quote as if it were per-kilogram. The
   fail-closed helper `marketPriceForLot` exists but is only wired into the flower path.

## Fixes

- Add a settlement witness to `sellSpotLot`: persist
  `{ quoteCentsPerUnit, settledCentsPerUnit, stages, inventoryValueRemovedCents }` on the posting memo
  or a once-keyed record, and assert `settled ≤ quote × (1 + publishedPremiumCap)`.
- Add a property check (executable, not prose): for every sale, `cashDelta + inventoryValueDelta −
  incomeLeg == 0` and `friction + queue ≤ revenue` unless the sale is explicitly loss-making.
- Make `priceIsStateDerived` unconstructible from tool arguments (provenance enum computed inside the
  engine).

## Stage verdict

**Pass.** No cash-mint transition was found in the spot or livestock-product sale paths. The rule is
sound but relies on a caller-asserted boolean.
