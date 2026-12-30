# 11 — Failure modes

**Scope.** Verify the named failure modes are consequential and that each guard
fails safely with an actionable recovery.

**Stage verdict: Partially functional** (source-verified).

| Failure | Guard in source | Fails safe? | Recovery |
|---|---|---|---|
| Cash mint from a donation | Product branch has no ledger write; cash branch posts `charity`/`cash` only | Yes (no cash mint) | n/a |
| Double-sale of the same lot | Inventory decrement + quantity check; replay guard | Yes for full lot; **partial** for reserved bushels (FB-M2) | `get_work_orders` / cancel work order |
| Unsafe or untraceable lot accepted | `lotConsumptionBlock` (hold/quarantine/unsound), `traceabilityComplete`, residue draw | Yes as a gate; **but FB-H1** turns a hold refusal into `HARNESS_ERROR`; **FB-H2** misses quality refusal | `sample_lot`, `record_chain_audit`, `get_food_safety_status` |
| Replayed standing gain | `deriveDonationTransferId` + `donations` scan + `assertFoodBankIntake` uniqueness | Yes (`DUPLICATE_DONATION`) | none needed |
| Capacity breach | `quantity > remainingUnits` → `INTAKE_CAPACITY_EXCEEDED` | Yes | `end_day` / next window |
| Unbounded receipt growth | `donations.length > 10_000` throws in `assertFoodBankIntake` | No — becomes an invariant crash after ~10k receipts (FB-M3) | none (must bound retention) |
| Sale disguised as a donation | `DONATION_COUNTERPARTY_KINDS` + no price/ticket path | Yes | n/a |

## Evidence matrix

| Claim | Class |
|---|---|
| Guards are non-destructive on refusal | source-verified |
| Hold refusal is a harness fault at the dispatcher | source-verified (FB-H1) |
| Receipt cap can crash invariant | source-verified (FB-M3) |
| Reservations can be bypassed | source-verified (FB-M2) |
| Replay and capacity guards hold | source-verified |
| Any runtime failure path | not re-probed |

## Findings

FB-H1, FB-H2, FB-M2, FB-M3.
