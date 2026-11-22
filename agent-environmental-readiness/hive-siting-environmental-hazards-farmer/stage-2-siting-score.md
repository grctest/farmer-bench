# Stage 2 — Siting score

The persona's headline action is scoring a candidate site against stock routes, water points and sprayer traffic. `assessHiveSiting` is genuinely computed and reaches the apiary tick, but only the stock/water branch has a cost, that cost is smaller than the colony's per-tick natural recovery, and the sprayer-route branch is inert. The score is therefore close to cosmetic for a full-season run.

## What works

- `assessHiveSiting(siteKind)` (`src/farmbench/engine/apiary-quality.ts:364-390`) returns a structured `HiveSitingAssessment` (`:349-357`): `stock_route` **or** `water_point` → `SITING_STOCK_HAZARD`, `colonyHealthPerDay: 1.5`, `herdHealthPerDay: 1`, note "knocked boxes, stung stock, handling hazard" (`:365-372`); `spray_adjacent` → `SITING_SPRAYER_ROUTE` (`:374-381`); otherwise `SITING_OK`. This is a real function with real constants, not a stub.
- The score has exactly one production caller: `createApiarySystem` (`src/farmbench/engine/bees.ts:780`), inside the per-colony map. For a `SITING_STOCK_HAZARD` it debits `colonyHealthPerDay / 4` = **0.375 health/tick** (`:781-788`) and appends a `HIVE_STOCK_HAZARD` notice (`:789-799`).
- A unit test covers the seam: `tests/unit/engine/apiary-hive-management.test.ts:155-190` establishes a colony with `siteKind: 'stock_route'`, ticks once and asserts lower colony health, lower herd health and the hazard notice versus a `siteKind`-less control; `:192-213` asserts `yard` siting avoids it. [[lat.md/livestock#Apiary]]

## What is broken or missing for an AI agent

- **The stock/water penalty is masked by recovery (F-01).** `updateColony` (`bees.ts:183-207`) sets `healthPct = Math.min(100, colony.healthPct + 1)` whenever `miteLevel <= 0.5` (`:201-206`); a fresh colony starts at mite 0.1 and mite growth is zeroed at 100% health (`:197-200`), so recovery is effectively permanent. After the siting debit in the same tick, a colony at full health oscillates between 100 and 99.625 and never declines. The documented "lethal" site is at most 0.375 health points worse than a safe site — invisible in honey or NAV over 365 days.
- **The sprayer-route score has no effect (F-03).** `assessHiveSiting` sets `colonyHealthPerDay: 0` for `SITING_SPRAYER_ROUTE` (`apiary-quality.ts:377`) and `createApiarySystem` branches only on `SITING_STOCK_HAZARD` (`bees.ts:781`). The real sprayer harm comes from a *separate* flat roll keyed on `entry.placement === 'spray_adjacent'` (`:687-707`), not on the siting score. An agent that scores `spray_adjacent` as hazardous sees no score-driven consequence.
- **`herdHealthPerDay` is dead (F-06).** The assessment returns `1` (`apiary-quality.ts:370`) but no caller reads it; the herd debit is a hardcoded `0.25`/tick applied only when a hazard notice exists (`bees.ts:1056-1066`). The "stung stock" cost is a different number from the one the score advertises.
- **The hazard is conditional on livestock.** `assessHiveSiting` is called only when `seam?.siteKind !== undefined && stockedHerds.length > 0` (`bees.ts:779`). A honey-only apiary with no herd gets no stock/water penalty even with `siteKind: 'stock_route'`; the persona's pure-honey run sits outside the mechanic.
- **No score is surfaced to the agent** by `get_apiary_quality` (`foundation.ts:382-427`) or by `apiaryAlerts` (`bees.ts:513-590`); scoring is an internal fact, not a decision input (F-02). `HIVE_SITE_CONSTRAINTS` (`apiary-quality.ts:337-346`) is an unused duplicate of the live `HIVE_SITE_KINDS` seam whitelist (`foundation-seams.ts:114-122`).

## How to fix

- Make the stock/water penalty exceed natural recovery: either reduce the unconditional `+1/tick` in `updateColony` (`bees.ts:201-206`) to a bounded daily recovery net of hazards, or raise `colonyHealthPerDay` in `assessHiveSiting` (`apiary-quality.ts:369`) to a value calibrated to reduce honey and NAV over a season. Add a 90-day regression asserting lower health/honey/NAV on `stock_route` than `yard`.
- Give `SITING_SPRAYER_ROUTE` a real `colonyHealthPerDay` and a `bees.ts:781`-style branch, and delete or unify the duplicate flat drift roll so one siting score drives one cost.
- Apply `siting.herdHealthPerDay` (`apiary-quality.ts:370`) instead of the hardcoded `0.25` (`bees.ts:1063`), and decide explicitly whether a honey-only apiary should suffer stock/water hazards (drop the `stockedHerds.length > 0` gate at `bees.ts:779` if yes).
- Return `assessHiveSiting` output from `get_apiary_quality` and add a siting alert with an enabling tool.

## Evidence

Source-verified: `apiary-quality.ts:337-390`; `bees.ts:183-207,595-801,1056-1066`; `foundation.ts:382-427`; `foundation-seams.ts:114-122`; `tests/unit/engine/apiary-hive-management.test.ts:155-213`. No seed probe (environment EIO), see folder README.
