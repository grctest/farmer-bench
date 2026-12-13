# Stage 1 - Identity, service ID and discovery

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Neighbour apiary identity | `neighbour-apiary`: "Willow Creek Apiary", kind `beekeeper`, 0.6 km, west, standing 50 | source-verified: `src/farmbench/catalog/data/community/neighbours.json:26-38` |
| Not a bookable specialist | no entry in `SPECIALISTS`; the beekeeper is a neighbour/counterparty, not a consult specialist | source-verified: `src/farmbench/engine/consultation.ts:35-84` |
| Real booking surface | `manage_bees` actions `offers`, `accept_contract`, `inspect_contracts`, `cancel_contract` via `manageApiaryContracts` | source-verified: `src/farmbench/tools/livestock/registry-apiary-contracts.ts:212-581` |
| Standing and distance discoverable | neighbour record read through the community/market status; `COUNTERPARTY.beekeeper` is a reputation key | source-verified: `neighbours.json`; `src/farmbench/engine/reputation.ts:18-41` |
| No alias forges the apiary identity | offers name `offerId`; acceptance re-derives offers from state | source-verified: `registry-apiary-contracts.ts:331-420` |
