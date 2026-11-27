# Stage 4 — Repair

**Question:** can the agent order repairs that restore capacity at a cost (`repairTileBlowout`)?

## What works

- A direct `repair_tile` tool is registered (`src/farmbench/tools/registry/infrastructure.ts:624-688`): it requires a blowout, derives `tileBlowoutRepairCostCents` from engine state, checks cash, posts a balanced `structures`/`cash` ledger entry, recomputes `finance.cashCents`, and calls `repairTileBlowout` which clears the blowout and restores `tileCondition >= 0.9` (`tile-drainage.ts:461-469`). This closes the prior audit's "no agent-controlled repair" finding.
- The auto-repair path still exists: blowouts queue a `construct` work order with `effectData.kind: 'repair_tile'` (`agronomy-field-weather.ts:141-154`), settled through `applyTileRepairCompletion` (`lat.md/tool-domains.md#Work-order tools`). Both routes are functional.
- `get_drainage_risk` advertises `enablingTool: 'repair_tile'` (`registry/infrastructure.ts:616`).

## What is broken / missing for an agent

- The direct tool and the auto work order are **two competing repair routes** with no shared idempotency. The nightly check suppresses a new auto order while a pending one exists (`agronomy-field-weather.ts:90-97`), but a direct `repair_tile` does not cancel the pending order; the order can later settle against an already-repaired field (the engine helper simply clears the blowout again and re-posts cost), creating a possible double charge.
- The repair cost is quoted only after calling the mutating tool; `get_drainage_risk` returns capacity and probability but no `repairCostCents`, so the agent cannot plan.

## How to fix

Have `repair_tile` cancel any pending `repair_tile` work order for the field, and add `repairCostCents: tileBlowoutRepairCostCents(drainage)` plus before/after `effectiveDrainageMmPerDay` to the `get_drainage_risk` result.

**Docs:** `lat.md/tool-domains.md#Work-order tools`, `lat.md/land-water.md#Drainage`.
