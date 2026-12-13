# Stage 5 - Tool exposure

Do `infoAdviceToolEntries` and `infoValueToolEntries` register reachable tools
that surface these signals?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Advice entries | `get_advice` registered with a hand-written schema | `src/farmbench/tools/registry/info-advice.ts:234-260` |
| Value entries | `list_sensors`, `get_strip_trials`, `set_marketing_plan`, `get_value_of_information` | `src/farmbench/tools/registry/info-value.ts:46-87` |
| Registry assembly | both entry sets spread into the registry | `src/farmbench/tools/registry.ts` (imports `infoAdviceToolEntries`, `infoValueToolEntries`) |
| Phase | `*` for the read tools | `src/farmbench/tools/registry/info-advice.ts:240`, `src/farmbench/tools/registry/info-value.ts:75` |
| Dispatcher | schema-validated invocation; `get_advice` is explicitly not read-only because it charges | `src/farmbench/tools/registry/info-advice.ts:242-243` |

## Trace

Both entry sets are exported and installed in the registry; the tools are
phase-unrestricted and invoke the engine helpers documented in stages 2-4.
`get_advice` is declared `readOnly: false`, which is honest: a paid read posts a
professional-fees debit and a cash credit.

## What works

- Advice, calibration, coverage and value reads are all reachable.
- Paid reads are not misclassified as read-only.

## What is missing

- Nothing for this stage.

## Fix

None.

## Evidence class

source-verified.
