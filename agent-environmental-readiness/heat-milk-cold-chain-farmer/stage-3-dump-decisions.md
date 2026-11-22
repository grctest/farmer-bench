# Stage 3 — Dump decisions

Does a warm tank force a dump that actually removes saleable milk? **The engine removes real milk, but the agent never decides the dump and the loss is never booked.** `tankDumpNotice` is notice-only; the real mutation lives in the production factor and the nightly `productUnits` write.

## What works

- `tankDumpNotice` (`src/farmbench/engine/dairy-operations.ts:171-190`) returns a structured `TankDumpNotice` with `WARM_TANK`/`COOLER_FAILURE` codes and messages, distinct from the cooler-failure event. `advanceHerdForTick` calls it (`livestock-tick.ts:922-940`) and posts a real `NoticeState` with a unique id, day, phase and code.
- The loss is a genuine state mutation, not a no-op: `productUnitsPerHead` is multiplied by `(1 - tankDumpShareValue)` (`livestock-tick.ts:828-859`, factor at `:847`); a full dump sets `productUnitsPerHead = 0` (`:829-830`) and at night overwrites `productUnits: 0` on the persisted herd (`:1004-1014`, specifically `:1013`). [[lat.md/livestock#Livestock and apiary#Dairy and processing]]
- A second, tool-side dump exists: `manage_livestock collect` reads the persisted tank (or a caller override), and `milkAndBlock` (`dairy-operations.ts:257-311`) returns `blockReason: 'TEMPERATURE'` when `tankTempC > 4`; the handler then decrements `productUnits` and returns `COOLER_FAILURE` with `dumpedUnits` (`tools/livestock/registry-livestock.ts:722-748`). The sell path applies the same block (`registry-livestock-sales.ts:394-440`).
- An uncovered `resolve night emergency ... cooler_failure` call zeroes every dairy herd's `productUnits` (`tools/registry/labor.ts:1232-1240`) — a real loss, though only when the agent volunteers to trigger it.

## What is broken or missing for an AI agent

- **F-05 — `tankDumpNotice` itself is notice-only.** It returns a message object and changes nothing (`dairy-operations.ts:171-190`); the mutation is a separate, automatic code path. There is no `dump_milk` tool and no `manage_livestock action` that lets the agent decide *when* to dump. The persona's "dump decisions" are made for it by the tick and the collect/sell gates.
- **F-05/F-08 — two thresholds double-count the same event.** The tick applies a graded 4→9 °C haircut (`tankDumpShare`, `dairy-operations.ts:117-130`; `livestock-tick.ts:847`), then the collect/sell gate applies a binary `tankCoolingOk(tankTempC <= 4)` full dump (`dairy-operations.ts:76,286`). A 6 °C tank loses 40 % of that tick's milk *and* all of its collectable milk. The two mechanisms were authored independently and are not reconciled.
- **F-06 — notices are after-the-fact and rare.** The tick notice fires only at night (`tankDumpNotice` input `night` from `livestock-tick.ts:925`) and the fault lasts 2 ticks (`events.json:113-119`), so the agent may never see a pre-loss signal (Stage 1). With no fault, there is no dump at all regardless of heat.
- **F-05 — no loss accounting.** The dump branches decrement `productUnits`/`dumpedUnits` but post no `losses` ledger entry and persist no `dumpedKg` on the herd (compare `MilkingResult.dumpedKg` at `dairy-operations.ts:34`, which the tick never writes). The realized cost appears only as absent revenue, so there is no auditable "cost of dumps" line. [[lat.md/enterprise-economics#Chains and sale paths]]

## How to fix

1. Add a `dump_milk` (or `manage_dairy action=dump`) tool that accepts `herd_id` and `share`, mutates `productUnits`/inventory, and posts a balanced `losses`/`inventory` entry; wire the tick notices to name it via `requires`.
2. Reconcile the two thresholds: make the collect/sell gate use `1 - tankDumpShare(tankTempC)` instead of the binary `tankCoolingOk`, so partial loss is charged once.
3. Persist `dumpedKg`/`dumpValueCents` on the herd and echo them in `buildObservation` and the sale response; post one explicit ledger debit per dump.
4. Raise/stage the fault (Stage 2) and emit an event-stage early warning (Stage 1) so a dump decision can be made before milk is lost.

## Evidence

Source-verified: `dairy-operations.ts:34,76,117-130,171-190,257-311`; `livestock-tick.ts:828-859,922-940,1004-1014`; `tools/livestock/registry-livestock.ts:722-748`; `tools/livestock/registry-livestock-sales.ts:394-440`; `tools/registry/labor.ts:1232-1240`; `events.json:113-119`. Runtime dump probe blocked by environment EIO (see folder README).
