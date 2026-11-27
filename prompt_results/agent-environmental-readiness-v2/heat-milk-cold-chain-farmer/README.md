# Audit index — heat-milk-cold-chain farmer

Source-first audit of the dairy cold-chain tech tree through the public tool surface (persona: fixed-seed, 365-day agent). **No runtime probe was run**; every claim below is source-verified from `src/` and cross-checked against the non-test `lat.md/` docs. Profit statements are source-derived predictions, not observed run outcomes.

**Overall verdict: PARTIALLY READY / LOOP LIVE BUT UNDER-OBSERVED.** Ambient heat reaches the bulk tank, graded dumps remove saleable milk, and `manage_dairy` cooling actions are real mutations with priced settlement. The critical gaps are observation timing (the high-severity warm-tank alert hard-codes `dumpShare: 0`, so WARM_TANK never fires from alerts) and a stale enabling-tool pointer.

## Stage documents

1. [Orientation](stage-1-orientation.md) — tank temp, cooling capacity, dump share, heat signal.
2. [Tank warming](stage-2-tank-warming.md) — `dairyTankTick` / `nextTankTempC` and ambient wiring.
3. [Dump decisions](stage-3-dump-decisions.md) — `tankDumpNotice`, forced dumps, real milk removal.
4. [Quality](stage-4-quality.md) — grade vs dump/spoilage haircuts.
5. [Mitigation](stage-5-mitigation.md) — `service_cooler`, `cool_tank`, `bind_tank`.
6. [Settlement](stage-6-settlement.md) — milk sale revenue and realized dump cost.
7. [Profit](stage-7-profit.md) — fixed-seed season consequence (source-derived).

## Top findings

See [findings-and-fixes.md](findings-and-fixes.md). Highest severity: F1 warm-tank alert dead code; F2 missing coolable-capacity investment path; F3 stale `check_cooler` enabling tool.

## Design intent sources

`lat.md/livestock.md#Dairy and processing`, `lat.md/enterprise-economics.md`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/simulation.md`, `lat.md/architecture.md`, root `README.md`.
