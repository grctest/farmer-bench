# Stage 2 — Purchase and inventory — `compost`

Compost purchase is folded into application: `applySoilAmendment` debits cash once via ledger and stores a field record. There is no `order_input` path, no inventory lot, no integer unit quantity and no lead time.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Cash checked and debited once via ledger | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:118-120, 132-144 |
| Cost = round(field.acres × 4200), min 1 | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:114-117 |
| No inventory lot or lead time | source-verified | FINDING (Medium) | src/farmbench/engine/soil-amendments.ts:99-160 (no inventory mutation) |
| Rejection posts nothing (`RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `UNKNOWN_FIELD`) | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:107-120 |

## Full trace

- **Public tool/action + exact schema.** `apply_soil_amendment` with `fieldId`/`amendmentId`; no quantity argument — acres and profile cost determine charge.
- **Registration/availability.** Single field_work entry, phase M/A/E.
- **Handler.** `tools/registry/soil-amendments.ts:27-43` → engine `applySoilAmendment:99`.
- **Engine mutation.** Ledger debit `fertilizer`/credit `cash`; `finance.cashCents = accountBalanceCents(ledger, 'cash')`; appends `AmendmentRecord`.
- **Scheduler/Night caller.** No scheduled delivery; effect read on night agronomy.
- **Persisted state/invariants.** `field.amendments`, ledger, cash; cap 6 records.
- **Observation/alert.** `get_amendment_status`.
- **Ledger/NAV.** Single posting; no prepaid/inventory bucket.
- **Exact source symbols.** `soil-amendments.ts#applySoilAmendment:99`, `#postLedgerEntry:132`; `ledger.ts#postLedgerEntry:141`.
- **Evidence class.** Source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled/durable PASS. Repeatable PASS. Finding: no inventory/lead-time loop.

## Stage verdict

**Partially functional** — charge/rejection source-complete; purchase stage collapsed into application.
