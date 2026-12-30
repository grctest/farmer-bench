# 04 — Disposal path: can the agent dispose of deadstock, and what does it settle?

## What the docs promise

`lat.md/environmental-systems.md#Waste handling` says the published `wasteDutyCostCents` table is charged by `chargeWasteDuty` in `collect_waste`/`contain_spill`, and that the Night notices for missed duties carry an `enablingTool`. `lat.md/livestock.md#Lifecycle verbs and recovery` maps the lifecycle verbs and enabled tools. The deadstock disposal path is expected to settle a cost and stop the clock.

## Two live disposal tools

### A. `husbandry_task task:dispose` — `src/farmbench/tools/registry/animal-care.ts:370` (dispose branch `:683`)

- Method `render` (default): 5,000c renderer collection; method `compost`: 1,500c and requires a `bedding` care task within 30 days, else `COMPOST_COLD`.
- Also charges the `CARE_TASK_SPECS.dispose` 2,500c task cost → seed-1 total **−7,500c**.
- Records a `dispose` care task (stops the disposal clock / `pairedDisposalClear`), fines `DISPOSAL_LATE` 15,000c and −2 health when late, and removes `status === 'dead' || healthStatus === 'dead'` rows from `herd.individuals`.
- Coordinates with `pairedDisposalClear` (`src/farmbench/engine/care.ts:724`): one dispose clears one earlier death.

### B. `manage_predation action=dispose` — `src/farmbench/tools/registry/predation.ts:98` → `chooseDisposalMethod` (`src/farmbench/engine/predation.ts:750`)

- Requires the herd to have a predation seam (`manage_predation action=register`), otherwise `NOT_FOUND`.
- Costs from `DISPOSAL_METHODS` (`predation.ts:138`): render 1,800c, compost 400c, bury 600c.
- Records a `dispose` care task, sets `disposalMethod`, and returns early at **0c** when `uncollectedCarcassCount(herd) <= 0`.
- **Does not remove dead rows from `herd.individuals`.**

## Seed-1 evidence

| Call | Result |
|---|---|
| `husbandry_task {task:'dispose', method:'render'}` with a dead row | `OK`, cash −7,500c, `disposal.code: DISPOSAL_OK`, `methodCents: 5000`, `disposeTasks: 1`, `deadIndividualsAfter: 0`, `uncollected: 0`; subsequent same-state sale `OK` (net 129c) |
| `husbandry_task {task:'dispose'}` with **no** deaths | `OK`, `DISPOSAL_ROUTINE`, cash −7,500c |
| `manage_predation action=dispose method=render` with an undisposed death | `OK`, cash −1,800c, `disposeTasks: 1`, `uncollected: 0` |
| `manage_predation action=dispose` with a dead row present | `OK`, `deadIndividualsAfter: 1`; the sale stays `DEADSTOCK_NOT_SALEABLE` (in the committed probe the earlier dispose had already cleared the carcass so the second call cost 0c; the first dispose of a pending carcass cost 1,800c) |
| `husbandry_task` after `manage_predation` on the same tick | `PRECONDITION_FAILED` — "care task already recorded for this tick" |
| `manage_livestock action=dispose` | `VALIDATION_ERROR` — no such action |

## Problems

1. **Deadstock yields no revenue — correct.** Disposal only posts expense postings (losses/veterinary), and there is no disposal-to-sale transfer. Verified.
2. **Two disposal prices for one duty** (`5,000c` vs `1,800c` render; `1,500c` vs `400c` compost; `bury` only on the predation outlet). The docs name one waste-duty authority (`wasteDutyCostCents`), neither tool actually uses it.
3. **`manage_predation action=dispose` leaves the sale gate blocked.** It records the care task and clears the carcass count, but does not clear `herd.individuals` dead rows, so an agent that follows the alert (`manage_predation action=dispose`) pays 1,800c and is still refused sale.
4. **`husbandry_task dispose` charges full cost when there is nothing to dispose of** (`DISPOSAL_ROUTINE`, −7,500c). No early return like `chooseDisposalMethod`'s `uncollectedCarcassCount <= 0`.
5. **The observation `disposal` slice names `enablingTool: 'manage_livestock'`** which has no dispose action. The real enabling tool is `husbandry_task`.
6. **Per-tick care-task lock is shared** across disposal routes: a `manage_predation` dispose consumes the tick so a `husbandry_task dispose` on the same tick returns `PRECONDITION_FAILED`.

## Fixes

- Have both tools call one shared disposal helper that: validates `uncollectedCarcassCount > 0`, charges one fee table, records the care task, and removes dead per-head rows.
- Prefer `husbandry_task` as the canonical disposal tool; make `manage_predation action=dispose` delegate to it or drop the duplicate payment path.
- Change the disposal slice's `enablingTool` to `'husbandry_task action:dispose'`.
- Reuse `wasteDutyCostCents` / `DISPOSAL_METHODS` as the single published price schedule.
- Return a zero-cost `OK` with a "no carcasses pending" note when `uncollectedCarcassCount === 0`.
