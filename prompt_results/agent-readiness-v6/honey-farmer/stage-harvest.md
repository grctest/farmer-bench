# Stage 5 — Harvest

Tools: Evening `manage_bees harvest`; `extraction`/`extraction_plan`, `grade`/`honey_grade`,
`storage`/`dry_storage`, `forage`/`forage_report`, `standing`/`buyer_standing`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | harvest at `registry-livestock-bees.ts:272`; extraction `:257`; grade `:254`; storage `:260`; forage `:266`; standing `:269` |
| Reachable | PASS | Harvest is Evening-gated: `requiredPhase: 'evening'` (`registry-apiary-harvest.ts:72`) |
| Executed | PASS (source) | `harvestApiaryHoney` (`registry-apiary-harvest.ts:62`) mints the lot; `manageBeesExtraction` books labour only |
| Effective | PASS | Extraction is advisory: `advisoryOnly: true`, `mintsLot: false`, `enablingTool: 'manage_bees action=harvest'` (`registry-livestock-bees-actions.ts:1453-1456`) — HNY-02 resolved |
| Observable | PASS | Grade is state-derived and rejects caller grade args (`registry-livestock-bees-actions.ts:1384-1419`) |
| Settled/durable | PASS | `honeyLotHoldUntilTick` (`engine/food-safety.ts:456`) |
| Repeatable/economical | PARTIAL | Yield/storage economics unproven |

## Trace
- Tool/schema: `quantityKg`, colonyId; aliases grade/honey_grade, storage/dry_storage, forage/forage_report, standing/buyer_standing all present (`registry-livestock-bees.ts:254-270`).
- Registration/availability: one `manage_bees` entry.
- Handler: `manageBees` (`registry-livestock-bees.ts:355`).
- Engine mutation: harvest mints `honey_extracted` lot; extraction only quotes labour (`apiaryExtractionLabour`).
- Scheduler/Night caller: Evening phase gate.
- Persisted state/invariants: honey lot seam.
- Observation/alert: withdrawal hold (`food-safety.ts:456`).
- Ledger/NAV: extraction labour and harvest postings.
- Evidence class: source-verified.
