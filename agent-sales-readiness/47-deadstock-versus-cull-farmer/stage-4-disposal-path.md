# Stage 4 — Disposal path

The agent must be able to actually dispose of deadstock, and that action must settle a cost. It can: `husbandry_task task=dispose` is a live tool action that charges the base care-task cost plus a renderer/compost fee and, when late, a fine plus health loss. No cash is ever credited — deadstock stays a cost/compliance path as the persona requires. The gap is that the published `dead_stock` waste duty (22,000c) is never charged, and nothing in observation tells the agent that disposal is the action to take.

## What works

- `husbandry_task` is registered in the livestock domain with `available: state.livestock.length > 0` (`src/farmbench/tools/registry/animal-care.ts:204-216`, `phase: 'M/A/E'`), so an agent with a herd can call it in any interactive phase. Its own description lists `dispose` among the valid duties (`:215`). [[lat.md/tool-catalog#Field and animals]]
- `isCareTask('dispose')` is true (`CARE_TASKS` includes `'dispose'` at `src/farmbench/engine/care.ts:25`; `isCareTask` at `:104-105`) and `CARE_TASK_SPECS.dispose` is `{ label: 'Dispose of dead stock', hours: 0.5, costCents: 2_500, healthDelta: 0 }` (`:92-97`), charged through `payCost` (`animal-care.ts:248-262`).
- The disposal branch (`animal-care.ts:336-429`) validates `method`/`disposalMethod` against `renderer|compost`, charges 5,000c (renderer) or 1,500c (compost with a fresh bedding pile) to `losses`, and on `DISPOSAL_LATE` charges the 15,000c fine and reduces `healthPct` by 2. Every debit goes through `postLedgerEntry` and recomputes `finance.cashCents` (`payCost` at `:81-101`).
- The performed task is recorded with `recordCareTask(next, herdId, 'dispose', clock)` (`animal-care.ts:262`), which is exactly the signal `staleDisposalClock` reads to consider the carcass removed (`src/farmbench/engine/livestock-husbandry.ts:1046-1049`). The seam is closed: dispose → care record → clock clears.
- All mutation is double-entry and invariant-safe; no cash posting path exists in the disposal branch. `DISPOSAL_LATE` is a canonical tool code (`src/farmbench/tools/tool-codes.ts:365`).

## What is broken or missing for an AI agent

- **Published duty is never charged.** `WasteDutyKind` includes `'dead_stock'` and `DUTY_COST_CENTS.dead_stock = 22_000` (`waste-system.ts:43,57`), and `WASTE_DUTY_REGULATIONS.dead_stock` says "disposed within 24–72 h of death" (`:413-416`), but `advanceWasteNightTick` (`:251-365`) only handles collections and spills. `wasteDutyCostCents('dead_stock')` callers are tests and the public barrel only (found via Grep across `src/` and `tests/`). So the "cost" an agent sees is the 2,500+5,000/1,500 disposal fee, not the documented duty.
- **No disposition of a physical carcass.** There is no deadstock inventory object; disposal is just a care-task record plus debits. `herd.head` was already reduced at death (`src/farmbench/engine/livestock-tick.ts:1073-1085`), so `dispose` removes nothing from head count — it books the removal. This is acceptable simulation-wise but means "dispose" is bookkeeping, and an agent cannot observe a "deadstock quantity" decreasing.
- **No enabling signal.** No alert/deadline points at `husbandry_task task=dispose` (Stages 1–3). A newly active herd surfaces the generic `herd` profit opportunity (`profit-opportunities.ts:132-137`) but nothing about disposal.
- **Compost gate is invisible.** `COMPOST_COLD` requires a bedding task within 30 days (`animal-care.ts:375-393`), but no observation exposes "hot pile ready", so an agent choosing the cheaper compost path is guessing.
- Standard-ruleset nightly compounding is a no-op (`livestock-husbandry.ts:1104-1106`), so delaying disposal has no autonomous cost in the default ruleset.

## How to fix

1. Wire `wasteDutyCostCents('dead_stock')` / a `dead_stock` duty into `advanceWasteNightTick` (`waste-system.ts:251-365`) so the published 22,000c duty is actually posted, and document how it interacts with the 2,500+renderer fee to avoid double-charging.
2. Add a `deadstockUnits`/`disposalDueHours` field to `HerdObservation` and a `disposalAlerts` source with `enablingTool: 'husbandry_task'` (Stage 1), including `hotPileReady` for the compost branch.
3. Expose a read-only `get_disposal_status` that returns death ordinals, deadline, compliance and the exact `husbandry_task` args so the agent can act deterministically.
4. Add a seeded test that calls `husbandry_task task=dispose` on a known death and asserts a negative cash delta, a `care.recentTasks` dispose record, and a cleared `staleDisposalClock`.

## Evidence

Source-verified: `animal-care.ts:204-216,248-262,336-429,453`; `care.ts:25,92-97,104-105`; `livestock-husbandry.ts:1046-1049,1104-1106`; `waste-system.ts:43,57,251-365,413-416`; `livestock-tick.ts:1073-1085`; `tool-codes.ts:365`; `profit-opportunities.ts:132-137`. Wiki links: [[lat.md/environmental-systems#Waste handling]], [[lat.md/tool-catalog#Field and animals]]. Caller trace: `disposalClock` → `animal-care.ts:360`; `wasteDutyCostCents('dead_stock')` → tests/public barrels only.
