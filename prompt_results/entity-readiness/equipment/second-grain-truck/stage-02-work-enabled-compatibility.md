# Stage 2 — Work enabled and compatibility (second grain truck)

At least one applicable gate is incomplete; see the findings below.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Capability gate | source-verified | `engine/machinery.ts#checkMachineConfigure` (`:701-763`) refuses an operation not in `implementCapabilities`; `EQUIPMENT_OPERATIONS` includes `haul`/`unload_grain`/`transport_machine`. |
| Load gates | source-verified | `engine/crop-haul.ts#haulLoadGate` (`:59-118`) checks 25-short-ton payload, 80,000 lb GVW and the Feb–Apr 15,000 lb spring axle limit via `calibrated-livestock.ts#axleLimitLb` (`:499`); `scheduler/index.ts:454-480` and `registry-work-order-activation.ts:588-600` mirror them. |
| CDL exemption | source-verified | `engine/task-assignments.ts#FARM_CDL_EXEMPT_MILES=150` (`:202`), `withinCdlExemption` (`:290`) and the activation gate refuse an out-of-exemption haul without a CDL. |
| Parallel binding (second only) | source-verified | `engine/scheduler/capacity.ts:215-236` derives `trucks` from serviceable truck machines, so two distinct units can occupy two truck slots. |
| Defect | source-verified | Payload pounds hardcode 56 lb/bu while soybeans quote 60 lb/bu (`elevator.ts:38-39`) — finding `payload-weight`. |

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

- **payload-weight** (Low) — Haul payload arithmetic hardcodes 56 lb/bu for every grain. Full fix and regressions in `findings-and-fixes.md`.

## Stage verdict

**Partially functional**.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed for this re-audit. Evidence classes: **source-verified** (direct read of current `src/farmbench/**` on 2026-11-28), **committed-artifact** (dated `lat.md/` design doc read directly), **historical** (prior stale audit claim, retained only where re-verified). **runtime-probed: none.**
