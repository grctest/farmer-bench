# Findings and fixes — forward marketing contract

Severity: Critical = core-loop blocker/state corruption/mint/harness crash; High = advertised capability dead/materially misleading/exploitable; Medium = partial mechanic/hidden state/material friction; Low = localized schema/doc drift.

Verdict: **Partially functional** (technical partial; economics not evidenced). Re-derived 2026-11-28.

| ID | Severity | Class | Status | Summary |
|---|---|---|---|---|
| FWD-01 | Medium | source-verified | open | Term readout prices every contract off the corn quote |
| FWD-02 | Medium | source-verified | open | Force-majeure claim readout is caller-labelled |
| FWD-03 | Medium | source-verified | **NOW-FIXED** | Cross-year delivery now in the deadline wall |
| FWD-04 | Low (informational) | source-verified | open | Prompt settlement-symbol attribution stale |

## Finding detail

### FWD-01 — Term readout prices every contract off the corn quote
`tools/registry/quotes.ts:682-686` computes `spot = marketPrice(state.market,'corn')` once and uses it for every row's `spotCents`/`offerCents`. Settlement uses the contract's own crop basis, so a soybean/oats/flower forward shows a corn-derived offer. **source-verified.**
- Exact fix: inside `contracts.map`, resolve `marketPrice(state.market, contract.cropId)` per row; publish the crop id used and a labelled null/zero for unquoted crops.
- Positive regression: a soybean contract shows soybean spot, not corn.
- Negative regression: unquoted crop returns labelled zero/null and price stays state-derived.

### FWD-02 — Force-majeure claim readout is caller-labelled
`quotes.ts:690` passes `filed`/`inspectorSignoff`/`weatherRecord` from caller args into `forceMajeureClaimStatus`. Settlement enforces persisted evidence via `appealEvidenceSatisfied`, so this is a disclosure defect, not a mint path. **source-verified.**
- Exact fix: derive flags from `state.programsState.applications` and recorded notice stamps; echo caller flags under `ignoredArgs`.
- Positive regression: a state-filed signed claim yields `not_denied`.
- Negative regression: caller booleans alone never change the readout.

### FWD-03 — NOW-FIXED: next-year delivery omitted from deadline wall
The prior finding cited `finance.ts:220` skipping contracts with `deliveryYearIndex !== yearIndex`. Current `engine/observe-alerts.ts#namedDeadlines:440-466` pushes every open/pending contract with remaining quantity, using absolute year-day ordinals (`daysUntilYearDay:399-405`) and enabling tools. **source-verified. Remove as resolved.**
- Exact fix: none required.
- Positive regression: day-350 signed day-10 next-year delivery appears by day 360 with `enablingTool:'get_contract_terms'`.
- Negative regression: settled and beyond-horizon deliveries stay hidden.

### FWD-04 — Settlement symbol attribution is stale (informational)
`contractSettlementCents` lives at `specialty-contracts.ts:169-183` (re-export at `market-sale-paths.ts:98`) and is live for specialty settlement; forward settlement is owned by `marketing-contracts.ts`; `CONTRACT_FALLBACK_FACTOR=0.8` is at `timing-curves.ts:1036`. All cited symbols exist; the prompt's attribution is stale. **source-verified.**
- Exact fix: none in code; update audit citations.
- Positive regression: fallback factor is exactly 0.8 and an unsigned mode resolves to `spot_fallback`.
- Negative regression: a signed contract settles at contract terms, not the fallback.

## Now-fixed / resolved items (verified against current source)
**FWD-03** is resolved: deadline wall moved to `observe-alerts.ts#namedDeadlines` with absolute ordinals and no same-year filter. FWD-01, FWD-02, FWD-04 reproduce.

## Verified present (no finding)
Forward statuses, 0.8 fallback factor, state-derived delivery/default settlement, unique ids/dates, covenant/lien gates, buyer-standing default memory, balanced ledger and cross-year deadlines — all **source-verified**.
