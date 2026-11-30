# Gate 8 — Valued and refused correctly (combines and headers)

Grain outlets plus combine/header sale and collateral consume the same quality, contamination, safety and condition truth; no caller upgrade works.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Sale/auction consume condition quote, not caller price | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement` |
| Registration/availability | Wrong header/crop refused at order build | `src/farmbench/engine/harvest.ts#headerMismatchAtOrder` (`IMPLEMENT_INCOMPATIBLE` pattern) |
| Handler | Rotor/cracked loss and dockage enter the lot deterministically | `src/farmbench/engine/harvest.ts#combineLossFromSettings`, `src/farmbench/engine/machinery.ts#crackedGrainDockPct` |
| Engine mutation | Lot ids deterministic; loss-applied flag blocks duplicate dockage | `src/farmbench/engine/harvest.ts#harvestToInventory`, `#hasCombineLossApplied` |
| Scheduler/Night caller | Grounded/broken machines cannot be rebound | `src/farmbench/engine/machinery.ts#machineGrounded`, `#headerBreakageHazard` |
| Persisted state | Lot grade and mycotoxin risk persist into sale | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `#mycotoxinRiskIndex` |
| Observation/alert | Settled lot price discloses dockage before outlet commitment | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Recovery action | Repair gain/net keep post-repair price honest | `src/farmbench/engine/machinery.ts#repairValueGainCents`, `#repairNetNavCents` |
| Buyer/disposal gate | Co-stored clean lots may not inherit heating risk explicitly | MISSING — verified cross-lot heating-contagion coupling (see F-C4) |
| Ledger/NAV settlement | Forced liquidation uses persisted truth | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

Verdict: Partially holds — outlets consume persisted lot/condition truth and no laundering path was found, but cross-lot heating contagion inside one structure is partial (see F-C4).
Evidence class: source-verified.
