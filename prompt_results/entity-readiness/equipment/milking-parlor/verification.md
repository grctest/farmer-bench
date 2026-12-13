# Verification - `milking_parlor`

## Method

- Source-only audit of `/workspace/farmer-bench`, tracing catalog row -> registry/livestock handler -> engine mutation -> Night -> observation -> ledger/NAV -> invariants.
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

- `milking_parlor` catalog row (specialist T1, 9,000,000/4,500,000/200,000, 28-day lead, 6 stalls).
- Milking prerequisite, stall/session caps, operator-hour scaling, cadence-driven mastitis rates, calibration consequences, tank and withdrawal gates, per-cow milk/SCC into the tank.
- Per-machine wear/service/breakdown/repair/lay-up/cold; resale/auction/NAV; invariants and scoring.
- MK-02 observation gap and the liner-hours consumption gap.

## What was not verified

- Any runtime behaviour or the parlor's 365-day economics.
- The whole dairy, feed formulation, calf raising, bulk tank as a separate asset and milk marketing beyond direct dependencies.

## Environment

No EIO or mount errors were encountered for this prompt's paths.
