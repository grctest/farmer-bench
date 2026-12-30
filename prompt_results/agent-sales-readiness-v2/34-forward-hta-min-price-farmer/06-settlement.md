# Settlement

## Scope

Does `settleDueForwardContracts` post real cash or a receivable for each variant?

## Live caller chain

- `settleDueForwardContracts` (`src/farmbench/engine/marketing-contracts.ts:973`) is called from `createMarketSystem` (`src/farmbench/engine/market-system.ts:569`), which is assembled into the standard tick set at `src/farmbench/engine/systems.ts:278`. It runs on every phase using the just-completed clock (`context.completedClock`), so a contract with `deliverySlot: 'morning'` settles when the morning phase completes on its delivery day.
- `settleDueCollections` (`marketing-contracts.ts:352`) is called from `settleDueForwardContracts` (line 1182) and pays deferred-price receivables.
- `duePayments` (line ~1010) switches a `pending_payment` contract to `settled` and posts `cash` debit / `receivables` credit.
- Delivery proceeds go through `sellSpotLot` with `settlementAccount: 'receivables'` for `deferred_pay`, else `'cash'` (line ~1425). Every delivery posts a balanced `crop_sales` credit.

## Probe evidence (`--seed 1`)

| Contract | Variant | Settlement | Ledger posting |
|---|---|---|---|
| `FWD-0-120-0001` | forward | 206,800 | cash 206,800 / crop_sales 206,800 |
| `FWD-0-120-0002` | hta (priced) | 190,000 | cash 190,000 / crop_sales 190,000 |
| `FWD-0-120-0003` | basis | 187,600 | cash 187,600 / crop_sales 187,600 |
| `FWD-0-120-0004` | min_price | 188,000 | cash 188,000 / crop_sales 188,000 |
| `FWD-0-120-0005` | moisture-rejected | 0 | no posting |
| `FWD-0-120-0006` | shortfall | −223,536 net | sale cash + 465,600 buyback |
| `FWD-0-120-0007` | deferred_pay | 152,226 receivable → cash | cash after payment day 200 |

- `FWD-0-120-0007` was `pending_payment` immediately after its day-162 delivery and `settled` after payment; `receivablesCents` returned to 0 at year end.
- Final day 365: `cashCents = 10,696,688`, `receivablesCents = 0`, `navTotal = 23,053,058`, buyer standing `score: 60`.
- Every settlement was also observable through `get_contract_settlement` (status, delivered quantity, shortfall, settlementCents, receivableCents).

## Findings

### F-09 (Low) — the `CONTRACT_DEFAULT` notice says "posted to payable" when it was paid from cash

`settleDueForwardContracts` posts the shortfall through `payOrAccrue` and then emits: `buyback ${penaltyCents}c posted to payable ${buybackPayableId}` (lines 1530-1538). When there is enough cash, `payOrAccrue` debits `cash` and the ledger memo says "Forward shortfall buyback settled". The notice wording misleads the agent into looking for a liability that does not exist.

**Fix:** branch the message on whether `payOrAccrue` used cash or accrued: "paid from cash" vs "accrued to accounts payable".

### F-12 (scope note) — buyer-default collection is unreachable from a public workflow

`settleDueForwardContracts`'s default-haircut and `settleDueCollections` path requires a `buyer_default:<id>` application marker. No public tool writes that marker (documented in `lat.md/marketing-channels.md`). For this lens the receivable path is real for deferred pay, but a buyer non-payment event cannot be produced end-to-end. See the separate contract-default/appeal audit (`35-contract-default-appeal-farmer`).

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **pass** — real balanced ledger postings for every variant, cash and receivables both exercised.
