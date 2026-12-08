# Verification

## Fixed setup
- Seed: 42
- Ruleset: current ruleset (`realism_v1`)
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed**. No dispatcher probe was authorized; the bash tool was not used for this audit.

## What was verified
- Sorting determinism and enterprise interleaving: `work-orders.ts:1452-1514`, live callers `scheduler/index.ts:732,1148,1557,1592,1688`, `carry-over.ts:486`.
- Preemption wiring and binding release: `scheduler/index.ts:1216,1481-1517`, `work-orders.ts:1564-1604,760-773`.
- Rasterization recompute semantics: `work-orders.ts:989-1023,1234-1242`.
- Run-cap and cell-cap branches: `work-orders.ts:875-888,1256-1272`; live note sink `scheduler/index.ts:1038-1052`.
- Invariant enforcement: `work-orders.ts:1379-1434`; state sweep `state/invariants.ts:168`.
- Observability gap: `observe.ts:1371-1409`; coverage view only at `tools/registry/scheduler.ts:1138`.

## What was not verified
- That a 365-day run actually crosses 512 runs or 100,000 cells and that the fallback note reaches the agent.
- End-to-end dispatch behaviour under preemption (only source-verified).
- Any economic outcome; this is not a profitability audit.

## Search queries used
- `sortWorkOrders|preemptForHigherPriority|selectNextQueuedOrder|rasterizeOrderCoverage|coverageGridForOrder|assertCoverageInvariants|WORK_ORDER_MASK_RUN_CAP|WORK_ORDER_MASK_CELL_CAP|WORK_ORDER_MASK_FALLBACK_NOTE` over `src/farmbench`.
- `doneRuns|committedZones|resumeConditions|automation|paused|WORK_ORDER_MASK|coverage` with `include=observe.ts`.
- `Cell addressing|createGridRef|DirtyChunks|cellM` with `include=spatial-internals.md`.

## Evidence summary
All findings are source-verified with file:line. No finding relies on runtime output. The only impossibility claimed (1 m cell cap at >24.7 acres) follows from exact unit arithmetic, not from a dispatcher path.

## Enhancement pass

Re-verified every finding against the current tree (no runtime probe; bash not used).

- **Re-verified:** FB-05-01 (`observe.ts:1371-1409`; only consumer `tools/registry/scheduler.ts:1138`), FB-05-02 (`work-orders.ts:957`; 24.7105 ac), FB-05-03 (`:619`, `:931`, `:1264-1270`), FB-05-04 (`:883-885`, no reader in `src/`), FB-05-05 (`:1459-1466`), FB-05-06 (`scheduler/index.ts:1490-1511`). All six still hold.
- **New:** NEW-01 (overlapping column slices, `work-orders.ts:966-980`) and NEW-02 (persisted polygon freezes masks, `:1211-1232`).
- **Could not re-verify:** that a 365-day run actually crosses the run/cell caps and that the fallback effect reaches the agent; runtime not re-probed.
- **Queries used:** `MAX_COVERAGE_COLS` over `src/` and `lat.md/`; `workOrderCoverageView|doneRuns|committedZones` over `src/farmbench`; `preemptQueuedOrder|preemptForHigherPriority|sortWorkOrders`; `advanceWorkOrder\(`; `polygonCoverageMaskingEnabled|coverageGeometryFromFieldEnabled`; `actualLoadT`; reads of `work-orders.ts`, `scheduler/index.ts:1020-1099,1120-1169,1470-1529`, `observe.ts:1330-1409`, `tools/registry/scheduler.ts:1100-1170`, `lat.md/scheduler.md`, `lat.md/spatial-internals.md`.
- **Evidence classes:** 6 original + 2 new findings source-verified; 0 runtime-probed; 0 historical.
