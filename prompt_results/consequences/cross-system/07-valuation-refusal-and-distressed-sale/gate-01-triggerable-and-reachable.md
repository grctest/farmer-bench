# Gate 01 — Triggerable and reachable

Gate 1 requires that a public sale, delivery, processing, auction, custom-work or Night path can create each degraded or encumbered condition.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Sale, delivery, processing, auction, custom-work and Night paths reach each degraded state | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration | Provider-visible tools and schemas expose every outlet | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` |
| Handler | Market, elevator, livestock, processing, finance and machinery handlers mutate grade and standing | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Engine mutation | Grade, condition, hold, withdrawal, standing and ticket state mutate | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Scheduler/Night | Night sweeps age grade, standing drift and debt | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` |
| Persisted state | Lot, herd, machine, buyer and ticket ids persist | `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` |
| Observation | Pre-sale observation discloses cause and enabling action | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery | Regrade, test, cleanout, wait-out, repair and appeal are registered | `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade` |
| Buyer gate | Refusal, downgrade and discount gates read persisted truth | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` |
| Ledger/NAV | Distressed proceeds and fees settle once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass

Evidence class: source-verified
