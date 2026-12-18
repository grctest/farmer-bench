# Stage 6 — Payroll analogue: no cash, only standing

Persona/seed: food-bank donor, `farmbench-audit-foodbank-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

A product donation posts **no cash and no receivable** through `postLedgerEntry`; any inventory debit is matched by a genuine transfer rather than a sale; `scoreFarmRun` and `assertStateInvariants` treat the donated lot as removed from inventory without revenue; no path lets a product donation become cash or a second sale. A cash gift is a genuine cash expense, not a mint.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (structure) | source-verified |
| Effective | Pass | source-verified |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Pass (structure) | source-verified |
| Repeatable and economical | Pass (structure) | source-verified |

## End-to-end trace

- **Public tool/action and schema.** `donate` product branch (`product`, `quantity`, optional `lotId`) vs cash branch (`amountCents`); both share `donationPreconditions`.
- **Registration and availability predicate.** Single order-87 community entry, phase `M/A/E`.
- **Handler.** Product branch (`tools/registry/community.ts:1405-1525`) reduces `lot.quantity` and pro-rata `valueCents` (1482–1497) and calls `commitDonation` (1498); it contains **no** `postLedgerEntry`/`applyCashLedger` call. Cash branch (1526–1609) explicitly calls `applyCashLedger(..., 'charity', 'debit')` (1574–1580) — a real cash outflow. `buildSettlementTicket` is imported but only used by `deliver_to_coop` (721) and `trade_with_neighbour` (1091), never by `donate`.
- **Engine mutation.** Inventory lot value is reduced directly; NAV reads `state.inventory[].valueCents` (`scoring.ts:771-779`), so the donated value leaves NAV with no revenue leg. `Finance.cashCents` is recomputed only in the cash branch via `accountBalanceCents(ledger,'cash')` (`applyCashLedger` 188–212).
- **Scheduler/Night caller.** None at call time; Night does not re-add donated inventory or cash.
- **Persisted state and invariants.** `DonationRecord` (`community-state.ts:72-82`) has optional `amountCents` but no receivable field; `assertFoodBankIntake` and `assertStateInvariants` validate state. No invariant requires a ledger `inventory` account to equal lot values; NAV is lot-based.
- **Observation/alert.** `OK` product response reports `quantity`, `lotId`, `transferId`, `standingGain`; `get_community` shows the receipt; observation `postings` show no product-donation cash line.
- **Ledger/NAV settlement.** `postLedgerEntry` (`ledger.ts:150`) is not called for product gifts; `scoring.ts:629-653` neutralizes donated standing; `get_reputation`/`get_community` show standing gain without price credit.
- **Exact source symbols.** `tools/registry/community.ts#donate`, `#applyCashLedger`, `#commitDonation`; `engine/ledger.ts#postLedgerEntry`; `engine/elevator.ts#buildSettlementTicket`; `engine/scoring.ts#scoreFarmRun`, `#computeNav`; `engine/state/invariants.ts#assertStateInvariants`.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Product gift posts no cash and no receivable | source-verified | no ledger call in product branch 1405–1525; only cash branch 1574 calls `applyCashLedger` | Confirmed |
| Inventory debit is a genuine transfer, not a sale | source-verified | lot quantity/value reduced; no `sellSpotLot`/`buildSettlementTicket` in `donate` | Confirmed |
| `scoreFarmRun` sees lot removed without revenue | source-verified | `scoring.ts:771-779` sums remaining lot values; standing neutralized 629–653 | Confirmed |
| Cash gift cannot mint money | source-verified | `applyCashLedger` debit `charity` + credit `cash` with balanced `postLedgerEntry` | Confirmed |
| No second sale of the donated lot | source-verified | quantity debited; a later sale sees reduced quantity (FB-M2 notes a separate reservation gap) | Confirmed |

## Findings

None in this stage. FB-M2's reservation gap concerns a lot promised *before* donation, not a cash mint after it.

## Verdict

**Fully functional** at source level for the cash/non-cash boundary. Runtime not re-probed.
