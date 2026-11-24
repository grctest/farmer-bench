# Stage 4 — Production (v4)

## Intended behavior

`prompts/25-identity-preserved-contract-grain-farmer.md` §3.4 asks for `plant_field`, nitrogen timing for protein (`barleyProteinPctFromNitrogen`, MRTN guidance), `spray_field` label/REI and `manage_sprayer` cleanout/changeover.

## Current state

**Works (source-verified, runtime not re-probed).** `get_malting_n_guidance` publishes the rate band and response surface (F-09), `barleyProteinPctFromNitrogen` and nutrient recommendations are live (`src/farmbench/engine/crop-nutrients.ts:103-121` region), and springer hygiene `status`/`register`/`clean` all work through the dispatcher with the clean crash gone (F-01). Work-order label checks enforce blocking reasons (`src/farmbench/tools/work-order-label-checks.ts:167-183,363-371`).

**Broken/missing.** N-02: cleanout hours are computed from cleaned-equipment and prepped-bin counts (`src/farmbench/tools/registry/markets-specialty.ts:265-269`), so a lot with no machine-linked work orders can log 0 hours against 0 required and pass vacuously (`src/farmbench/engine/specialty-contracts.ts:105-120`). `cleanSprayer` records `lastCleanoutDay` but the gate is not tied to the lot's machines. Source-verified, runtime not re-probed.

## Fix

Require cleanout evidence tied to the lot's plant/harvest machines and prepped bins at `sample_lot`; replace 0/0 with an explicit no-evidence state. Exact fix in `findings-and-fixes.md`.

## Verdict

Production and sprayer hygiene work; the cleanout evidence standard is still too weak.
