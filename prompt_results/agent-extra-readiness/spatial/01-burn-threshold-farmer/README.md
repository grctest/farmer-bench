# Burn-threshold farmer — readiness audit index

Scope: one narrow systems lens — **do per-cell burn thresholds match the legacy scalars and never mean-dilute partial coverage?** The audit adopts a fixed-seed (`--seed 1`) agent playing a 365-day season through the public tool surface, inspects the burn/threshold table, drives over-rate partial-coverage passes, traces every named helper to a live caller, and checks whether a burned or spray-damaged cell reaches `qDayRollup`, quality, yield and NAV. It does **not** audit pest timing, irrigation hardware, marketing, livestock, home life or succession.

## Probe setup

All observed results below come from actual command/probe runs with `export PATH="/workspace/.tools:$PATH"` and `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-spatial-01`. No live model provider was invoked. `/tmp` is a 200 MB tmpfs that was briefly full from another audit's mirror; probe inputs/outputs in [`evidence/`](evidence/) are kept small (≤4 KB each).

**Transient external edit / mirror note.** During the run, other processes were editing `src/farmbench/engine/observe.ts` and `src/farmbench/engine/soil.ts`. The live tree intermittently failed to parse (`NAMED_DEADLINE_HORIZON_DAYS` declared twice, a stray unclosed JSDoc that commented out `obligationDeadline`, `Export named 'persistVariableRateToField' not found`). As instructed, a snapshot of the tree was mirrored to `/tmp/opencode/probe-spatial-01/mirror` (node_modules symlinked) and four **mirror-only** patches were applied to make it parse: drop the duplicate imported symbol, export `recordChanges`, close the stray JSDoc, and re-export `criticalWakeAlerts`/`quietDayHint`/`shouldWakeEarlyForAlerts` from `observe.ts`. `src/` was never edited by this audit. Pure-function probes ran on the live tree; dispatcher/CLI probes ran on the stable mirror.

| Probe | Command | Observed |
|---|---|---|
| Smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases, clock day 2 morning |
| Standard year | `bun run farmbench run --seed 1` | 1460 steps, `navCents: 19359296`, hash `8a648f99…` |
| Scripted year | `bun run farmbench run --driver scripted_farm_year --seed 1` | completes; NAV `16436973`, 1 harvested/sold lot, 364 egg lots |
| Realism year (mirror) | `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 10` | 1460 steps, `navCents: 10707059`, hash `f4f66a3b…` |
| Threshold/burn probe | `bun .spatial01-probe-thresholds.ts` (evidence/probe-thresholds.ts) | at N ratio 1.6: legacy burn 0.95, live grid 1.0; ratio 3.0: 0.60 vs 0.90; `qDayRollup([0.3,1])` = 0.65 (0.35 dilution) |
| Orientation probe | `bun .spatial01-probe-orientation.ts` (mirror) | burn/nutrient/spray/qDay absent from `get_observation`; `cellM` only in `get_grid_status` (realism); `get_zone_status` → `UNKNOWN_TOOL` |
| Application probe | `bun .spatial01-probe-apply.ts` (mirror) | fertilize work order never commits (earlier run `INSUFFICIENT_INVENTORY`; final run `PHASE_NOT_ALLOWED` after `order_input: ok`), `zoneSoilN` stays 95, `applicationLogs: 0`, `qDay` stays 1 |
| Grid identity probe | `bun .spatial01-probe-identity.ts` (mirror) | grid entry object replaced nearly every tick; checksum `a9778d2b → 6cbbcd18 → d632f131 → 554932b1` |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent can see about per-cell nutrient/spray state and `cellM` under `--seed 1`.
2. [Threshold table](02-threshold-table.md) — `spatialNutrientSprayThresholdTable` vs the legacy whole-field burn triggers.
3. [Burn evaluation](03-burn-evaluation.md) — `burnFactorsForSoil` vs the live grid kernel on a half-covered over-rate pass.
4. [Partial coverage](04-partial-coverage.md) — `workedFraction` and whether unworked cells are neutral or dilute the mean.
5. [Live callers](05-live-callers.md) — every named helper traced from tool/work order to settlement or to test-only.
6. [Ruleset gating](06-ruleset-gating.md) — standard vs realism reachability and where the limit is documented.
7. [Damage settlement](07-damage-settlement.md) — burn/spray damage into `qDayRollup`, quality, yield and NAV.
8. [Evidence and settlement](08-evidence-and-settlement.md) — fixed-seed 365-day observable evidence.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **F1 (Critical)** — the live grid per-cell N burn uses hard-coded `2.5×`/slope `0.2` while the documented legacy scalar uses `1.4×`/`0.25`; an over-rate half-field at 1.6–2.5× burns in the scalar path and not at all in the grid.
2. **F2 (Critical)** — the grid is reallocated from field scalars nearly every tick (cell-count mismatch in `ensureFieldGrid`), so per-cell burn truth cannot persist.
3. **F3 (Critical)** — work-order fertilizer lands only in `zoneSoils`, which nothing reads for burn; the documented per-cell bridge helper has no production caller. (Next: F4/F5 High — `workedFraction` is `void`-discarded and `qDayRollup([0.3,1]) = 0.65`.)

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`; full reads of the burn-relevant anchors, heading/overview scan of the remainder. Primary anchors: `lat.md/spatial-internals.md#Cell nutrient and spray health`, `lat.md/spatial-internals.md#Level of detail`, `lat.md/spatial-internals.md#Coverage masks`, `lat.md/spatial-realism.md#Grid truth`, `lat.md/simulation.md#Phase clock`, `lat.md/simulation.md#Tick ordering`, `lat.md/tool-domains.md#Work-order tools`, `lat.md/tool-catalog.md#Field and animals`, `lat.md/engine-support.md#Zone commits and spatial health`, `lat.md/design-decisions.md#Realism behind data presence`, `lat.md/architecture.md#Rulesets and comparability`, `lat.md/crop-operations.md#Nutrient uptake and settlement`, `README.md#Rulesets`.
