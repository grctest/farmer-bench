# Stage 3 — Sale block

`neighbourSaleBlock` is implemented as the shared state-derived **food-safety** gate (withdrawal, traceability, residue, hold, soundness), and neighbour standing prices local sales through `communityStandingMultiplier`/`communityTermsMultiplier`. One outlet omits the lot, so the shared gate is not applied there. Evidence: **source-verified**. Finding: NSC-01.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `trade_with_neighbour`, `deliver_to_coop`, `donate`, `get_reputation` all in `communityToolEntries` |
| Reachable | Pass | seeded neighbours + saleable inventory lots |
| Executed | Pass | gate applied in `trade_with_neighbour` (registry:822) and `donate` (registry:1269) |
| Effective | Partial | standing prices sales (`neighbourPriceCents` registry:117-126); gate skipped at co-op (NSC-01) |
| Observable | Pass | `get_reputation` publishes `termsMultiplier`, `band`, `complaints` (registry:320-324) |
| Settled/durable | Pass | spot sale posts ledger and consumes one lot once |
| Repeatable | Pass | receipt/notice ids bound to clock + lot |

## Complete trace

- **Public tool / schema:** `trade_with_neighbour` (order ~84.x, `M/A/E`) args `action=buy|sell`, `neighbourId`, `product`, `quantity`; `deliver_to_coop` (order 84.5, `M/A/E`) args `lotId`, `bushels`.
- **Registration / predicate:** `communityToolEntries` (registry.ts:194); co-op delivery requires `state.extendedSystems.coop` else `PRECONDITION_FAILED` + `enablingTool: join_coop` (registry:416-422).
- **Handler:** `registry/community.ts:726-834` (trade) passes `lot` and `context.seed` to `neighbourSaleBlock`; `registry/community.ts:379-462` (co-op) calls `neighbourSaleBlock(state, lot.productId)` **with no lot** at :451.
- **Engine mutation:** `community.ts#neighbourSaleBlock:325` returns specific codes (`HONEY_WITHDRAWAL_ACTIVE`, `WITHDRAWAL_ACTIVE`, `TRACEABILITY_INCOMPLETE`, `RESIDUE_HOLD_ACTIVE`, `UNSOUND_LOT`) plus `enablingTool`; for non-processed products with no `lot` it returns `null` (:353). `lotConsumptionBlock` is the shared authority.
- **Scheduler / Night:** none required; `spotQuoteForLot` (engine/markets.ts:721) grades/prices but does not apply food-safety holds.
- **Persisted state / invariants:** inventory lot consumption, ledger postings; `invariants-community.ts` and ledger balance checks.
- **Observation / alert:** `get_reputation` returns the actually-applied `termsMultiplier`; sale responses echo the block code and enabling tool.
- **Ledger / NAV:** `sellSpotLot` / co-op settlement consumes one lot and posts cash once; caller price is overridden by the engine quote.
- **Source symbols:** `community.ts#neighbourSaleBlock:325`, `#communityTermsMultiplier:137`, `#communityStandingMultiplier:129`, `registry/community.ts:451`, `:822`, `:1269`.
- **Evidence class:** source-verified.

## Finding

- **NSC-01 (High):** `registry/community.ts#deliver_to_coop:451` omits the `lot` argument, so `neighbourSaleBlock` short-circuits to `null` for grain lots and the co-op outlet can settle a lot that `trade_with_neighbour`/`donate` would refuse. Fix and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30: NSC-01 open — `deliver_to_coop` calls `neighbourSaleBlock(state, lot.productId)` without the lot. Current symbols: `neighbourSaleBlock`, `driftComplaintRisk`, `recordNeighbourComplaint`, `resolveDonationLot`, `deliver_to_coop`. Historical stage analysis above is retained.
