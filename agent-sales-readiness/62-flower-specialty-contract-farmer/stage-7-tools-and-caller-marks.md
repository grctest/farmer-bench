# Stage 7 — Tools and caller marks

`specialtyMarketToolEntries` must be exposed and routed, and forged caller identity marks must be rebuilt from state. The routing and state-derived identity are genuinely implemented.

## What works

- `specialtyMarketToolEntries` (`markets-specialty.ts:368`) registers six tools with phase `'M/A/E'`: `sign_specialty_contract` (`:372`), `file_specialty_document` (`:533`), `sample_lot` (`:598`), `record_isolation` (`:671`), `get_specialty_terms` (`:738`) and `settle_specialty_contract` (`:784`). It is spread into the dispatcher at `tools/registry.ts:163`.
- `deriveIdentityRecord` (`markets-specialty.ts:269-364`) is the only identity source at settlement (`:1048-1055`); caller `passedSpec`, `ipPremiumCentsPerBu`, `cleanoutHoursLogged`, `cleanoutHoursRequired`, `offTypePct` and `isolationDistanceM` are collected into `ignoredArgs` (`:1231-1242`).
- `settledLotPriceCents` (`market-sale-paths.ts:123-208`) caps the payable price by the graded engine quote; `markets-specialty.ts:1195-1202` builds the pricing input from market state, lot quality and `grade`.
- `file_specialty_document` and `record_isolation` persist evidence into field/lot state (`markets-specialty.ts:650-653`), which the identity gate reads back.

## What is broken or missing for an AI agent

- With no florist programme, every tool entry that calls `specialtyProgrammeTerms` (`markets-specialty.ts:413,555,769,984`) throws for the persona's programme id; the tools are exposed but unusable for flowers.
- `deriveIdentityRecord` re-samples at settle time (`:360-362`), so forged caller sample metadata is ignored but genuine filed evidence is not distinguished from a synthetic stamp.
- The caller `discountCents` is accepted within a bound (`:1206-1213`), so a caller can still influence the payable amount despite the identity marks being ignored (F-03).
- No `get_specialty_contracts` read tool exists in this registry; an agent must rely on `get_market_offers` (`observe.ts:1550`) for contract status.

## How to fix

1. Add the florist programme (F-01) so all six tool entries resolve.
2. Persist sample metadata from `sample_lot` and read it back at settle (`markets-specialty.ts:360-362`).
3. Derive the discount from evidence and echo all caller discount aliases as ignored (`:1206-1213`).
4. Add a `get_specialty_contracts` read tool with slot and document status.

## Evidence

- `src/farmbench/tools/registry/markets-specialty.ts:368-784,269-364,1035-1055,1195-1242`; `tools/registry.ts:163`; `engine/market-sale-paths.ts:123-208`; `tools/registry/observe.ts:1550`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('settle_specialty_contract', { contractId: '<florist>', variety: 'florist_a', passedSpec: true, ipPremiumCentsPerBu: 99999 })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-10); source-predicted: caller marks echoed as ignored at `markets-specialty.ts:1231-1242`, but no contract can be signed. [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
