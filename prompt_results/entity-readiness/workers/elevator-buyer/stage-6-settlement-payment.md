# Stage 6 — Payroll analogue: receipt, payment and settlement

**Verdict: Mostly functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `buildSettlementTicket` line items | `src/farmbench/engine/elevator.ts:871-935` | source-verified |
| 3¢/bu handling applied | `src/farmbench/engine/elevator.ts:53`, queue/settlement callers | source-verified |
| Ledger post once and cash refresh | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `advanced-systems.ts:625-641` | source-verified |
| NAV includes settled revenue | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |
| Replay guard in one tool | `src/farmbench/tools/registry/logistics.ts:1325-1351`; `invariants.ts:553-584` | source-verified |

## Complete trace

- Ticket sums shrink, drying, grade, cracked-grain/bin-mixing/mycotoxin/inspection dockage and queue cost into an exact net; handling cents applied at the sale path.
- `sellSpotLot` posts a balanced cash/crop-sales entry; `recordBuyerSale` updates standing.
- Ticket has no id (EL-04); replay protection depends on `settle_elevator`'s ticket-id guard and the duplicate-ticket invariant.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Receipt/payment authoritative — yes. Handling applied — yes. Replay blocked in `settle_elevator` — yes; elsewhere preview only (EL-04).

## Findings raised here

- EL-04 (Low).
