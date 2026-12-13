# Verification - `grain_truck_25t`

## Method

- Source-only audit of the current tree at `/workspace/farmer-bench`.
- Read the prompt, `RULES.md`, the non-test `lat.md/` design docs relevant to machinery, hauling, compliance, fuel, storage, finance and scoring, plus root `README.md`/`CHANGELOG.md` where needed.
- Traced from catalog data -> `parseEquipmentCatalog` -> tool registry -> handler -> engine mutation -> Night/scheduler -> observation -> ledger/NAV -> invariants.
- No `bun test`, no full check chain, no live model provider, and no dispatcher probe (RULES.md forbids them for this batch; no operator authorisation was given).
- No source, tests, catalogs, configuration or `lat.md/` were modified. Only this target folder and `_rerun/completed.log` were written.

## Evidence classes

- **source-verified**: read directly from current source symbols named in each stage doc.
- **committed-artifact**: not used in this run.
- **runtime-probed**: none. All runtime behaviour is marked "not re-probed".
- **historical**: prior audit reports were not used to establish current status.

## Frame

Ruleset `realism_v1`, 365-day horizon, four phases per day, canonical opening (`buildStartingState`, `src/farmbench/engine/scenario.ts`). No seed was drawn because no run was executed.

## What was verified

- Catalog identity and acquisition economics (machine row, `parseEquipmentCatalog`, `buy_machine`, used mint 58/2,000 h, 7-day new lead).
- Haul compliance gates (payload, GVW, spring axle, CDL exemption) in both `haul_load` and activation/scheduler.
- Wear/weather multipliers, grounding, distance fuel, tank reserve, refuel pricing.
- Service clocks (100 h / 500 km), maintenance cost, breakdown hazard/cap, downtime.
- Repair quotes/downtime/idempotency; lay-up/cold exposure; storage/drying interaction; sale/auction/NAV; invariants and scoring.

## What was not verified

- Any runtime behaviour: dispatcher success, queue timing, seeded breakdowns, cold exposure, auction outcomes, a full 365-day P&L.
- Economic viability: no fixed-seed run, so profitability is not established.
- Other entities (bins, elevators, dryer, contractors) beyond their direct dependency on a truck action.

## Environment

No EIO or mount errors were encountered while reading this prompt's paths.
