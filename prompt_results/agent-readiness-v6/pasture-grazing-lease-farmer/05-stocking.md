# Stage 5 — Stocking (81)

| Dimension | Evidence (source-verified) |
|---|---|
| Tool/schema | n/a (livestock tick) |
| Engine | `pastureIntake` (`livestock-tick-helpers.ts:127-168`): species ∈ {beef_cow_calf, feedlot, sheep, dairy_cow}; **first** field with pastureAcres>0 && forage>0 only (`findIndex:140-142`); available = forageKgHa × ha × 0.25; wanted = head×daily×0.6/4; debit that field only |
| Density | tick aggregates **all** fields' pastureAcres (`livestock-tick.ts:1268-1271`) → `stockingDensityAuHa` (`housing-grazing.ts:99-108`, AU/ha via 0.404686) with `auPerHeadForSpecies` (`:40-53`) → `overstockingConditionPenalty` (≤2 pts, `:114-128`) + `overstockingMortalityUplift` (≤0.05/day, `:131-137`) vs `SUSTAINABLE_AU_PER_HA[species] ?? 2` (`livestock-tick.ts:1285-1293`) — helpers **are live** despite the stale header claiming otherwise (`housing-grazing.ts:3-8`, Low doc drift) |
| Night caller | livestock tick every tick; intake before density in same herd pass (`livestock-tick.ts:1260-1293`) |
| State | aggregate includes fields with zero forage, unleased/owned fields, and fields no paddock/herd is assigned to; species outside intake list still get density penalty if pastureAcres exist |
| Observation | density penalty surfaces only via condition/mortality outcomes; no stocking-density readout in `manage_pasture status` (acres/forage only, `field-work.ts:1427-1434`) |
| Ledger/NAV | mortality → herd loss; condition → weights/prices downstream |
| File:symbol | `engine/livestock-tick-helpers.ts#pastureIntake`; `engine/housing-grazing.ts#stockingDensityAuHa/#overstockingConditionPenalty/#overstockingMortalityUplift` |
| Verdict | Partially functional (High F-GRAZE-3, prompt F1 ✔): leasing a second field dilutes measured density without adding edible forage; a herd can be simultaneously overstocked on the eaten field and "sustainable" on paper. AU conversion itself (per-head table, acre→ha) is consistent; 1 AUM lease = 1 acre (`lease-engine.ts:92`) = 2.47 AU/ha > default sustainable 2 — even a correctly-sized AUM lease reads overstocked for species at the default cap. |
