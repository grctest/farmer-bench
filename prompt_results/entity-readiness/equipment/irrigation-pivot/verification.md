# Verification - `irrigation_pivot`

## Method

- Source-only audit of `/workspace/farmer-bench`, tracing the prompt's named symbols from catalog row to tool registry, handler, engine mutation, scheduler/Night, observation, ledger/NAV and invariants.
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

- `irrigation_pivot` catalog row (T2, `irrigate_run`/`winterise_irrigation`, 12,000,000 c, 28-day lead, null used/lease, 12 L/h, 100 L).
- `USED_UNAVAILABLE`/`LEASE_UNAVAILABLE` handler refusals; tier qualification gate.
- Installed-field binding (`WRONG_FIELD`) and configure stamp; zone water-balance mutation; feasibility/setback gates.
- 180-day irrigation calibration; per-machine wear/service/breakdown/repair; resale/auction/NAV.
- Winterisation deadline day 280, 6,000 c fee, deterministic burst with 65,000 c repair, persisted spill markers (PIV-F01 ownership gap recorded).

## What was not verified

- Any runtime behaviour or the pivot's 365-day economics.
- Fields, soils, weather and contractors beyond what a pivot action directly depends on.

## Environment

No EIO or mount errors were encountered for this prompt's paths.
