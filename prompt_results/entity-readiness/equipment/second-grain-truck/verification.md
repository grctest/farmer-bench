# Verification - `grain_truck_second`

## Method

- Source-only audit of the current tree at `/workspace/farmer-bench`, following the prompt's named symbols from catalog row to tool registry, handler, engine mutation, scheduler/Night, observation, ledger/NAV and invariants.
- No `bun test`, no full check chain, no live model provider, no dispatcher probe (RULES.md; no operator authorisation).
- No source, tests, catalogs, configuration or `lat.md/` were modified; writes were limited to this target folder and `_rerun/completed.log`.

## Evidence classes

- **source-verified**: read from current source symbols named in each stage doc.
- **committed-artifact**: none used.
- **runtime-probed**: none; runtime behaviour is marked "not re-probed".
- **historical**: none used to establish current status.

## Frame

Ruleset `realism_v1`, 365-day horizon, four phases per day, canonical opening (`buildStartingState`, `src/farmbench/engine/scenario.ts`). No seed was drawn because no run was executed.

## What was verified

- `grain_truck_second` is a distinct catalog row (not an alias), with its own prices (4,500,000 / 2,362,500 / 101,250), 7-day lead, 25 t payload, 300 L tank; used mint 58 / 2,000 h.
- No starting-fleet entry exists for this ID.
- Two serviceable trucks yield two truck slots; `truckDoubleBookingRefusal` blocks one unit being bound twice.
- Per-machine wear, service, breakdown, repair, lay-up, cold exposure, resale and NAV all key on `machineId`.

## What was not verified

- Any runtime behaviour or the parallelisation economics (no fixed-seed run with/without the second truck).
- Shared-bottleneck throughput (elevator queue, dryer) as an economic outcome.
- Other entities except where the second truck's work depends on them.

## Environment

No EIO or mount errors were encountered for this prompt's paths.
