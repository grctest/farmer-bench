# Verification - `skid_loader`

## Method

- Source-only audit of `/workspace/farmer-bench`, following the prompt's named symbols from catalog row to tool registry, handler, engine mutation, scheduler/Night, observation, ledger/NAV and invariants.
- No `bun test`, no full check chain, no live model provider, no dispatcher probe (RULES.md; no operator authorisation).
- No source, tests, catalogs, configuration or `lat.md/` were modified; writes were limited to this target folder and `_rerun/completed.log`.

## Evidence classes

- **source-verified**: read from current source symbols named in each stage doc.
- **committed-artifact**: none used.
- **runtime-probed**: none; runtime behaviour is "not re-probed".
- **historical**: none used to establish current status.

## Frame

Ruleset `realism_v1`, 365-day horizon, four phases per day, canonical opening (`buildStartingState`, `src/farmbench/engine/scenario.ts`). No seed was drawn because no run was executed.

## What was verified

- `skid_loader` catalog row (T1, `construct`, 5 L/h, 70 L, 3,000,000/1,575,000/67,500, 0-day lead) and `parseEquipmentCatalog`.
- Configure/attachment gate (suitability, rating, 0.5 h switch at 8 kph) and the ownership gap (SKL-F01).
- Construct work order -> `applyStructureConstruction` -> `constructReady` -> `repair_structure` -> structure condition/resale -> `clearLinkedStorageFailure` -> 0.25 spoilage step.
- 40% per-event storm cap; per-machine wear/service/breakdown/repair/lay-up/cold; resale/auction/NAV; invariants and scoring.

## What was not verified

- Any runtime behaviour or the loader's 365-day economics.
- Structure/building management beyond what a loader action directly touches.

## Environment

No EIO or mount errors were encountered for this prompt's paths.
