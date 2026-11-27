# Findings and fixes — heat-milk-cold-chain farmer

Severity-ranked. All claims are **source-verified**; no runtime probe was run.

## F1 — HIGH — Warm-tank alert is dead code in the observation layer

`src/farmbench/engine/observe-alerts.ts:1311-1321` builds `tankDumpNotice` with `dumpShare: 0`, so the `!coolerFailure && dumpShare <= 0` guard at `src/farmbench/engine/dairy-operations.ts:385` returns `null`. A tank that is warm (e.g. 7 °C) without the `cooler_failure` event never raises the high-severity WARM_TANK alert, although the live tick emits the WARM_TANK notice from the real dump share (`src/farmbench/engine/livestock-tick.ts:549-566`). The agent can miss the loss until sale.
**Fix:** pass `dumpShare: tankDumpShare(herd.tankTempC ?? 3)` (import already present in `observe-views.ts`) into the `observe-alerts.ts` call and reduce the extra `if` guard to `if (dump !== null)`.

## F2 — MEDIUM — `cool_tank` cannot end a cooler failure

`src/farmbench/tools/registry/animal-care.ts:1759-1788` sets `tankTempC = 3` but leaves `coolerFailure` untouched; the next tick re-adds 3 °C and zeroes removal (`src/farmbench/engine/dairy-operations.ts:143-150`). The agent has no `manage_dairy` repair action.
**Fix:** add `action=repair_cooler` that clears the same persisted seam `coolerFailure` reads, and attach `enablingTool: 'resolve_emergency'` to the `COOLER_FAILURE` dump notice/result.

## F3 — MEDIUM — Cold-chain quality loss is not a grade downgrade

`milkGrade` (`src/farmbench/engine/dairy-operations.ts:432-455`) reads fat/protein/SCC only; warm milk is instead destroyed by `tankDumpShare` and discounted by `milkSpoilageShare` at sale (`src/farmbench/tools/livestock/registry-livestock-sales.ts:995-1025`). Docs that equate "quality discount" with a grade label mislead the agent.
**Fix:** state the split explicitly in `lat.md/livestock.md#Dairy and processing`, or fold temperature into the single `milkComponentPricing` authority and drop the parallel revenue multipliers.

## F4 — MEDIUM — No published cold-chain profit counterfactual

The loop is consequential in code but no paired fixed-seed comparison exists, unlike `lat.md/environmental-systems.md#Environmental readiness integration`.
**Fix:** add a `managed_cold_chain` vs `unmanaged_cold_chain` fixed-seed lens and publish realized dump-loss cents in `get_dairy_status`.

## F5 — LOW — Full-dump sale rejection lacks an enabling tool

`src/farmbench/tools/livestock/registry-livestock-sales.ts:996-1001` returns `COOLER_FAILURE` without `enablingTool`.
**Fix:** add `enablingTool: 'manage_dairy action=cool_tank'` to that result.

## F6 — LOW — All-or-nothing cooler service

`service_cooler` charges a flat 4,500¢ with no partial tier (`animal-care.ts:1790-1803`), so a cash-poor agent cannot act.
**Fix:** add a bounded `partial` service fraction that installs `requiredCoolerCapacityCPerTick(ambientC) × fraction`.

## Working mechanics (no fix needed)

Ambient wiring `runWx.tMaxC → dairyTankTick.ambientC` (`livestock.ts:381`, `livestock-tick.ts:1185`); graded `tankDumpShare` and real milk removal (`livestock-tick-helpers.ts:516,533`); priced dump ledger (`livestock-tick.ts:568`); `service_cooler`/`cool_tank`/`bind_tank` mutations with enabling tools (`animal-care.ts:1714-1830`); observation fields `tankTempC`, `coolerWorking`, `coolerCapacityCPerTick`, `dumpShare` (`observe-views.ts:2183-2216`); generated schema keys expose `action`/`machineId` via `input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` (`:655-697`).
