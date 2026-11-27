# Output-feeds enterprise farmer — audit index

Persona: an AI agent running a fixed-seed (`--seed 1`) season, routing a harvest lot through value-added processing, specialty post-harvest and diversified enterprises, then reconciling inventory/cash to prove mint-once/consume-once/settled output. Scope is cross-enterprise output flow only.

## Overall verdict: PARTIAL — most settlement paths are live and single-shot, but value-added processing allows a second batch from the same lineage

`processValueAddedBatch` (`src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`) blocks a repeat only while the first output lot still has positive quantity; the source comment explicitly admits that a partially consumed source can be reprocessed after the first output is sold. That breaks strict mint-once. `processHarvestLot`, `applyDigestate`, `consumeInventoryQuantity` and `convertFieldToEnergy` are otherwise real and settled.

Evidence classes: **source-verified** (symbol bodies/caller chains) and **runtime-probed** (seed-1 Node 26 type-stripping probe with Bun I/O shim; no Bun binary). No full 365-day processing year was run.

## Stage documents

`01-orientation.md`, `02-value-added-processing.md`, `03-specialty-post-harvest.md`, `04-diversified-sinks.md`, `05-inventory-consumption.md`, `06-no-double-mint.md`, `07-zero-quantity-residue.md`, `08-evidence-and-settlement.md`, `findings-and-fixes.md`.

## Design docs read

`README.md`; `lat.md/crop-operations.md#Value-added processing`, `#Specialty post-harvest and protected cultivation`, `#Hauling and storage`; `lat.md/enterprise-economics.md#Diversified enterprises`; `lat.md/tools.md#Observations`. No `plans/`, `deferred/` or test-doc folders were read.
