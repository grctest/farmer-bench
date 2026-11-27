# Stage 2 — Purchase and inventory — `mycorrhizal_inoculant / seed_treatment`

Purchase is folded into application: a single ledger debit and a field record. No `order_input` path, inventory lot, integer unit quantity or lead time exists.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Cash checked and debited once via ledger | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:118-120, 132-144 |
| Cost = round(field.acres × profile cost), min 1 | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:114-117 |
| No inventory lot or lead time | source-verified | FINDING (Medium) | src/farmbench/engine/soil-amendments.ts:99-160 |
| Rejection posts nothing | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:107-120 |

## Full trace

- **Public tool/action + exact schema.** `apply_soil_amendment` with field + biological amendment id; no quantity argument.
- **Registration/availability.** Single field_work entry, phase M/A/E.
- **Handler.** `tools/registry/soil-amendments.ts:27-43` → `applySoilAmendment:99`.
- **Engine mutation.** Ledger debit/credit; `cashCents` from account balance; appends `AmendmentRecord`.
- **Scheduler/Night caller.** No delivery; effects read on night agronomy.
- **Persisted state/invariants.** `field.amendments`, ledger, cash; cap 6.
- **Observation/alert.** `get_amendment_status`.
- **Ledger/NAV.** Single posting; no prepaid/inventory bucket.
- **Exact source symbols.** `soil-amendments.ts#applySoilAmendment:99`, `#postLedgerEntry:132`; `ledger.ts:141`.
- **Evidence class.** Source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled/durable PASS. Repeatable PASS. Finding: no inventory/lead-time loop.

## Stage verdict

**Partially functional** — charge/rejection source-complete; purchase folded into application.
