# Audit index — heat-milk-cold-chain farmer

**Verdict: Partially ready.** Ambient heat now warms the bulk tank through a working cooler, graded dumps and spoilage discounts reach cash, and `manage_dairy` provides real cooling actions; the loop still lacks a cooler-capacity investment lever, the tank alert points at the wrong tool, and there is no cold-chain profit counterfactual.

**Lens:** ambient heat and the milk cold chain; tank warming, dumps, quality and cooling only (heat intake/fertility, winter rationing, marketing strategy out of scope).

## Stage documents

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Tank warming](stage-2-tank-warming.md)
- [Stage 3 — Dump decisions](stage-3-dump-decisions.md)
- [Stage 4 — Quality](stage-4-quality.md)
- [Stage 5 — Mitigation](stage-5-mitigation.md)
- [Stage 6 — Settlement](stage-6-settlement.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Key docs and symbols

- Design: `lat.md/livestock.md` (Dairy and processing), `lat.md/crops.md` (Yield and harvest/postharvest fallback), `lat.md/enterprise-economics.md` (saleable milk, quality discounts), `lat.md/weather.md`, `lat.md/tool-domains.md`/`lat.md/tool-catalog.md` (dairy operations tool group), `lat.md/tools.md`, `lat.md/scoring.md`.
- Source: `src/farmbench/engine/dairy-operations.ts#dairyTankTick`/`#nextTankTempC`/`#tankDumpNotice`/`#tankDumpShare`/`#milkSpoilageShare`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/weather.ts#weatherForRunDay`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/registry/animal-care.ts#manage_dairy`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.

## What works

- `nextTankTempC` now has a passive ambient-conduction term that applies even with a working cooler, and the Night tick passes `ambientC: runWx.tMaxC` plus the herd's cooler capacity (`livestock-tick.ts:920-935`).
- Probe with the default cooler: ambient 20 °C → tank 5.1 °C after 5 ticks (dump share 0.22); ambient ≥30 °C → full-dump within 4–5 ticks; a capacity of 5 °C/tick holds 3 °C even at 35 °C ambient. Heat severity is consequential.
- `manage_dairy` exposes `cool_tank`, `service_cooler` and `get_dairy_status` with real state mutations and cash postings (`tools/registry/animal-care.ts:1275-1380`).
- `sellLivestockProduct` derives tank temperature from persisted herd state (caller override ignored), applies graded `tankDumpShare` and `milkSpoilageShare` to revenue and applies SCC/component pricing (`registry-livestock-sales.ts:498-505,714-753`).
- Observation publishes `tankTempC`, `coolerWorking`, `coolerCapacityCPerTick`, `dumpShare` and a dairy tank alert.

## What is broken / missing

1. No cold-chain counterfactual/driver; seed 1 unprofitable.
2. The tank alert says “call cool_tank” but sets `enablingTool: 'manage_livestock'` — the action lives on `manage_dairy`.
3. No tool can raise cooler capacity above the default 1.5 °C/tick, so hot days force repeated emergency resets rather than a capital solution.
4. Dumps/spoilage reduce revenue but post no explicit ledger loss or persisted dump value; alerts pass `dumpShare: 0`.
5. Collect still honours a caller-supplied `tankTempC` override while sale ignores it, creating inconsistent gates.
