# Stage 4 — First cut

All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation | Ledger/NAV/invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Exposed | `harvest_field` (required `fieldId` group, `registry.ts:297`) | Work order → scheduler → completion `applyCropWorkOrderCompletion` dispatch to flower branch (`crop-completion-harvest.ts:400` calls `applyFlowerHarvestCompletion`) | Completion re-checks `flowerStandHarvestReady` (stage, window, cuts<expected) else throws (`crop-completion.ts:1340-1354`) | Queue notice on cooler block (below) | — | source-verified | Pass |
| Reachable | Cut windows Jun–Sep monthly (cut_flowers) / Jul–Sep (sunflower_flowers) catalog JSON | Flower header scope: `flower_cutter` crop_scope both ids (`equipment.json:766-767`); header gate `flowerHarvestHeaderAllowed` (`application-constraints.ts:1478`) | — | Windows in persisted `flowerCutting` | — | source-verified | Pass |
| Executed | — | — | **Cooler gate first**: no serviceable cooler ⇒ order returned `queued`, machine/operator cleared, `pausedReason=COOLING_REQUIRED`, stand intact, notice enablingTool `hold_flowers` (wrong tool) (`crop-completion.ts:1399-1432`) | Notice code `COOLING_REQUIRED` | No lot, no labour posting while queued | source-verified | Partial (F92-01; re-activation on build not traced end-to-end) |
| Effective | — | — | Mints lot `FL-<order.id>` unit `bunch`, grade from `harvestQualityOverlay`, quantity rounded in `harvestToInventory` (`harvest.ts:846-852`), value = base×quality×hours-factor (`crop-completion.ts:1485-1512`) | Lot in inventory views | Labour: employed posting (`labor.ts:228-319`) else fallback cash posting 48,000¢/ac plan (`1549-1580`) — see verification | source-verified | Pass (with cooler) |
| Effective (stand) | — | — | Non-final: stand reset `planted`, GDD 0, `cumulativeQuality=1`, `cutsThisYear+1` (`1526-1544`); nutrients settled per cut in lb (`1463-1470`) | Next cut needs regrowth to flowering | Harvest log bushels 0 (`1603-1612`) | source-verified | Pass |
| Settled | — | — | `storageQuality.holdingTempC/Rh` stamped from cooler (`1433-1440`) but **no `storageStructureId`** on fresh lot | — | Inventory valueCents on lot | source-verified | Partial (F92-03 note) |

## Trace

Book harvest → scheduler → completion re-gates window/stage/counter → cooler gate (queue or proceed) → quality overlay → bunch lot `FL-<order>` (unique per order) → stand reset for cut 2. A grain-style terminating harvest does not occur: counter persists and stand regrows.

Findings: F92-01.
