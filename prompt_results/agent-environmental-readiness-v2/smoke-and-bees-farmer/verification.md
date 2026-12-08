# Verification - smoke and bees

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## What was verified (source-verified)

- `workWindowForDay` draws a 0-100 smoke index and `assessWorkWindow` closes at 55
  (`src/farmbench/engine/work-windows.ts:105`, `:214`).
- The `wildfire_smoke` event raises the cached smoke index
  (`src/farmbench/engine/events.ts:995`).
- The apiary tick passes smoke to `forageIndex` and to the taint settlement
  (`src/farmbench/engine/bees.ts:1206`, `:1385`).
- `smokeForageFactor` and `smokeHoneyTaintRisk` are live
  (`src/farmbench/engine/apiary-quality.ts:62`, `:78`), and taint lowers the honey grade (`:160`).
- `recordBinEntry` marks `smoke_damaged` on grain dust hazards
  (`src/farmbench/engine/bin-entry.ts:374`).
- Apiary direct actions are not work-window gated (no `workWindowGate` call in
  `registry-livestock-bees.ts` or `registry-apiary-harvest.ts`) (F40-1).
- `get_apiary_quality` forage omits smoke (`foundation.ts:781`) while it publishes `smokeTaintPct`
  (`:836`).

## What was not verified

- Realised smoke days for seed 42 and the resulting honey loss or profit.
- Whether the event-raised smoke index survives a Night work-window refresh in every ordering.

## Search queries used

- `rg smoke_damaged|smokeTaintPct|smokeIndex` in `src/farmbench/engine`
- `rg workWindowGateForOrder|workWindowGate|assessWorkWindow` in `src/farmbench`
- `rg SMOKE_RESTRICT_INDEX|SMOKE_TAINT_ONSET_INDEX|SMOKE_FORAGE_ONSET_INDEX` in `src/farmbench`

## Evidence summary

Seven stage matrices, five findings, all source-verified. Counts: Critical 0, High 0, Medium 2,
Low 3.

## Enhancement pass

Re-verified against current source (read/grep only, no runtime):

- Quality tool: `src/farmbench/tools/registry/foundation.ts:728-850` (`forageIndex` call without
  smoke at `:781-788`; `smokeTaintPct` published at `:836`).
- Observation: `src/farmbench/engine/observe-views.ts:1749-1756` (cached smoke only),
  `:2801-2814` (forage with smoke).
- Tick: `src/farmbench/engine/bees.ts:971-981` (system runs every tick), `:1041-1045` (smoke
  resolution incl. event fallback), `:1200-1208` (forage), `:1392` (storage/taint settlement).
- Taint settlement: `src/farmbench/engine/bees-winter-storage.ts:90-106`;
  `src/farmbench/engine/apiary-quality.ts:62-90` (`smokeForageFactor`, `smokeHoneyTaintRisk`),
  `:127-170` (`honeyGrade`), `:398-448` (`forageIndex`).
- Phase clock: `src/farmbench/engine/clock.ts:4,86-97` (four phases per day).
- Apiary gating: grep for `workWindowGate` in `src/farmbench/tools/livestock/*bees*.ts` and
  `registry-apiary-harvest.ts` (none).
- Grain label: `src/farmbench/engine/bin-entry.ts:374`,
  `src/farmbench/engine/infrastructure-assets.ts:2251`,
  `src/farmbench/engine/grade-discounts.ts:43`.
- Design docs: `lat.md/weather.md`, `lat.md/events-markets.md`, `lat.md/livestock.md`,
  `lat.md/environmental-systems.md` via scoped grep.

Queries used (grep tool, scoped to `src/farmbench` or `lat.md`): `forageIndex(`, `smokeIndex`,
`smokeTaintPct`, `smokeHoneyTaintRisk`, `settleApiaryWinterAndStorage`, `createApiarySystem`,
`workWindowGate`, `workWindow`, `smoke_damaged`, `ventilationOn`, `smoke` in `lat.md`.

What could not be re-verified: realised smoke days and the resulting honey loss or profit for a
fixed seed (runtime not re-probed; no dispatcher probe authorized).

Evidence-class summary: all material enhancement claims source-verified with file:line; no
committed-artifact, runtime-probed or historical claims added.
