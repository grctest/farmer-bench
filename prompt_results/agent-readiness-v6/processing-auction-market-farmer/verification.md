# Verification

## Method

- Read the prompt contract and the relevant `lat.md` docs (livestock systems/movement/processing, herds/detail/dairy processing, food safety, market rhythm, enterprise chains, ledger/Night, scoring, tool catalog/plumbing, remediation state).
- Traced `send_to_processing`, `processor_delivery`, `auction`, `cull_livestock`, `process_livestock`, `sell_product`, `manage_markets action=weight` through the registry/schema/validation layers into capacity, gate, pricing, receivable and settlement code.
- Checked the prior PA-01 at its current owner (`markets.ts#marketsToolEntries`).
- No source, test, catalog, configuration or `lat.md` file was modified.
- No `bun test`, full check chain, dispatcher probe or live model provider was run.

## Evidence classes

| Class | Count |
| --- | --- |
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | prior PA ids only |

## Run parameters

None: no run executed. Context: 365 days / 1,460 ticks, sole ruleset `realism_v1`, default livestock detail `individual`. Seed/opening herd/NAV not claimed.

## What was not verified

- Runtime processor/auction outcomes, slot booking and receivable settlement: **not re-probed**.
- Persona profitability over 365 days: not established.
- Whether `pickupDay > 730` actually reaches the invariant in a live session without an earlier validation: inferred from the closed schema (numeric day, no max) and the scheduled-item invariant; marked source-derived, not runtime-probed.

## Environment limits

None; no EIO errors on the paths read.
