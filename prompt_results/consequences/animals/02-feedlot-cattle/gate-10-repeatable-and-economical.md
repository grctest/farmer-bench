# Gate 10 - Repeatable and economical

Prompt `02-feedlot-cattle` | Evidence: **source-verified** design paths; **runtime-probed: none**.

Trace tuple:

- **Second batch**: buy a new feedlot herd after the first is sold; `buyLivestock` enforces the
  species cap and books feed/water reserve. Processor capacity is derived from total herd head
  (`processorDailyCapacity` scales to 0.6 of head, at least the largest herd, capped at 500).
- **Guard paths**: coded refusals leave herd, cash and notices unchanged; the late-sale discount
  and slot refusal fail closed.
- **Harness faults**: none established from source; not executed, so repeatability is not shown.
- **Technical vs economic**: technical support is separate; no economic return is claimed from
  source alone.

Result: **NOT VERIFIED** - requires an executed fixed-seed run.
