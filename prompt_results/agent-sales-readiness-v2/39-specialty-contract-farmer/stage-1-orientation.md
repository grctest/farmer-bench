# Stage 1 — Orientation

The agent needs programme terms, required documents and gate state before committing to an identity-preserved sale. Terms are now readable and `sample_lot` reports per-gate failures, but the prerequisite chain is not surfaced in observation or the opportunity slice.

## What works

- `get_specialty_terms` (`src/farmbench/tools/registry/markets-specialty.ts:696`) returns the full programme terms including `documents`, `obligations`, `traps` and the numeric premium; `SPECIALTY_PROGRAMME_TERMS` is the live source (`src/farmbench/engine/specialty-contracts.ts:584-693`). [[lat.md/marketing-channels#Marketing channels#Specialty contracts]]
- `sample_lot` (`:559-623`) draws a state-derived identity record and returns `identity`, `gates`, and `failed: specialtyIdentityFailures(gates)` (`:616-621`), so an agent can see exactly which gates fail before settlement.
- `record_isolation` (`:627-690`) returns `isolationMet` and an `enablingTool` hint (`sample_lot` when met, `get_specialty_terms` otherwise).
- `get_market_offers` appends `specialtyContractDocs` rows (`src/farmbench/tools/registry/observe.ts:114,1367-1370`), so the paperwork a programme requires appears alongside market reads.

## What is broken or missing for an AI agent

- `PROFIT_OPPORTUNITIES` contains only the terminal `specialty_sale → settle_specialty_contract` row (`src/farmbench/engine/profit-opportunities.ts:42-46`); there are no sign/file/sample/record_isolation levers. The observation opportunity slice is capped and carries only `{id, tool, label, requires}` (`src/farmbench/engine/observe.ts:564,1243`), so the prerequisite chain is invisible to an observation-driven agent.
- No `specialty` block in `buildObservation` exposes a signed contract's document completeness or gate state; the agent must call `get_specialty_terms`, `sample_lot` and `get_coop_status`-style reads explicitly.
- `get_market_offers`'s `specialtyContractDocs` rows are advisory documentation, not a per-lot gate readout (`:1367-1370`). [[lat.md/tool-catalog#Tool catalog#Observation and memory]]

## How to fix

1. Add sign/file/sample/record_isolation opportunity rows with `enablingTool` and prerequisite hints in `profit-opportunities.ts`.
2. Add a `specialty` observation block with signed contract ids, missing documents and last sample gate failures.
3. Pin the `specialty_sale` opportunity when a barley/IP lot exists so it is not crowded out by higher-relevance items. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]

## Evidence

`markets-specialty.ts:559-623,627-690,696`; `specialty-contracts.ts:584-693,812-818`; `observe.ts (tools):114,1367-1370`; `profit-opportunities.ts:42-46`; `observe.ts (engine):564,1243`. Source-verified; `--seed 1` probe EIO-blocked. [[lat.md/compliance-trade#Compliance and trade integrity#Specialty contracts and identity preservation]]
