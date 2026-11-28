# 3. Operation vocabulary

**Verdict: PARTIAL (source-verified).**

## Contract / docs

`lat.md/scheduler.md#Work orders` — supported operations; `lat.md/tool-domains.md#Work-order tools` — tools that create/activate orders.

## Evidence

- **source-verified** — `src/farmbench/engine/scheduler/work-orders.ts:16-45` exports `WORK_ORDER_OPERATIONS` (24 values including `store_grain` and `draw_grain`).
- **source-verified** — the comment at lines 40-42 marks `store_grain`/`draw_grain` as reserved for a future queue-backed path; today synchronous storage tools reject capacity failures directly instead of minting orders.

## What works

The operation set is a single exported authority consumed by work-order builders.

## What is broken / missing

Two advertised operations have no work-order path (WO-03, Low): an agent reading the vocabulary may expect them to be schedulable.

## Fix

Mark reserved operations in the published schema/view or remove them from the advertised set.
