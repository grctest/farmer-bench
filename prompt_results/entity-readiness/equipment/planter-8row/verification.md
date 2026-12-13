# Verification - `planter_8row`

## Method

- Source-only audit of `/workspace/farmer-bench`, tracing catalog row -> work-order activation -> tractor/implement binding -> completion stand factors -> Night -> observation -> ledger/NAV -> invariants.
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

- `planter_8row` catalog row (1,800,000/945,000/40,500, 0-day lead, 75 hp, 6.1 m, 5 ac/h, 2,800 kg) and starting fleet unit (condition 65, 1,000,000 c).
- Tractor hp gate, attachment switch, seed consumption, tractor fuel (no implement tank).
- 365-day planter calibration and its stand consequences; factory options and weight-to-compaction; wear/service/breakdown/repair/lay-up; resale/auction/NAV; invariants and scoring.
- NEW-CAL-DEBT, CAP-OBS and USED-BASIS re-verified as open.

## What was not verified

- Any runtime behaviour or the planter's 365-day economics.
- The whole crop farm, harvest and labour beyond direct dependencies.

## Environment

No EIO or mount errors were encountered for this prompt's paths.
