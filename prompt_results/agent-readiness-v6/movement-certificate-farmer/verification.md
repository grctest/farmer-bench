# Verification

## Method

- Read the prompt contract and the relevant `lat.md` docs (livestock movement/reportables, herd detail limits, compliance/chain audit, ledger/Night, scoring, tool catalog/plumbing).
- Traced `manage_livestock action=movement` through the registry/schema/validation layers into `issueMovementCertificate`, `appendHerdMovement`, `certificateForHerd`, `movementPage`, the standstill authorities and the shared sale gate.
- Checked the prior MV ids at their current symbol owners.
- No source, test, catalog, configuration or `lat.md` file was modified.
- No `bun test`, full check chain, dispatcher probe or live model provider was run.

## Evidence classes

| Class | Count |
| --- | --- |
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | prior MV ids only |

## Run parameters

None: no run executed. Context: 365 days / 1,460 ticks, sole ruleset `realism_v1`, default livestock detail `individual`. Seed/opening herd/NAV not claimed.

## What was not verified

- Runtime behaviour of the 257-row overflow (F1): source-derived from the two constants and the slice arithmetic; **not re-probed**.
- Whether the invariant runs before or after some other trim in a live night: the only trims are in `appendHerdMovement` and `movementEvasionFromHerd` (search), so none.
- Persona profitability over 365 days: not established.

## Environment limits

None; no EIO errors on the paths read.
