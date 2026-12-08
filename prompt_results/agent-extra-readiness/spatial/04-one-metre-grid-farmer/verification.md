# Verification

## Fixed setup

Seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**: read/grep/glob/write only; no test runner, dispatcher probe, model provider or lat CLI.

## What was verified (source-verified)

- The opening field F-001 is 200 m × 809 m, 40 acres (`scenario.ts:702-707`), and gets a 1 m `gridRef` plus two zones (`scenario.ts:724-745`).
- 1 m geometry: 200 cols × 809 rows = 161,800 cells, 52 chunks (`grid.ts:50-83`).
- `allocFieldGrid` is live through `ensureFieldGrid` (`grid-tick.ts:454`) and allocates every layer (`layers.ts:101-133`).
- `cellRngIndex = offsetInChunk * 256 + salt` and chunk phase addressing (`grid.ts:158-167`, `146-151`).
- `GRID_TICKS_PER_YEAR = TICKS_PER_CROP_YEAR = 1460` (`grid-tick.ts:143`), invoked every phase from `agronomy.ts:2208`.
- `WORK_ORDER_MASK_CELL_CAP = 100,000` (`work-orders.ts:875`) and 40 acres at 1 m is 162,409 cells → `coverageGridForOrder` returns null.
- Coverage `cellM` defaults to 10 (`work-orders.ts:619`, `registry-work-order-zones.ts:257-260`).

## What was not verified

- Actual 365-day run behaviour (no probe authorised).
- Whether effects surface as agent-visible notices or only in the transcript.
- Runtime memory use at 1 m.

## Queries used

- `grep "gridRef"` over `src/farmbench`
- `grep "cellM|coverage"` over `src/farmbench/tools`
- `grep "WORK_ORDER_MASK_CELL_CAP|MAX_COVERAGE_COLS|coverageGridForOrder|rasterizeOrderCoverage"` over `work-orders.ts`
- `grep "zoneSoils"` over `src/farmbench`

## Evidence summary

| Claim | Class |
| --- | --- |
| 1 m grid allocated and persisted | source-verified |
| 1,460 ticks per year | source-verified (constant + call site) |
| 1 m coverage over cap on 40 acres | source-verified (arithmetic) |
| coverage cellM defaults to 10 | source-verified |
| nutrient layers not written back | source-verified |
| fallback note routed to effect stream | source-verified |

## Verdict

Partially functional. The 1 m grid itself is live and deterministic; the 1 m coverage path is unreachable on the opening field and the degradation is only partly visible.

## Enhancement pass

Re-verified against the current tree (read/grep/glob only; runtime not re-probed).

- Confirmed: P4-H1 (cap arithmetic), P4-H2 (coverage `cellM` defaults to 10), P4-M1 (square synthesis unless the opt-in geometry flag is passed), P4-M2 (fallback only in the effect stream), P4-M3 (nutrient layers never written back), P4-L2 (stale `standard` docs), P4-L3 (`MAX_COVERAGE_COLS` is 316, not 100,000).
- Invalidated: P4-L1 - `field.gridRef` is the persisted `GridRef` from `state/realism-contracts.ts:58-67`, a different interface from `spatial/grid.ts#GridRef` (`:23-43`); there is no type lie or cast.
- New: none found in the 1 m lens after re-reading geometry, allocation, addressing, cadence, coverage and observation.

Queries used: `WORK_ORDER_MASK_CELL_CAP|MAX_COVERAGE_COLS|coverageGridForOrder|rasterizeOrderCoverage` over `engine/scheduler`; `cellM` over `tools`; `gridRef|GridRef` over `src/farmbench`; `sprayDeposit|layers.(nitrogenKgHa|...)` over `engine/spatial`; plus reads of `scheduler/work-orders.ts:390-1400`, `spatial/grid.ts:1-120`, `scenario.ts:410-745`, `spatial/grid-tick.ts:300-1270` and `tools/registry-work-order-zones.ts:240-261`.

Evidence summary: source-verified 8 (7 confirmed + 1 invalidated), committed-artifact 0, runtime-probed 0, historical 0.
