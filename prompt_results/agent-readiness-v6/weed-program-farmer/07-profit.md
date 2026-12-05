# Stage 7 — Profit

| Element | Evidence (source-verified / committed-artifact) |
|---|---|
| Costs in | Herbicide: inventory consumption at completion + profile/ladder charge where applicable; mechanical: Night weedCompletionCharges (weeder 800 / hoe 1400 c/ac ladder, or settled-profile treatment charge); till: fuel/wear via scheduler; scouting paid/free as prompt 40 |
| Yield/quality channel | Seedbank penalty 0.2×seedbank in fieldPestQuality (agronomy.ts:965); yield weed factor 1−0.15×seedbank (yield.ts:376); rotation factor nightly (agronomy.ts:1984); harvestGrade (harvest.ts:275) → lot → sellSpotLot engine quote (markets.ts:802) |
| Ledger/NAV | postLedgerEntry (ledger.ts:147); settleAgronomyCharges posts weed+b burst combined (agronomy-charges.ts:64-88); scoreFarmRun (scoring.ts:1033) |
| Counterfactual | Rotated chemistry vs mechanical vs treadmill: **not executed** (no scripts/probes). Source arithmetic suggests mechanical dominates herbicide on seedbank (H-41-1/H-41-3) at lower ladder price — that is a pricing inversion finding, not a profitability proof. README committed-artifact: scripted seeds 1–3 unprofitable |
| file:symbol | agronomy.ts#weedCompletionCharges; application-constraints.ts#WEED_TOOL_ECONOMICS; harvest.ts#harvestGrade; markets.ts#sellSpotLot; scoring.ts#scoreFarmRun |
| Evidence | mechanism source-verified; profitability not established |
| **Gate verdict** | Settled/durable Pass (source); Repeatable/economical **Not established** |
