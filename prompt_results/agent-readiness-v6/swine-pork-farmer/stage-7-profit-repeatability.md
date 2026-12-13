# Stage 7 - Profit and repeatability

## Evidence matrix

| Gate | Result | Check | Evidence | Source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- |
| Clock | Pass | 365-day year, 4 phases, 1,460 ticks | constants agree with `TICKS_PER_CROP_YEAR` | `src/farmbench/core/calendar.ts:12-30` | source-verified |
| Settled once | Pass | sale value offset by removed book value; processing transfer records conversion gain/loss; product sale recognizes inventory margin | one ledger entry per settlement, sale-gate posts before head removal | `src/farmbench/engine/livestock-value.ts#livestockSaleBookValueEntries`; `#livestockWriteOffEntries` | source-verified |
| Durable | Pass | herd, inventory, structure, receivable and liability buckets feed terminal NAV; forced-liquidation basis used on bankruptcy | `scoreFarmRun` resolves the holding vs liquidation basis; `computeDetailedNav` and `forcedLiquidationBreakdown` share the pricers | `src/farmbench/engine/scoring.ts:1320-1399`; `#computeDetailedNav`; `#forcedLiquidationNav` | source-verified |
| Invariants | Pass | `assertStateInvariants` plus `assertLivestock` validate herd ids, sow bound, treatment records, movements, genetics ledger caps | run each tick | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `invariants-livestock.ts#assertLivestock` | source-verified |
| Second cycle | Pass (mechanically) | sow farrows repeatedly under the 160-day interval; bought head can be added to an existing herd; a second grow-out reads the same curve | `advanceHerdGestation`, `buyLivestock` merge branch | `src/farmbench/engine/livestock-breeding.ts:250-346`; `registry-livestock-sales.ts:2196-2260` | source-verified |
| Guard paths | Pass | capacity, cash, ration hazard, withdrawal, quarantine, standstill, processor slots all refuse before mutation and name an enabling tool (except SW-05) | see stages 2-6 | - | source-verified |
| Terminal run | Not verified | a fixed-seed 365-day run reaching terminal state without harness faults | no run executed (rules: no full test suite, no probes) | - | runtime not re-probed |
| Profitability | Not established | sow/flush cycle, feed cost, sale price and processor payout under one seed | no run; SW-04 shows the default outlets pay less per head than the purchase price at catalog anchors | `livestock-processing.ts` payout bases; `registry-livestock-sales.ts:2043-2051` | source-derived arithmetic only |

## Assessment

Technical support is broad and source-backed: the swine loop has live
acquisition, ration, growth, breeding, health, welfare, sale, carcass and
curing owners. The technical verdict is **Partially functional** because two
farrowing authorities diverge (SW-02) and an advertised sow seam is dead
(SW-03); neither is a harness crash, and both are repairable inside the
existing modules.

Economic viability is separate and **not established**. The arithmetic flag
(SW-04) says a bought market-weight hog cannot recover its 30,000-cent purchase
price through the live-cull or carcass outlets at the provisional catalog
prices; a farrow-to-finish or curing strategy may still be viable, but that
requires a fixed-seed 365-day run that this source-only audit did not perform.
No seed-1 profitability claim is made in either direction.
