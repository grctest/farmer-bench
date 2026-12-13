# Verification

## Method

- Read the prompt contract plus the relevant `lat.md` docs (livestock systems, dairy/processing, food safety, marketing channels, ledger, tool plumbing/domains/catalog, state seams, invariants, simulation, scoring).
- Traced the dairy tools through the registry, schema fallback and validation layers into `dairy-operations.ts`, `herd-health-programme.ts`, `livestock-tick.ts`, the livestock sale gate and settlement.
- Searched every named helper for live callers to separate live mechanics from legacy/advisory ones.
- No source, test, catalog, configuration or `lat.md` file was modified.
- No `bun test`, full check chain, dispatcher probe or live model provider was run.

## Evidence classes

| Class | Count |
| --- | --- |
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | prior MC ids only |

## Run parameters

None: no run executed. Context: 365 days / 1,460 ticks (`TICKS_PER_CROP_YEAR`), sole ruleset `realism_v1`, default livestock detail `individual`. Seed/opening herd/NAV not claimed.

## What was not verified

- Runtime cold-chain ticks, dump shares, milking blocks and settlement: **not re-probed**.
- Persona profitability over 365 days: not established.
- The exact numeric SCC price grid beyond its source constants: not exercised.

## Environment limits

None; no EIO errors on the paths read.
