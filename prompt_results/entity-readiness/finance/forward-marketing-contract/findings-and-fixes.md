# Findings and fixes — Forward marketing contract (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Forward statuses, 0.8 fallback factor, state-derived delivery/default settlement, unique ids, covenant/lien gates and balanced ledger. Economic result: No entity economics evidence; next-year delivery now in the deadline wall.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/observe-alerts.ts#namedDeadlines`.

## Open findings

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

### FWD-04 — Settlement symbol attribution is stale (informational)
`contractSettlementCents` lives at `specialty-contracts.ts:169-183` (re-export at `market-sale-paths.ts:98`) and is live for specialty settlement; forward settlement is owned by `marketing-contracts.ts`; `CONTRACT_FALLBACK_FACTOR=0.8` is at `timing-curves.ts:1036`. All cited symbols exist; the prompt's attribution is stale. **source-verified.**
- Exact fix: none in code; update audit citations.
- Positive regression: fallback factor is exactly 0.8 and an unsigned mode resolves to `spot_fallback`.
- Negative regression: a signed contract settles at contract terms, not the fallback.


## Resolved since the prior audit

**FWD-03** is resolved: deadline wall moved to `observe-alerts.ts#namedDeadlines` with absolute ordinals and no same-year filter. FWD-01, FWD-02, FWD-04 reproduce.


- **Resolved:** FWD-03 — `observe-alerts.ts#namedDeadlines` publishes next-year delivery with `get_contract_terms`. Evidence: **source-verified**.
- **FWD-03 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/observe-alerts.ts#namedDeadlines`; the prior open claim no longer reproduces. Evidence: **source-verified**.

## Verified present (no finding)
Forward statuses, 0.8 fallback factor, state-derived delivery/default settlement, unique ids/dates, covenant/lien gates, buyer-standing default memory, balanced ledger and cross-year deadlines — all **source-verified**.

## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: FWD-01 term readout prices every row off corn; FWD-02 force-majeure readout caller-labelled; FWD-04 stale symbol attribution. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
