# Stage 2 - Raw stem supply

Persona: flower value-added farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Harvest mints flower raw lots | source-verified | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (`FL-<orderId>`, unit `bunch`) | Raw bunch lot with grade and vase life |
| Postharvest grading | source-verified | `src/farmbench/engine/postharvest.ts#processHarvestLot` | Optional graded derivative; bunches stay whole |
| Flower raw input resolves for processing | source-verified | `src/farmbench/engine/value-added-processing.ts#rawInputProductId` (`FLOWER_INPUT_IDS` -> `'flower'`, lines 248-256) | Both flower crop ids resolve |
| Bunch-to-kg conversion | source-verified | `src/farmbench/engine/value-added-processing.ts#rawLotQuantityKg` (flower branch lines 267-282 via `flowerBunchesToPounds`/`LB_PER_KG`) | Mass from the net-weight contract, never a caller unit |
| One-time raw consumption | source-verified | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | Consumes only what fits capacity |
| Missing flower raw-input product id | source-verified (partial) | `rawInputProductId` returns the register bucket `'flower'`; there is no catalog `flower` product row | Bucket, not a catalog SKU (Low) |

## Trace

- Public tool/action + schema: `harvest_field`, `process_harvest_lot`, `process_value_added_batch` (raw lot id).
- Registration/availability: field_work; requires a stand/cut and a processing line.
- Handler: harvest completion; postharvest; batch handler.
- Engine mutation: lot mint; raw quantity decrement.
- Scheduler/Night: postharvest aging; processing Night.
- Persisted state/invariants: inventory lot, batch `sourceLotId`.
- Observation/alert: flower expiry notices.
- Ledger/NAV: inventory value; processing charges.
- Repeatability: each cut yields a new lot.

## Gate verdict

Exposed: yes. Reachable: yes (cooler required at harvest). Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: fully functional; the raw input is a register bucket rather than a catalog product (Low).
