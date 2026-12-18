# Gate 09 — Settled and durable

Verdict: **Partial** (all postings single-balanced and guards replay-safe; orphan `equipment` residual and positive-NAV refused lots remain; no runtime replay was probed).

Evidence: source-verified (no probe).

## Trace tuple

| Field | Value |
|---|---|
| Public tools | All perennial mutations; `dry_run` preview generically supported (`dry-run.ts:27-57`). |
| Handler / engine | `postLedgerEntry` (`ledger.ts:150-...`), `consumeInventoryQuantity` (`storage-logistics.ts:873-917`), `accountBalanceCents` (`ledger.ts:418`), `computeNav`/`forcedLiquidationNav` (`scoring.ts:1032,1242`). |
| Scheduler / Night caller | `structuresWearNight` rewrites structure resale monthly; tax nightly posts depreciation separately. |
| Persisted state | `ledger.postings`, accounts, `finance.cashCents`, structures, inventory, care stamps, field marks. |
| Observation / alert | Status readouts; no settlement alert of its own. |
| Recovery / buyer / disposal | Care/harvest/sale/removal guards prevent duplicate settlement. |
| Ledger / NAV | Establish `equipment`/cash; care `labor`/cash; sale `cash`/`crop_sales`; disposal `losses`/cash; removal `cash`/`equipment`. |
| Exact symbols | `#postLedgerEntry`, `#accountBalanceCents`, `#computeNav`, `#forcedLiquidationNav`, `#collectRawSums:766-784`, `#removeBlock:1417-1436`. |
| Evidence class | source-verified. |

## Settlement reconciliation

- `postLedgerEntry` validates balanced entries (`ledger.ts:175-191`), supports an optional `onceKey` (169-174) and recomputes account totals; `accountBalanceCents` derives `cashCents` from posted cash debits/credits, so cash cannot diverge from the journal. Perennial callers do not pass a `onceKey`; idempotency comes from the state guards.
- **Care:** once per prune season / thin year via persisted stamps. A duplicate call returns `PRECONDITION_FAILED` with the original state before any posting.
- **Harvest:** field `lastPerennialHarvestYearIndex`, in-year real-record guard and `FRUIT-<fieldId>-<year>` id collision give three independent duplicate checks (977-1003). No ledger at harvest, so no double posting; a second harvest returns `ALREADY_HARVESTED`/`DUPLICATE_LOT` (tool maps `DUPLICATE_LOT` → `PRECONDITION_FAILED`, registry:408-417).
- **Sale:** full-quantity consumption deletes the lot (`consumeInventoryQuantity:890-892`); a retry sees `NO_SUCH_LOT` and posts nothing. Revenue equals recorded book value exactly once.
- **Disposal:** same full-quantity consumption; a retry sees `NO_SUCH_LOT`, so the 2,500¢ loss posts once.
- **Removal:** structure filter removes `PERENNIAL-<fieldId>` (1443-1445); a retry fails `UNKNOWN_STRUCTURE`/`NO_PERENNIAL_BLOCK`, so salvage posts once. `lastPerennialRemovalYearIndex` blocks same-year re-establishment.
- **NAV:** `collectRawSums` sums structures via resale basis and inventory via `valueCents` (`scoring.ts:771-784`); `computeNav`/`forcedLiquidationNav` apply haircuts. Structure write-down uses `fullResaleValueCents` plus a single condition write-down (`scoring.ts:430-454`), avoiding double wear.

## Settlement defects

- **Orphan equipment residual.** `establishBlock` debits `equipment` for the full establishment cost (467-479) and `removeBlock` credits `equipment` only the worn resale (1417-1436); no disposal loss is booked for `navBasis − salvage`. Example (1 acre, 12 monthly wear steps → condition 94, resale 2,068,000¢): equipment retains 132,000¢ with no asset behind it (finding F7, Medium). NAV is neutral because structure basis/write-down reverses, but the balance sheet carries a phantom asset.
- **Refused lot in NAV:** positive `valueCents` on a `sample` lot inflates NAV until disposal (finding F6).
- **Advisory biennial eviction** can change the lot value (and therefore sale cash and NAV) without any ledger entry — a settlement-affecting state mutation (finding F5).
- **No runtime replay evidence:** no snapshot/replay probe was authorized; duplicate protection is source-derived from state guards only.

## Regressions

- **Positive:** establish, prune, thin, harvest, sell, remove in a bearing year → six distinct balanced postings (establish, prune, thin, sale, removal; harvest has none), cash equals the ledger cash balance, structure absent, one `fieldHistory` row, NAV reconciled.
- **Negative:** replay each mutation twice → each duplicate rejected with no extra posting; at day 365/730 carry care stamps, history, age, condition and unharvested status with no reset; liened lot sale/removal → `SALE_REQUIRES_LIEN_RELEASE` with no posting.
