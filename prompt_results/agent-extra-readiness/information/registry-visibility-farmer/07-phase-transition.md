# Stage 7 — Phase transition

**Question:** when the phase opens, does the tool become both listed and callable without a stale lock?

## What works

- `get_info_network` and `scout_field_visit` are `phase:'*'`, so they are listed and callable in every phase with no lock to clear. For genuinely phase-gated tools, `availableToolsForState` is consulted fresh on both the provider schema path and dispatcher admission path, so listing and callability change together. **[source-verified]**

## What is broken / missing

- No residual stale-lock defect for the two info tools. **[source-verified]**

## How to fix

- None at this stage.
