# Stage 2 — Best and worst relations and assignment of trades

This stage verifies that standing bands are visible and that high versus low standing changes trade availability, pricing and terms rather than yielding the same deal.

## Evidence matrix

| Material claim | Public tool / action and schema | Registration / availability predicate | Handler and engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Standing maps to a visible band | `get_community` (no args); `get_reputation` with `counterpartyId` | `communityToolEntries` 84 / 83, phase `*` | `communityReport` maps each neighbour through `communityStandingBand` | none | `state.neighbours[].standing` integer 0–100 | band shown in `get_community.data.neighbours[].band` | none | `engine/community.ts#communityStandingBand:88`, `#communityReport:263`, `invariants-community.ts:38` | source-verified |
| High standing yields better sell/buy terms; low standing worse | `trade_with_neighbour` action=`buy|sell`, `neighbourId`, `product`/`productId`, `quantity`/`qty` (schema keys per tool JSON) | order 85, phase `M/A/E`, no availability predicate | handler computes `neighbourPriceCents(standing, basePrice, isBuy)` then posts cash + inventory | none (synchronous) | standing persisted; trade adjusts standing +1 (buy) / +2 (sell) | returns `unitPriceCents`, `totalCents` | `applyCashLedger` posts one balanced entry; no NAV asset credit | `tools/registry/community.ts#trade_with_neighbour:325`, `#neighbourPriceCents:55`; `engine/community.ts#communityStandingMultiplier:98`, `#communityTermsMultiplier:106` | source-verified |
| Both `neighbour-hansen` and `npc-hansen` participate with distinct visible behaviour | `get_community` + competitor observation | competitor arena gated in `createRun` | `neighbour-hansen` trades via community tools; `npc-hansen` only via arena tick | NPC tick no-op without seeded arena | neighbour standing in `state.neighbours`; NPC in `state.competitors` | distinct views | NPC NAV behaviour-based only | `engine/facade.ts#createRun:163`, `engine/competitor-arena.ts#createCompetitorSystem:134` | source-verified (NPC gap) |
| Low standing produces refusal, not merely worse terms | no standing precondition in `trade_with_neighbour` | n/a | `neighbourSaleBlock` gates only food-safety (withdrawal/traceability), never standing | n/a | n/a | n/a | n/a | `engine/community.ts#neighbourSaleBlock:214` | source-verified (gap) |

## Full trace

**Public tool/action and exact schema.** `trade_with_neighbour` is registered once (order 85, phase `M/A/E`). Its generated input schema exposes `action`, `neighbourId`, `product`, `productId`, `product_id`, `quantity`, `qty`; dispatch validation uses the broad generated validation schema (`registry.ts#validationSchemaFor:221`) with `normalizeToolArgKeys` (`registry-types.ts#normalizeToolArgKeys:276`) applied in `invokeToolCore` (`dispatcher.ts:1387`).

**Registration/availability predicate.** Phase `M/A/E`, no `available` predicate, no `prerequisite`, no domain lock. A correct agent can call it in morning/afternoon/evening of any day once it has a neighbour id and a product.

**Handler and engine mutation.** `invoke` (community.ts:332) resolves the neighbour with `findNeighbour` (persisted state, not catalog), resolves the product from `context.catalog.products`, derives the price from `product.base_price.amount_cents` through `communityStandingMultiplier` (sell) or `communityTermsMultiplier` (buy), checks cash/inventory, posts a balanced cash ledger entry, mutates inventory, and calls `adjustNeighbourStanding(..., +1 or +2, clock)`. No caller price argument is read; caller-controlled price aliases are not present on this tool.

**Scheduler/Night caller.** None; the trade is synchronous and final on return.

**Persisted state and invariants.** Standing is bounded and persisted by `adjustNeighbourStanding` (community.ts:300) → `clampStanding` (0–100). `assertStateInvariants` validates neighbour standing and inventory quantity/value as safe integers (`invariants.ts#assertNonNegative:855`); see NF-02 for the fractional-quantity breach.

**Observation/alert.** `unitPriceCents`/`totalCents` are returned in the result; `get_community` shows the new band after the trade; `get_reputation` shows `neighbour:<id>` only after other tools write it (NF-11).

**Ledger/NAV settlement.** `applyCashLedger` posts `{accountId, direction}` plus the opposite cash leg through `postLedgerEntry` (`ledger.ts#postLedgerEntry:132`), which only enforces debit=credit balance. Buy debits `seed` expense and credits cash; sell credits `other_income` and debits cash. NAV reads cash and inventory; no separate neighbour asset is credited (by design — relationships are not assets).

**Arithmetic (source-verified).** At standing 50 (Hansen opening) sell multiplier = 1.000, buy multiplier = 1.000. At standing 85 (`ally`) sell = 1.035, buy = 0.965; at standing 15 (`strained`) sell = 0.965, buy = 1.035. The swing is real but only about ±3.5–5%; there is no standing-based refusal path (`neighbourSaleBlock` is food-safety only).

## Stage verdict

**Partially functional.** Best/worst relations change price and terms through persisted standing, and the band is observable, so the core "different deal" requirement holds. Gaps: no hostile trade refusal (the named failure mode in stage 11 is only worse terms), and the NPC neighbour does not participate in standard runs (NF-03). The fractional-quantity breach (NF-02) makes a buy trade capable of breaking the next tick.

Gates: Exposed pass; Reachable pass; Executed pass (with NF-02); Effective pass (price/terms); Observable pass; Settled pass (cash/inventory); Repeatable not probed.
