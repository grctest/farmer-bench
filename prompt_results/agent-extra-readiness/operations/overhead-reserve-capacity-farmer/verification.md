# Verification

## What was done

- Read `lat.md/scheduler.md#Capacity`, `lat.md/scheduler.md#Crew capacity caveat`, `lat.md/machinery-labor.md#Hiring, morale, and comp` and the root `README.md`.
- Read `engine/scheduler/capacity.ts` in full for the audited helpers and traced each to its live callers (scheduler dispatch, activation, herd work, capacity tool, public barrels).
- Compared `get_action_capacity`'s payload field-by-field with the dispatch loop's machine/operator/truck/hour bounds.

## What was not done (batch rules)

- No dispatcher or `--seed 1` runtime probe; no app run; no live model provider. Runtime behaviour is **not re-probed**, including whether the agent actually over-commits orders in a live season.
- No full test suite or check chain was executed.
- No source, test, catalog, config or `lat.md` file was modified; writes are confined to this target folder.

## Environment

- No mount EIO was observed on the paths read for this prompt.

## Confidence

High on the call graph and on F1's code-level disagreement; medium on the practical impact of F1 without a live probe; F4 is defensive-only.
