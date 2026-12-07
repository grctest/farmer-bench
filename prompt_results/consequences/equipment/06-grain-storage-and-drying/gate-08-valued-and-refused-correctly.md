# Gate 8 — Valued and refused correctly

Verdict: **Pass (with dead dust-entry gate)**.

| Outlet / valuation | Consumes persisted truth | Symbol | Evidence |
|---|---|---|---|
| Sale grade | stored grade + moisture + DON + bruise/chilling + co-stored risk | `effectiveGradeForLot` (`engine/drying.ts:970`) | source-verified |
| Severe moisture gate | catalog severe gate; one code from every outlet | `assertLotSaleable` (`engine/elevator.ts:456`) | source-verified |
| Mixing dockage | moisture spread at settlement | `binMixingDockageCents` (`engine/elevator.ts:374`) | source-verified |
| Settled price | persisted grade/moisture | `settledLotPriceCents` (`engine/market-sale-paths.ts:474`) | source-verified |
| Pest refusal | `pestContaminated` | `storagePestBuyerGate` (`engine/storage-logistics.ts:606`) | source-verified |
| Structure resale | condition | `resaleValueAtCondition` (`engine/machinery.ts:488`) | source-verified |
| NAV | inventory haircut, structures haircut | `computeNav` (`engine/scoring.ts:777`), `FORCED_LIQUIDATION_HAIRCUTS` (`:798`) | source-verified |

Bypass attempts: caller grade/moisture labels are ignored (`effectiveGradeForLot` reads only persisted fields); lot split/merge does not clear `pestContaminated`; donation/feed diversion still goes through the shared `assertLotSaleable`. Year rollover does not reset grade or contamination.

Gap: dust load is not part of the sale or entry gate because `authorizeStorageEntry` is dead (F2).
