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
