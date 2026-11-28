# Stage 1 — Identity, catalog and acquisition (skid loader)

At least one applicable gate is incomplete; see the findings below.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Catalog | source-verified | `skid_loader` loads once as `loader`/T1, 0-day lead, `construct`, 5 L/h and 70 L tank; prices 3,000,000/1,575,000/67,500 (`equipment.json`). |
| Acquisition | source-verified | `buyMachine` (`equipment-acquisition.ts:53`) and `loaderFuelStamp` (`machinery.ts:159-174`) stamp the 70 L tank immediately because `kind==='loader'`. |
| Status | source-verified | `get_machinery_status` (`machinery.ts:706`) exposes condition, hours and `fuelTankL`/`fuelCapacityL`. |
| Defect | source-verified | `config-obs`: persisted attachment/ballast configuration is not published back. |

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

- **config-obs** (Medium) — Configured state is written but not published by `get_machinery_status`. Full fix and regressions in `findings-and-fixes.md`.

## Stage verdict

**Partially functional**.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed for this re-audit. Evidence classes: **source-verified** (direct read of current `src/farmbench/**` on 2026-11-28), **committed-artifact** (dated `lat.md/` design doc read directly), **historical** (prior stale audit claim, retained only where re-verified). **runtime-probed: none.**
