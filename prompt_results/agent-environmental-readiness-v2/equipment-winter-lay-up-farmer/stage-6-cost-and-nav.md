# Stage 6 — Cost and NAV

Question: is lay-up cost settled and balanced against damage avoided?

## Design intent

`lat.md/enterprise-economics.md` prices storage prep against preserved resale value.

## What works (source-verified)

- The tool posts a balanced 8,500-cent `repairs`/`cash` entry and recomputes cash from the ledger (`machinery-logistics.ts:1228-1273`), so cost is real and NAV-relevant.

## What is broken / missing for an AI agent

- No published damage-avoided estimate: the agent cannot compare the 8,500-cent cost against the condition/resale loss that lay-up prevents, because the exposure loss saturates (F-04) and the applied loss is not surfaced.

## How to fix

Publish `estimatedColdLossAvoidedCents` and a realized exposure-loss series so the cost/benefit is auditable.
