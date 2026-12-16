# Gate 10 - Repeatable and economical

Prompt `05-broilers` | Evidence: **source-verified** design paths; **runtime-probed: none**.

Trace tuple:

- **Second batch**: hatchery pipeline (21/63 days), 12-batch cap with terminal compaction,
  `placeChicks` checked against housing capacity, new batch ids from state.
- **Guard paths**: coded refusals leave state/cash unchanged; depopulation requires an explicit count.
- **Harness faults**: none established from source; no run executed.
- **Technical vs economic**: no profitability claim.

Result: **NOT VERIFIED** - requires an executed fixed-seed run.
