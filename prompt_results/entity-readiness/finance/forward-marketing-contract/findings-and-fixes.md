# Findings and fixes — forward marketing contract

Severity: **Critical** (core-loop blocker / state corruption / mint / harness crash), **High** (advertised capability dead, materially misleading, exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

Four findings re-derived on 2026-11-28; none resolved by recent commits.

| ID | Severity | Class | Status | Summary |
|---|---|---|---|---|
| FWD-01 | Medium | source-verified | open | Term readout prices every contract off the corn quote |
| FWD-02 | Medium | source-verified | open | Force-majeure claim readout is caller-labelled |
| FWD-03 | Medium | source-verified | open | Next-year delivery omitted from deadline wall |
| FWD-04 | Low (informational) | source-verified | open | Prompt-cited settlement symbol belongs to specialty contracts |

## Finding detail
### FWD-01 — Term readout prices every contract off the corn quote

**Severity: Medium. Status: open. Class: source-verified.**

`quotes.ts:659` sets `spot = marketPrice(state.market,'corn')` once and uses it for every row's `spotCents`/`offerCents` (`:662-663`). Settlement uses the contract's own crop basis, so a soybean/oats/flower forward shows a corn-derived offer.

- **Exact fix**: inside `contracts.map`, resolve `marketPrice(state.market, contract.cropId)` and compute `offerCents` per row; publish the crop id used and a labelled null/zero for unquoted crops.
- **Positive regression**: soybean contract shows soybean spot, not corn.
- **Negative regression**: unquoted crop returns a labelled zero/null and the contract price stays state-derived.
### FWD-02 — Force-majeure claim readout is caller-labelled

**Severity: Medium. Status: open. Class: source-verified.**

`quotes.ts:667-671` passes `filed`/`inspectorSignoff`/`weatherRecord` booleans from the caller into `forceMajeureClaimStatus`. Settlement enforces persisted evidence via `appealEvidenceSatisfied`, so this is a disclosure defect, not a mint path.

- **Exact fix**: derive flags from `state.programsState.applications` and recorded notice stamps; echo caller flags under `ignoredArgs`.
- **Positive regression**: a state-filed signed claim yields `not_denied`.
- **Negative regression**: caller booleans alone never change the readout.
### FWD-03 — Next-year contract delivery omitted from deadline wall

**Severity: Medium. Status: open. Class: source-verified.**

`finance.ts:220` skips contracts whose `deliveryYearIndex !== state.clock.yearIndex`; cross-year delivery is representable at `markets.ts:166-167`.

- **Exact fix**: compare absolute day ordinals against current ordinal and `horizonDays`, mirroring FUT-02.
- **Positive regression**: day-350 signed day-10 next-year delivery appears by day 360 with `enablingTool:'get_contract_terms'`.
- **Negative regression**: settled and beyond-horizon deliveries stay hidden.
### FWD-04 — Settlement symbol attribution is stale (informational)

**Severity: Low. Status: open (no code fix). Class: source-verified.**

`contractSettlementCents` lives at `specialty-contracts.ts:169-183` (re-export at `market-sale-paths.ts:98`) and is live for specialty settlement (`markets-specialty.ts:1348`). Forward settlement is owned by `marketing-contracts.ts`. `CONTRACT_FALLBACK_FACTOR=0.8` is at `timing-curves.ts:1036`. All cited symbols exist; the prompt's attribution is stale.

- **Exact fix**: none in code; update audit citations.
- **Positive regression**: fallback factor is exactly 0.8 and an unsigned mode resolves to `spot_fallback`.
- **Negative regression**: a signed contract settles at contract terms, not the fallback.
