# Stage 3 — Best and worst field conditions (grain truck + trailer)

At least one applicable gate is incomplete; see the findings below.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Weather wear | source-verified | `engine/machinery.ts#weatherWearMultiplier` (`:152-175`) applies mud 2.5 / frozen 1.6 / forced ×1.5; `terrainFuelUplift` (`:178-197`) mirrors fuel uplift. |
| Wear formula | source-verified | `applyMachineWear` (`:232-255`) computes `min(5, hours * wearFactor * 0.1 * weatherWearMultiplier)`; cold-season `COLD_WEAR_MULTIPLIER=2` (`:140`), warm 0.5 at handler sites. |
| Grounding | source-verified | `GROUNDED_CONDITION=40` (`:509`) and `machineGrounded` (`:578`) stop impossible work; `machineWorkRateFactor` (`:286-293`) returns 0 below 40. |
| Defect | source-verified | `roadHaulBurnL` (`machinery-system.ts:629-664`) ignores progress hours and is called each tick (`scheduler/index.ts:2093`) — finding `dist-fuel`. |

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

## Stage verdict

**Partially functional**.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed for this re-audit. Evidence classes: **source-verified** (direct read of current `src/farmbench/**` on 2026-11-28), **committed-artifact** (dated `lat.md/` design doc read directly), **historical** (prior stale audit claim, retained only where re-verified). **runtime-probed: none.**
