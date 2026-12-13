# Verification

## Method

- Read the prompt contract and the relevant `lat.md` docs (livestock nutrition/disease/movements, herd detail limits, food safety, ledger/Night, scoring, tool catalog/plumbing).
- Traced `manage_livestock action=minerals|set_mineral_deficiencies`, `assess_mineral_status`, `assess_copper_risk`, `get_welfare_report`, `track_condition` through the registry/schema/validation layers into `supplementMinerals`, `setMineralDeficiencies`, `applyMineralTick`, `assessCopperPoisoning`, `applyCopperPoisoning`, the sale gate and the Night tick.
- Checked the prior MN-01 at its current symbol owners.
- No source, test, catalog, configuration or `lat.md` file was modified.
- No `bun test`, full check chain, dispatcher probe or live model provider was run.

## Evidence classes

| Class | Count |
| --- | --- |
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | prior MN id only |

## Run parameters

None: no run executed. Context: 365 days / 1,460 ticks, sole ruleset `realism_v1`, default livestock detail `individual`. Seed/opening herd/NAV not claimed.

## What was not verified

- Runtime copper dose outcomes, stamp distribution and sale-gate codes: **not re-probed**.
- Persona profitability over 365 days: not established.
- Exact copper dose curve values beyond their source constants: not exercised.

## Environment limits

None; no EIO errors on the paths read.
