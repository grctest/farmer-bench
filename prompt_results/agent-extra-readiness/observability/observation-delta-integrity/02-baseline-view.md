# 2. Baseline view — notice/work-order/cash/NAV present

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/engine/observe.ts:1704-1790` — `Observation` carries `noticeCount`, `notices`, `workOrderCount`, `workOrderIds`, `finance.cashCents/debtCents/operatingLineCents/navCents`, `tick`, `phase`.
- `observe.ts:2447-2467` — `buildObservation` populates counts and finance; NAV is `options.navCents ?? terminalNavCents(...)`.

## What works

- The before-view has every field the delta later subtracts; a hand-built Observation can omit `navCents` (see finding OD-01).

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- Keep `navCents` mandatory on any observation used as a delta baseline.

