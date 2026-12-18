# Gate 9 — Settled and durable

**Gate:** care, harvest, sale and removal ledger lines, lot removal, cash and NAV post once and survive
snapshots, replay and year rollover.
**Verdict: PARTIAL (F3, F10; otherwise once-only).**

| Trace element | Record |
|---|---|
| Public tool/action and schema | All perennial mutations; replay is the same call with the same args. |
| Registration/availability predicate | Perennial state guards (season/year/block/lot existence) are the idempotency keys; the dispatcher also has a call-id/content-hash idempotency key. |
| Handler | `perennialBlockToolEntries`; each handler returns the engine result state on success and the input state on failure. |
| Engine mutation | `postLedgerEntry` for establishment/care/sale/disposal/removal; lot consumption via `consumeInventoryQuantity`; `finance.cashCents = accountBalanceCents(ledger, 'cash')` after every posting. |
| Scheduler/Night caller | No Night settlement of the block beyond wear and frost stamps. |
| Persisted state | Ledger entries, structure/lot removal, block stamps, harvest marks, owner hours. |
| Observation/alert | `get_nav_breakdown` reconciles structures/inventory/cash; `get_inventory` shows lot removal. |
| Recovery action | Refusals are recoverable (pay lien, wait for window, next year). |
| Buyer/disposal gate | Sale/removal gates as in gate 8. |
| Ledger/NAV settlement | Balanced double entries; cash derived from the ledger; NAV derived from state buckets. |
| Exact source symbol | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `src/farmbench/engine/perennial-blocks.ts#establishBlock`, `#applyBlockWork`, `#sellPerennialFruitLot`, `#removeBlock`; `src/farmbench/runner/dispatcher.ts#invokeToolCore`. |
| Evidence class | source-verified. |

## Evidence notes

- **Once-only by state:** a second establish on the same field returns `PRECONDITION_FAILED` (block exists); a second prune in the same season, thin in the same year, harvest in the same field-year, sale of the same lot and removal of the same block all fail on a persisted guard before any posting. A failed call returns the input state, so no ledger line, lot removal or owner hour is duplicated.
- **Ledger balance:** every posting is a balanced debit/credit pair (`equipment`/`cash`, `labor`/`cash`, `cash`/`crop_sales`, `losses`/`cash`, `cash`/`equipment`), and cash is always recomputed from the ledger rather than caller-supplied.
- **NAV durability:** block structure and lot are ordinary `FarmState` entries, so snapshots and replay carry them; the year boundary changes only the clock.
- **Defects:** (1) the refusal codes in F3 throw at the envelope, so a refusal is not a durable `rejected` result; (2) `removeBlock` posts no loss for `navBasis − salvage` and establishment debits `equipment` instead of `structures`, leaving a stranded asset balance after removal (F10); (3) a refused `sample` lot remains in NAV until disposal (F2).
- **Not probed:** snapshot/replay durability is asserted from the state-carrying code path, not from a replay run.
