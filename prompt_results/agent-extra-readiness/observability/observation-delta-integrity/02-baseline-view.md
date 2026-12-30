# 02 — Baseline view

**Question:** capture the before observation; confirm notice/work-order counts,
cash, debt and NAV are present.

**Result: PASS.**

## Source trace

- `src/farmbench/engine/observe.ts#buildObservation` (line 5509) returns an
  `Observation` whose interface declares `noticeCount` (3968), `workOrderCount`,
  `finance.cashCents`, `finance.debtCents`, `finance.operatingLineCents` and
  `finance.navCents` (`navCents?: number`, line 4051).
- `noticeCount` is set from the full merged notice list
  (`src/farmbench/engine/observe-views.ts:8818`, `noticeCount: allNotices.length`),
  which is deliberately wider than the capped `notices` slice
  (`MAX_OBSERVED_NOTICES = 100`, `observe-views.ts:138`).
- `workOrderCount` is `workOrders.length` over the terminal-filtered list
  (`observe-views.ts:7331`).
- Finance values are read directly from persisted state
  (`observe.ts:6055-6062`), with NAV from `terminalNavCents(state, basis)` and
  `navBasis` returned from the tool handler
  (`src/farmbench/tools/registry/observe.ts`).

## Probe — `probes/probe-02-baseline-view.seed1.ts`

Evidence class: `runtime-probed-seed1`. Seed 1, day 1, morning, tick 0.

| Field | Value |
|---|---|
| `noticeCount` | 0 |
| `notices.length` | 0 |
| `noticesDropped` | absent (0) |
| `workOrderCount` | 0 |
| `workOrders.length` | 0 |
| `finance.cashCents` | 10000000 |
| `finance.debtCents` | 0 |
| `finance.operatingLineCents` | 5000000 |
| `finance.navCents` | 22143014 |
| `navBasis` | `holding` |

The published `finance` object equals persisted state
(`cashCents/debtCents/operatingLineCents` match `sessionState`).

## What works

- All four finance fields and both count fields are present, typed and
  consistent with persisted state on a clean seed-1 start.
- The baseline `get_observation` populates the session's delta baseline
  (`LAST_PROJECTED_OBSERVATION`) used by the next delta read.

## What is broken or missing for an agent

- Nothing in the baseline view itself. Note the `navCents` field is optional in
  the `Observation` type (`observe.ts:4051`) even though the live path always
  populates it; see **F-04** for the delta consequence.
- The baseline notice cap is 100; see `08-evidence-and-settlement.md` for what
  happens when it binds.
