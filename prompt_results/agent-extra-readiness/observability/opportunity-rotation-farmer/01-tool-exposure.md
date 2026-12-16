# Stage 1 - Tool exposure

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- The observation tool is registered (`get_observation`, order 0, `'*'`,
  read-only) in `src/farmbench/tools/registry/observe.ts#observeToolEntries`.
- `get_profit_levers` is a separate read-only tool registered by
  `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`,
  optionally focused on one lever (`lat.md/enterprise-economics.md#Profit
  opportunity discovery`), and it publishes the full validated list rather than
  the eight-item slice.
- Both are dispatcher-routed, so a fixed-seed run can read either.

## What is broken or missing

- The agent has to know to call `get_profit_levers`; the observation's eight-item
  slice does not mention that a fuller list exists.
- No observation field says which levers were excluded by the slice.

## Fix

- Add `opportunitiesTotal` and `opportunitiesOmitted` to the observation (or a one-line hint naming `get_profit_levers`) so the bounded slice is disclosed.
