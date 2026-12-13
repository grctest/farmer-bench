# Verification - `bulk_tank`

## Method

- Source-only audit of `/workspace/farmer-bench`, tracing catalog row -> herd/tank binding -> cooling tick -> dump/collection -> observation -> ledger/NAV -> invariants.
- No `bun test`, no full check chain, no live model provider, no dispatcher probe (RULES.md; no operator authorisation).
- No source, tests, catalogs, configuration or `lat.md/` were modified; writes were limited to this target folder and `_rerun/completed.log`.

## Evidence classes

- **source-verified**: read from current source symbols named in each stage doc.
- **committed-artifact**: none used.
- **runtime-probed**: none; runtime behaviour is "not re-probed".
- **historical**: none used to establish current status.

## Frame

Ruleset `realism_v1`, 365-day horizon, four phases per day, canonical opening (`buildStartingState`, `src/farmbench/engine/scenario.ts`). No seed drawn because no run was executed.

## What was verified

- `bulk_tank` catalog row (specialist T1, 2,200,000/1,100,000/50,000, 14-day lead, 2,000 L).
- Herd binding, `TANK_FULL`, `COOLER_UNAVAILABLE`, thermostat calibration capacity factor, `nextTankTempC` warming/failure/recovery, 4 C/9 C grading, dump reducing product units and recording `dumpedLbDay`.
- Per-machine wear/service/breakdown/repair/lay-up/cold; resale/auction/NAV; invariants and scoring.
- TANK-HEADROOM-OBS remains open (BT-F01).

## What was not verified

- Any runtime behaviour or the tank's 365-day economics.
- The whole dairy and milk marketing beyond direct dependencies.

## Environment

No EIO or mount errors were encountered for this prompt's paths.
