# Stage 10 — Interaction with sale channels and the false-sale guard

The donation and sale paths are cleanly separated: `buildSettlementTicket` is not reachable from `donate`, the trade tool restricts `action` to buy/sell, and no receivable is created by a donation. The remaining gap is that safety gates are only applied to honey/processed_ neighbour sales, not to crop sales or donations.

Baseline: seed 1 / standard / opening `standard` / 365 days, source-only, runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Donation separated from `spot_elevator`, `coop_contract`, direct sale | source-verified | `donate` tool `tools/registry/community.ts:547-667` has no sale imports; `applyCashLedger` used only in cash branch; sale tools in `tools/registry/markets.ts`, `logistics.ts`, `market-channels.ts` | Pass |
| Lot cannot be both sold and donated | source-verified | Both paths debit `state.inventory` quantity (`community.ts:587-602` donate, `:449-457` trade sell); dispatching sequentially consumes quantity. No atomic cross-tool lock, but single-threaded session state prevents double-spend within a call | Pass (session-serialized) |
| Donation cannot inherit a settlement ticket | source-verified | `buildSettlementTicket` defined `engine/elevator.ts:755`, callers `:271`, `:1036`, `tools/registry/logistics.ts:561`; not imported by `tools/registry/community.ts` | Pass |
| `buildSettlementTicket` never invoked for donation | source-verified | same symbols as above | Pass |
| Grade/dockage gates apply to sales, not donation record | source-verified | `engine/market-sale-paths.ts` grade table; `neighbourSaleBlock` (`community.ts:214-260`) sale-only; no donation grade record | Pass |
| Every sale outlet enforces same gates | source-verified | `engine/livestock-sale-gate.ts` for livestock; `neighbourSaleBlock` returns `null` for non-honey/non-`processed_` (`community.ts:239`), so crop neighbour sales bypass withdrawal/traceability | Partial (pre-existing gap, not donation-specific) |

## Full operational trace

- **Public tool / action + exact schema.** `donate`, `trade_with_neighbour` (`action buy|sell`), `sell_spot`, `deliver_to_coop` (`community.ts:155-322`). Schemas are closed generated fallbacks; neighbour id missing (FB-02).
- **Registration / availability predicate.** `communityToolEntries` (`:95`); `registry.ts:182`, `:432-441`; phase `M/A/E`.
- **Handler.** Donation `:553-665`; trade sell `:419-476`; settlement `engine/elevator.ts:755`, `tools/registry/logistics.ts:561`.
- **Engine mutation.** Inventory debits in both paths; cash only in sale/cash-donation paths; standing in both.
- **Scheduler / Night caller.** Elevator/haul work orders belong to sale logistics (`tools/registry/logistics.ts`), never to donation.
- **Persisted state + invariants.** Ledger balance (`ledger.ts:132-159`), inventory invariants (`invariants.ts:380-425`), neighbour/reputation invariants (`invariants-community.ts:8-92`).
- **Observation / alert.** `get_food_safety_status`, `get_lot_provenance`, `get_storage_risk`; no cross-channel alert.
- **Ledger / NAV settlement.** Sale → `other_income`/crop-sales cash posting; product donation → no posting. Standing NAV bucket in both cases.
- **Exact source symbols / evidence class.** All **source-verified**.

## Seven gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Partial | Schemas omit neighbour id (FB-02) |
| Reachable | Pass | Sale and donation preconditions independent |
| Executed | Pass | Separate handlers, no aliasing |
| Effective | Pass | Cash/non-cash boundary holds |
| Observable + recoverable | Partial | Crop neighbour-sale safety gap noted above |
| Settled + durable | Pass | No ticket/receivable minted by donation |
| Repeatable + economical | Partial | Standing NAV credit still applies to donations (FB-03) |

Findings: **FB-02 (High)**, **FB-03 (High)**. (The crop neighbour-sale safety gap is recorded here for completeness but is outside the donation loop proper.)
