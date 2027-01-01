# Due window

## Scope

`dueWindowOpen` must gate preventive work rather than allowing an anytime claim.

## Sources read

- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — "done items and items still inside their due window accrue nothing: `dueWindowOpen` gates the clock".
- `lat.md/machinery-labor.md#Inputs and upkeep` — `dueWindowOpen` gates timing.
- `src/farmbench/engine/upkeep.ts#dueWindowOpen` (line 148)
- `src/farmbench/tools/registry/finance.ts` — `defer_upkeep` (`order: 25`) and `complete_upkeep` (`order: 26.25`)
- `src/farmbench/engine/upkeep.ts#upkeepDebtByCategory`, `#upkeepTimeWeightedDebtPoints`

## Static reading (source-verified)

- `dueWindowOpen(item, day)` is a pure predicate: `day >= item.dueStartDay && day <= item.dueEndDay`.
- A repository-wide search of `src/` finds **no caller** of `dueWindowOpen` other than the public re-exports (`public/engine.ts`, `public/engine-finance.ts`) and API manifest. The `defer_upkeep` handler accepts a new item with any `dueStartDay`/`dueEndDay` and directly creates it with `status: 'deferred', deferredFromDay: state.clock.day`.
- `upkeepDebtByCategory` and `upkeepTimeWeightedDebtPoints` only look at `status === 'deferred'` and `deferredFromDay`; they never call `dueWindowOpen`.
- Consequently the due window is a published predicate with no gate on the deferral, completion or accrual path.

## Runtime probe (seed 1, runtime-probed)

Probe: `probes/probe-parts-on-paper.seed1.ts` (`stage4`).

| Test | Observation |
|---|---|
| `dueWindowOpen` for `{dueStartDay: 10, dueEndDay: 20}` | day 1 = `false`; day 10 = `true`; day 20 = `true`; day 21 = `false` |
| `defer_upkeep` new item with `{dueStartDay: 200, dueEndDay: 220}` on day 1 | accepted (`OK`, `status: "deferred"`, `deferredFromDay: 1`) even though `dueWindowOpen(item, 1)` is `false` |
| Observation after that out-of-window deferral | `v6.upkeep.debtPoints: 10`, `nextAccrualCents: 143` |
| `complete_upkeep` on the out-of-window item | accepted (`OK`, `status: "done"`, cost 3,600c) |

The out-of-window item is treated as immediately deferrable and immediately accruing, so `dueWindowOpen` does not gate preventive work. See F1 in [findings-and-fixes.md](findings-and-fixes.md).

## Status

- Evidence class: `doc-verified`, `source-verified`, `runtime-probed`
- Outcome: **fail** — the due-window predicate is dead with respect to the deferral/accrual/completion paths.

## Post-fix status (2026-12-31)

- F1 fixed: out-of-window `defer_upkeep` is refused with `DUE_WINDOW_CLOSED`; `deferUpkeepItem`, `upkeepDebtByCategory` and `upkeepTimeWeightedDebtPoints` all consult `dueWindowOpen`, so in-window items accrue nothing.
- Evidence: `probes/probe-parts-on-paper.fixed.seed1.out` (stage 2), `tests/unit/engine/upkeep.test.ts` (7 pass).
- Final outcome: **pass**.
