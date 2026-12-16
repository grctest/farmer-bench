# Gate 10 - Repeatable and economical

Prompt `10-fish-pond` | Evidence: **source-verified** design paths; **runtime-probed: none**.

Trace tuple:

- **Second cycle**: after harvest the pond is reused (`fingerlings` and grow-out seams cleared,
  residue retained, structure condition kept); re-stock within season and cap; pond cap 20.
- **Guard paths**: out-of-season, already-stocked, over-cap and insufficient-funds refusals leave
  state unchanged; harvest without an active matching work order is refused.
- **Harness faults**: none established from source; no run executed.
- **Technical vs economic**: provisional prices (catalog `fish-cents-per-lb` authority) are
  published, but no profitability is claimed from source alone.

Result: **NOT VERIFIED** - requires an executed fixed-seed run.
