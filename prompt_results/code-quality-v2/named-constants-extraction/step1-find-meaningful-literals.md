# Step 1 — Find meaningful literals

AST scan of 616 non-artifact `.ts` files (TypeScript 6.0.3): numeric literals that are the operand of a comparison (`>`, `<`, `>=`, `<=`, `===`, `!==`), excluding trivial 0/1, produced **1,295** candidates. Source review separated rule-bearing literals from argument-shape guards.

## High-signal candidates (source-verified)

| File / line | Literal | Context | Rule expressed |
|---|---|---|---|
| `catalog/crops.ts:265` | `365` | `day > 365` in `withinPlantingWindow`; error text hard-codes `'1-365'` | crop-year day bound — duplicates a frozen calendar constant |
| `engine/agronomy.ts:488` | `365`, `21` | `now - (entry.yearIndex * 365 + entry.day) <= 21` in spray-drift re-entry check | year stride plus a 21-day re-entry window |
| `catalog/labour.ts:50` | `24` | `owner_operator.max_hours_per_day > 24` with message "must not exceed 24" | hours-per-day cap, unit hours |
| `catalog/loader.ts:503` | `40` | `startingAcres !== 40` with message "starting lease acres must equal 40" | frozen opening-scenario anchor, unit acres |
| `cli/commands/smoke.ts:17` | `128` | `value.length > 128` for `--seed` | max seed characters — duplicated in `run.ts` |
| `catalog/loader.ts:674` | `200` | `template.yield_potential_pct > 200` | catalogue yield-potential ceiling, percent |
| `engine/agronomy.ts:645` | `66.5` | `Math.abs(latitudeDeg) > 66.5` | polar-daylight guard, degrees |

## Explicit non-candidates

`cli.ts:99,108,120,146-184` `args.length !== 2|3|5` are argument-shape guards, not domain rules; extracting them would add names without meaning. `core/rng.ts:140` `0xffff_ffff` is part of a bit-mask algorithm with its own documentation. `catalog/genetics.ts:30` `traits.length > 64` is a schema bound already owned by its catalog module.

## Interpretation

Only literals that encode a **domain rule** with an owner and a unit were promoted to candidates. The extraction targets in step 3 keep each value's authority in the module that owns the rule (CLI arg rules in `cli/args.ts`, calendar rules in `core/calendar.ts`, catalog rules in their catalog module).
