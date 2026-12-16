# Gate 10 - Repeatable and economical

Prompt `03-dairy-cow-and-milk` | Evidence: **source-verified** design paths; **runtime-probed: none**.

Trace tuple:

- **Second lactation/year**: dry-off at 305 days, 60-day dry period, calving resets lactation and
  SCC; rebreeding clock (`rebreedingStatus`); replacement purchase priced by
  `dairyReplacementValuation`.
- **Guard paths**: coded refusals before cash/quantity removal; full dump returns
  `COOLER_FAILURE` without removing milk.
- **Harness faults**: none established from source; no run executed.
- **Technical vs economic**: support is separate from profitability; no return is claimed.

Result: **NOT VERIFIED** - requires an executed fixed-seed run.
