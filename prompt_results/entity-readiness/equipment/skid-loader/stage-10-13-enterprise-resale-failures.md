# Stages 10-13: resale/NAV, failure recovery, profit and repeatability

Entity `skid_loader`. Seed 42, current ruleset, "standard diversified farm", 365 days.

## Stage 10 - Resale, auction and NAV

`sell_machine` prices `machineSaleQuoteCents` = `realisticResaleValueCents`, nets
`auctionSettlement` (3% commission + 15,000c transport) and posts cash/equipment/gain/loss
exactly once (`src/farmbench/tools/registry/machinery.ts:1445-1577`;
`src/farmbench/engine/machinery.ts:565-580`, `:1773-1778`, `:1973-1992`).
Auction listing, settlement (4%/yr age depreciation to a 0.4 floor, +/-10% noise,
reserve gate) and relist (7,500c once) are in `machinery-auction.ts:25-498`, reading
`auctionRealisedGrossCents` (`machinery.ts:1822-1878`) and `auctionMeetsReserve`
(`:1881-1895`). The lien gate refuses with `SALE_REQUIRES_LIEN_RELEASE`
(`machinery-auction.ts:177-192`).

| Claim | Evidence | Class |
|---|---|---|
| Private sale nets commission/transport, posts once | registry/machinery.ts:1495-1555 | source-verified |
| Auction depreciation floor 0.4, +/-10% noise | machinery.ts:1694-1705,1853-1876 | source-verified |
| Reserve failure -> not_sold, relist fee once | machinery-auction.ts:232-257,445-483 | source-verified |
| Lien gate on sale and auction | machinery-auction.ts:177-192; registry/machinery.ts:1471-1485 | source-verified |
| Score counts the asset bucket (not double) | engine/scoring.ts:574-575,681,703 | source-verified |

No buyer-supplied price is accepted: the quote is engine-derived and the caller's price
labels are echoed as `ignoredArgs` (`machinery-auction.ts:113-114`, `:254-255`).
Stage result: **fully functional**.

## Stage 11 - Failure modes and recovery

| Failure | Code / behaviour | Evidence | Class |
|---|---|---|---|
| Breakdown | `outOfService`, readyTick, paused order, `MACHINE_GROUNDED` notice | machinery-system.ts:495-512,641-651 | source-verified |
| Empty tank | order paused, `refuel` path, no wear that tick | machinery-system.ts:420-430,514-519,2290-2301 | source-verified |
| Grounded | work rate 0; repair/maintenance enabling tool | machinery.ts:374-381; machinery-system.ts:647-651 | source-verified |
| Wrong attachment | `WRONG_ATTACHMENT` at configure/activation | machinery.ts:887-893; application-constraints.ts:2029-2041 | source-verified |
| Cold start | 0.25 risk persisted as `coldStartRiskPct` | machinery.ts:1491-1500; machinery-system.ts:500 | source-verified |
| Missing parts | `PARTS_UNAVAILABLE` for yard | machinery-repair.ts:209-217 | source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` + `release_lien` | machinery-auction.ts:177-192 | source-verified |

Stage result: **fully functional**. Each listed rejection is specific and leaves state
otherwise intact; a rejected configure returns before any machine write
(`machinery-configure.ts:256-262`).

## Stage 12 - Profit, invariants and repeatability

`assertStateInvariants` validates unique machine ids and resale/purchase-cost bounds
(`src/farmbench/engine/state/invariants.ts:1259`, `:1449-1455`) and runs on post-invoke
state in the dispatcher (per the prompt's resolved note; not re-probed here).
`scoreFarmRun` includes the machinery resale bucket (`scoring.ts:574-575`, `:681`, `:703`,
`:800` machinery weight 0.75). A second season's hours/condition persistence follows from
the additive state writes (`applyMachineWear`, `withRecomputedResale`) but was **not
re-probed**.

| Claim | Evidence | Class |
|---|---|---|
| Machine ids unique, value bounds checked | invariants.ts:1259,1449-1455 | source-verified |
| Machinery counted in NAV/score | scoring.ts:574-575,681,703,800 | source-verified |
| Second-cycle persistence | additive writes only | source-verified (not re-probed) |

**Economic result: not established.** Source arithmetic can price the purchase
(3,000,000c), kit, fuel and service, but cannot prove a construction year repays them.
Stage result: **partially verifiable**, no runtime claim.
