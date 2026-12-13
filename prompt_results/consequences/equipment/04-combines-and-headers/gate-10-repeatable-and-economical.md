# Gate 10 — Repeatable and economical

**Gate verdict: PARTIAL.** The harvest loop terminates and guards fail closed; the opening tank seam and the rock-trap mitigation are missing, and service is underpriced.

## Repeatability (source-derived)

- Harvest orders complete at 100% coverage, release the machine/operator and remove the stand.
- Guard paths fail closed: unknown field/crop, header mismatch, T2/T3 qualification, delivered/laid-up/grounded/cold/dry/full-tank machines, out-of-service header.
- No unbounded loop found in harvest, storage or machinery paths.
- A second harvest on the same field needs a new stand (plant again).

## Economics

| Item | Effect | Source |
|---|---|---|
| Opening combine | condition 60, 4,100 h, no tank seam, no combine calibration stamp | `equipment.json#starting_fleet`; scenario |
| Opening headers | condition 60 each | same |
| Overdue combine calibration | 2% base rotor loss each harvest | harvest completion |
| Extreme settings | up to 25% rotor loss + cracked dockage | `combineLossFromSettings` |
| Stone load | 8,500c × stones repair with probability, plus 25,000c rock ingestion and 2-day downtime if trap not engaged | postHarvestLedger |
| Wet grain | wet-holding clock and storage-quality shrink | harvest, drying |
| Service | full condition restore every ~50 field hours | machinery-system |
| Class 9 combine | 7 ac/h, 420 bu, T2, 35-day lead, $240,000 | catalog |

Support cost is separate from economic result. The economic result is negative for neglect (loss + dockage + downtime) and mixed for recovery (repair/dry priced, service cheap, rock mitigation absent).

## Evidence

Source-verified. Second-season execution: **not re-probed**.
