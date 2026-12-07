# Findings and fixes - robotic milker

No runtime probe was run.

| ID | Severity | One line |
|---|---|---|
| RM-F01 | Low | Prompt's "set_milking unreachable" seam-gap premise is stale |
| RM-F02 | Low | Wear is 1 point/night regardless of 6 kW load or hours |
| RM-F03 | Low | "Test-only callers" suspicion refuted (no fix) |

## RM-F01 - Rule reachability (Low)

- Where: `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` (includes `set_milking`) vs the prompt stage 3.
- Fix: update the prompt/notes; no code change.
- Positive regression: a `set_milking` rule executes with a serviced powered milker.
- Negative regression: without an asset it stays advisory and state is unchanged.

## RM-F02 - Wear model (Low)

- Where: `src/farmbench/engine/automation-assets.ts#useAutomationAsset`.
- Fix (optional): scale wear by `powerKw`/hours.
- Positive regression: the milker wears faster than a low-load asset on the same schedule.
- Negative regression: no execution -> no wear.

## RM-F03 - Observation callers (Low, note)

- Where: `src/farmbench/tools/registry/operations.ts`, `src/farmbench/engine/observe-views.ts`.
- Fix: none; record as resolved.
