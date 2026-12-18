# Stage 10 — Interaction with sale channels and the false-sale guard

Persona/seed: food-bank donor, `farmbench-audit-foodbank-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

The donation path is cleanly separated from `spot_elevator`, `coop_contract` and direct sale channels: a lot cannot be both sold and donated, and a donation cannot inherit a settlement ticket. `buildSettlementTicket` is never invoked for a donation; grade/dockage gates apply to sales, not to the stand-alone donation record.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial | source-verified — FB-M2 |
| Effective | Partial | source-verified |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Pass (structure) | source-verified |
| Repeatable and economical | Pass (structure) | source-verified |

## End-to-end trace

- **Public tool/action and schema.** `donate` vs `sell_spot`/`settle_elevator`/`deliver_to_coop`/`trade_with_neighbour`; separate registry entries in `markets`, `logistics`, `community` domains. No alias maps a food-bank donation into a sale tool.
- **Registration and availability predicate.** `donate` order 87 (community); sale tools in their own groups; `TOOL_BY_NAME` prevents shadowing.
- **Handler.** `donate` product branch never calls `sellSpotLot` or `buildSettlementTicket`; its only mutation is lot quantity/value reduction + `commitDonation`. `trade_with_neighbour` and `deliver_to_coop` do call `buildSettlementTicket` (1091, 721) and `sellSpotLot`; `settle_elevator` calls it in `logistics.ts:873/2001`.
- **Engine mutation.** Sale channels enforce shared gates (`gradedLotSaleGate`, `finishedGoodSaleGate`, `lienSaleGuard`, `bushelOnlyLotBlock`) and reservation quantities at `markets.ts#sellSpotLot:1000-1013`; donation only enforces consumption safety (`lotConsumptionBlock`/`neighbourSaleBlock`), not reservations (FB-M2).
- **Scheduler/Night caller.** Sale settlement may be Night-scheduled; donation is synchronous only.
- **Persisted state and invariants.** Donation receipts carry no settlement ticket id; sale tickets keyed by `elevatorSettlementTicketId`/once-keys. `assertFoodBankIntake` and ledger invariants are separate.
- **Observation/alert.** `INVALID_COUNTERPARTY` for `trade_with_neighbour` against a food bank; no cross-tool redirect from `donate` to a sale.
- **Ledger/NAV settlement.** Product donation posts no `crop_sales`/receivable; sale paths post `cash`/`crop_sales`. `scoring.ts:771-779` values remaining lots once.
- **Exact source symbols.** `tools/registry/community.ts#donate`, `#trade_with_neighbour`, `#deliver_to_coop`; `tools/registry/logistics.ts#settle_elevator`; `engine/elevator.ts#buildSettlementTicket`; `engine/market-sale-paths.ts#haulReservedQuantity`, `#cropShareReservedQuantity`, `#bushelOnlyLotBlock`; `engine/markets.ts#sellSpotLot`.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Donation separated from sale handlers | source-verified | independent tool entries; no alias | Confirmed |
| `buildSettlementTicket` never invoked by donation | source-verified | callers enumerated: community 721/1091, logistics 873/2001 | Confirmed |
| Grade/dockage gates apply to sales, not donation record | source-verified | donation reads safety only; settlement ticket paths read grade/dockage | Confirmed |
| A lot cannot be both sold and donated | source-verified | no reservation check on donate; sale path reserves | **FB-M2** |

## Findings

FB-M2 (High) — see [findings-and-fixes.md](findings-and-fixes.md). FB-L1 (Low) documents the `trade_with_neighbour` premise mismatch.

## Verdict

**Partially functional.** Handler and settlement separation are complete; the shared reservation guard is missing on the donation side. Runtime not re-probed.
