# Stage 5 — Harvest and storage — crops-only farmer

**Verdict: Fully functional. Evidence: source-verified.**

Harvest must grade/moisture/dockage into integer lots, then dry, store and haul with provenance and capacity intact.

## Evidence matrix

| Gate | Symbol / action | Current source | Evidence |
|---|---|---|---|
| Exposed | `harvest_field`, `store_grain`, `manage_storage`, `store_root_crop`, `manage_harvest` | field/storage/harvest groups registered | source-verified |
| Completion | `engine/crop-completion.ts#applyCropWorkOrderCompletion`, `engine/crop-operations.ts#applyFieldOperationCompletion` | yield, grade, moisture, nutrient export into persisted lots | source-verified |
| Harvest | `engine/harvest.ts#harvestToInventory` | integer lots, unique ids (`:547`) | source-verified |
| Moisture / drying | `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `engine/drying.ts#estimateDrying` | engine-derived; caller rates ignored (`:132`) | source-verified |
| Storage | `engine/storage-logistics.ts#storageCapacityAvailable` | bin prep, caps, spoilage (`:371`) | source-verified |
| Ledger | drying/storage/grade postings | once per operation; reconciliation at commit | source-verified |

## Trace

- **Exposed / reachable:** all tools registered; storage caps and bin preparation enforced.
- **Executed / effective:** engine-owned grading, moisture, drying and storage; no caller-trusted rates; rejection rolls back.
- **Observable / recoverable:** quality/night changes and capacity visible; blocked storage names enabling tool.
- **Settled / durable:** integer lot ids unique; NAV includes inventory after tick/year boundary.
- **Repeatable:** second harvest/storage cycle works.

## What works
Full harvest-to-storage rail with engine-owned quality and integer units.

## What is broken or missing
No harvest-stage finding.

## How to fix
None required.
