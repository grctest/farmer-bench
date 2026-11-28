# Stage 5 — Operation, capacity, buffers and refuelling (grain truck + trailer)

At least one applicable gate is incomplete; see the findings below.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Fuel price | source-verified | `machinery.ts#dieselQuoteCentsPerL` (`:1152-1183`) is the catalog/shock/macro authority; `fuel-pricing.ts` (`:4-12,31-43`) applies 120¢/L, +15¢/L delivery and 2%/5% bulk tiers. |
| Yard tank | source-verified | `FUEL_TANK_RESERVE_L` and `YARD_TANK_CAPACITY_L` bound `refuel` (`machinery-logistics.ts:487+`); `refuelTank` (`machinery.ts:495-501`) caps fill. |
| Queue | source-verified | Elevator receiving rate 500 bu/h over 10 h/day and 4,500¢/h idle (`elevator.ts:41-45`) make queue wait a real time/cost. |
| Defects | source-verified | `dist-fuel` and `truck-tank` apply here: bought trucks never enter the fuel regime yet scheduler posting still burns distance. |

## Complete trace

- **Exposed** — Exactly one registry entry; correct domain/phase; provider-visible schema; no shadow registration was found in `src/farmbench/tools/registry/**`.
- **Reachable** — `availableToolsForState` + active-domain/opening-state gates admit a correctly configured agent; prerequisites are state/catalog-derived, not caller-supplied.
- **Executed** — `TOOL_REGISTRY` → `invokeTool` → handler → engine mutation → scheduler/Night system was located in source; no dispatcher run was probed.
- **Effective** — Dependent reads and ledger/scoring consume the persisted seam, not a caller label.
- **Observable** — Status/observation/rejection codes disclose the seam and name the next enabling tool where the source does so.
- **Settled** — `postLedgerEntry` / NAV / `assertStateInvariants` / `scoreFarmRun` consume the same persisted state; no double-post path found in source.
- **Repeatable** — A second cycle is supported by the persisted clocks; guard paths fail non-destructively in source. Economic repeatability is not probed.

## Stage-specific symbols

Exact symbols for this stage are named in the evidence matrix above; each was read directly from current `src/farmbench/**`.

## Findings carried by this stage

- **dist-fuel** (Medium) — Road-haul distance burn is charged once per progress tick, not once per delivered load. Full fix and regressions in `findings-and-fixes.md`.
- **truck-tank** (Medium) — A newly bought truck is not stamped with its published 300 L tank. Full fix and regressions in `findings-and-fixes.md`.

## Stage verdict

**Partially functional**.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed for this re-audit. Evidence classes: **source-verified** (direct read of current `src/farmbench/**` on 2026-11-28), **committed-artifact** (dated `lat.md/` design doc read directly), **historical** (prior stale audit claim, retained only where re-verified). **runtime-probed: none.**
