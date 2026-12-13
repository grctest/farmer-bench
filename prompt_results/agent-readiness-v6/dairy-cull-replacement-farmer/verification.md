# Verification

## Method

- Read the prompt contract and the relevant `lat.md` docs (livestock systems, herds/dairy/detail levels, enterprise economics, market rhythm, ledger/credit, tool plumbing/domains/catalog, state seams, invariants, simulation, scoring).
- Traced purchases, culls, auctions, processor deliveries and product sales through the registry, schema/validation layers, the shared `livestockSaleGate`, cull pricing and ledger settlement.
- Checked the prior findings at their current symbol owners (DC-01 at `registry-livestock.ts#buyLivestock`, DC-02 at `replacementTargetForHerd` callers).
- No source, test, catalog, configuration or `lat.md` file was modified.
- No `bun test`, full check chain, dispatcher probe or live model provider was run.

## Evidence classes

| Class | Count |
| --- | --- |
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | prior DC ids only |

## Run parameters

None: no run executed. Context: 365 days / 1,460 ticks, sole ruleset `realism_v1`, default livestock detail `individual`. Seed/opening herd/NAV not claimed.

## What was not verified

- Runtime purchase/cull settlement, standstill countdown and processor receivables: **not re-probed**.
- Persona profitability over 365 days: not established.
- Exact auction and processor price outcomes for a given seed: not exercised.

## Environment limits

None; no EIO errors on the paths read.
