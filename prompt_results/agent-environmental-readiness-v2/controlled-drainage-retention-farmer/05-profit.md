# Stage 5 - Profit

Stage question: does a fixed-seed wet spell show a real work-window and yield cost versus an open outlet?

## What works

- Outlet management has real cash and yield channels: retained water delays reopening (blocked fieldwork, later planting/harvest), raises WFPS exposure (denitrification and leaching through the soil flux), and a blocked outlet cuts drainage to 25% (`src/farmbench/engine/soil.ts:525-560`; `src/farmbench/engine/tile-drainage.ts:185-203`).
- Tile maintenance is charged annually at Night (`src/farmbench/engine/automation.ts:287-360`), and tile installation is a real cash cost posted to the `structures` ledger account (`src/farmbench/tools/registry/field-work.ts:1438-1490`).
- Drainage changes reach crop outcomes through the shared soil-water state, so a delayed pass shows up in crop stress and work windows rather than in a cosmetic number (`lat.md/land-water.md:39-45`).

## What is broken or missing for an AI agent

- **Installed tile is a cash debit with no NAV asset** (DR-4). `NavBreakdown` has no drainage bucket (`src/farmbench/engine/scoring.ts:73-113`), and the structures bucket sums `state.structures`, not the ledger's `structures` account that the install debits (`src/farmbench/engine/scoring.ts:800-830`, `920-940`; `src/farmbench/tools/registry/field-work.ts:1458-1472`). A 95,000-cents/acre install therefore lowers NAV by its full cost, and nothing in the result attributes the work-window benefit, so the agent cannot tell whether retention paid.
- **No dedicated counterfactual lens for outlet management** (DR-7). The lens set has a flood-waterlogging soil lens but no controlled-vs-open outlet comparison (`src/farmbench/runner/lifecycle-drivers-environmental.ts:774-1522`), so the profit claim is unmeasured; runtime not re-probed.
- **The blocked and controlled arms are not actually different in magnitude over time** (DR-1, DR-2): a blocked outlet is a constant derate and the coefficient path does not grow, so a wet-spell comparison would understate the retention the agent is told about.
- **The reference scripted year is unprofitable** (`README.md:3`), so no profitable drainage baseline is committed.

## Verdict

The water physics and fieldwork delay are real, but the economics are unattributed and the NAV mark is missing; the counterfactual is unmeasured.
