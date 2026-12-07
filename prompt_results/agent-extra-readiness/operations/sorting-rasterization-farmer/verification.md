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
