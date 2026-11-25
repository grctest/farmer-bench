# Stage 3 — Dump decisions

**Verdict: Fully ready.** Dumps are graded, state-derived and actually remove saleable milk and production; the two dump thresholds are now unified.

## What works

- `src/farmbench/engine/dairy-operations.ts#tankDumpShare` (`:190-203`) returns 0 ≤4 °C, 1 ≥9 °C and a linear grade between; `dairyTankTick` returns it (`:216-234`) and `tankDumpNotice` raises `WARM_TANK`/`COOLER_FAILURE` only when a dump actually occurs (`:248-267`).
- Night settlement scales `productUnitsPerHead` by `(1 - tankDumpShareValue)` (`livestock-tick-helpers.ts:501-518`) and zeroes product units at a full dump (`livestock-tick.ts:1080-1083`), so saleable milk genuinely disappears.
- Sale path: `sellLivestockProduct` derives temperature from herd state, refuses a sale only at full dump, and multiplies revenue by `(1 - dumpShare)` (`registry-livestock-sales.ts:498-505,714-733`) — the old binary `tankCoolingOk` block is neutralised by passing `Math.min(temp, 4)`, so a 6 °C load is discounted rather than all-or-nothing.
- `WARM_TANK` notices are posted at Night and a dairy tank alert is published interactively.

## What is broken / missing for an agent

- `collect` still accepts a caller-supplied `tankTempC` override for `milkAndBlock` (`registry-livestock.ts:727-744`) while `sell` ignores it (`registry-livestock-sales.ts:490-505`). A text-only agent could pass a low reading and change the collect gate without cooling the tank.
- `enterpriseAlerts` passes `dumpShare: 0` to `tankDumpNotice` (`observe-alerts.ts:1022-1027`), so that alert path under-reports graded dumps.

## How to fix

- Remove or validate the caller `tankTempC` against state in `collect`, and pass the real `tankDumpShare` in `enterpriseAlerts`.

## Citations

`lat.md/enterprise-economics#Chains and sale paths`; `src/farmbench/engine/dairy-operations.ts:190-203,216-267`; `src/farmbench/engine/livestock-tick-helpers.ts:501-518`; `src/farmbench/engine/livestock-tick.ts:1080-1083`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:498-505,714-753`; `src/farmbench/tools/livestock/registry-livestock.ts:727-744`; `src/farmbench/engine/observe-alerts.ts:1022-1030`.
