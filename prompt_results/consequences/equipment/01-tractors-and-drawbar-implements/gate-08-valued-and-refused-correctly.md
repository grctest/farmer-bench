# Gate 8 — Valued and refused correctly (tractors and drawbar implements)

Machine sale, auction, collateral and affected field output consume the same condition, contamination, safety and grade truth; no relabel bypass exists.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Sale/auction consume condition-derived quote, not caller price | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement` |
| Registration/availability | Incompatible pairing refused at activation, not priced around | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` (`IMPLEMENT_INCOMPATIBLE`) |
| Handler | Fouling refusal blocks dispatch regardless of caller label | `src/farmbench/tools/registry/machinery-logistics.ts#implementFoulingPct` refusal predicate |
| Engine mutation | Fuel-grade uplift persists through burn; caller cannot clear by relabel | `src/farmbench/engine/machinery.ts#fuelQualityUpliftPct` consumed in `src/farmbench/engine/machinery-system.ts` |
| Scheduler/Night caller | Grounded/broken machines cannot be rebound to active orders | `src/farmbench/engine/machinery.ts#machineGrounded`, `#rollBreakdown` |
| Persisted state | Laid-up and winter-exposure flags persist into valuation period | `MachineState.laidUp`, `layUpYearIndex`, `winterExposureEligible` |
| Observation/alert | Sale quote path surfaces condition before commitment | `src/farmbench/tools/registry/machinery.ts` sale entry (`machineSaleQuoteCents`) |
| Recovery action | Repair value gain and net NAV keep post-repair price honest | `src/farmbench/engine/machinery.ts#repairValueGainCents`, `#repairNetNavCents` |
| Buyer/disposal gate | Auction settlement applies reserve/refusal from same truth | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | Forced liquidation uses condition truth, not caller claims | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

Verdict: Holds.
Evidence class: source-verified.
