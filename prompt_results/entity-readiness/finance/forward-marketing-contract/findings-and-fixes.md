# Findings and fixes — forward marketing contract

Severity scale: Critical / High / Medium / Low as defined in each prompt.

## FWD-01 — Term readout prices every contract off the corn quote

**Severity: Medium.** **Class: source-verified.**

`tools/registry/quotes.ts#getContractTerms` sets `const spot = marketPrice(state.market, 'corn')` at `quotes.ts:659` and uses it for every row's `spotCents`, then calls `forwardOfferPriceCents(spot)` (`663`). A soybean, oats or flower forward contract therefore shows a corn-derived offer, which can materially mislead the sign/roll decision even though actual settlement uses the contract's own crop basis (`markets.ts:454-460`).

- **Exact fix**: inside the `contracts.map` at `quotes.ts:660`, resolve `marketPrice(state.market, contract.cropId)` (respecting `marketPriceUnit`) and compute `offerCents` per row; keep a single explicit `null`/zero fallback for unquoted crops and publish the crop id used.
- **Positive regression**: sign a soybean contract; assert `get_contract_terms.spotCents === marketPrice(state.market,'soybean')`, not the corn quote.
- **Negative regression**: an unquoted crop returns a clearly labelled zero/null spot and the contract price remains state-derived, never caller-supplied.

## FWD-02 — Force-majeure claim readout is caller-labeled

**Severity: Medium.** **Class: source-verified.**

`quotes.ts:667-671` passes `filed: input['filed'] === true`, `inspectorSignoff: ...`, `weatherRecord: ...` into `forceMajeureClaimStatus`. These are caller-supplied booleans in an otherwise state-derived read tool; an agent can make the readout claim a filed, signed-off claim without persisted evidence. Settlement itself enforces state evidence via `engine/marketing-contracts.ts#appealEvidenceSatisfied` (CA `marketing-channels.md`), so this is a disclosure defect, not a mint path.

- **Exact fix**: replace the booleans with state lookups over `state.programsState.applications` and recorded notice stamps (the same authority `appealEvidenceSatisfied` reads), and echo caller flags in `ignoredArgs`.
- **Positive regression**: a state-filed and signed claim yields `not_denied` in the readout.
- **Negative regression**: caller booleans alone never change the readout; `ignoredArgs` lists them.

## FWD-03 — Next-year contract delivery omitted from the deadline wall

**Severity: Medium.** **Class: source-verified.**

`tools/registry/finance.ts#namedDeadlines` at `220` skips contracts whose `deliveryYearIndex !== state.clock.yearIndex`. Cross-year delivery is representable in `ForwardMarketingContract` (`markets.ts:166-167`), so those contracts are invisible to `get_upcoming_obligations`/`buildObservation` until the year rolls over.

- **Exact fix**: compare absolute day ordinals (`core/calendar.ts#absoluteRunDay`) against the current ordinal and the `horizonDays` window, mirroring the FUT-02 fix.
- **Positive regression**: on day 350 sign a day-10 next-year delivery; by day 360 `contract_delivery` appears with `enablingTool:'get_contract_terms'`.
- **Negative regression**: settled contracts (`finance.ts:221`) and deliveries beyond the horizon stay hidden.

## FWD-04 — Prompt-cited settlement symbol belongs to specialty contracts

**Severity: Low (informational).** **Class: source-verified.**

`contractSettlementCents` is defined at `engine/specialty-contracts.ts:169-183` and its only live caller is specialty settlement (`tools/registry/markets-specialty.ts:1348`). Forward settlement is owned by `engine/marketing-contracts.ts` (`signForwardContract`, `settleDueCollections`). `CONTRACT_FALLBACK_FACTOR = 0.8` is defined at `engine/timing-curves.ts:1036` and re-exported at `market-sale-paths.ts:99`; `contractSettlementMode` is at `timing-curves.ts:1024-1062`. All cited symbols exist and are live; the prompt's attribution is stale, not the code.

- **Exact fix**: none required; update audit citations to `marketing-contracts.ts` for forward settlement.
- **Positive regression**: assert the fallback factor is exactly 0.8 and an unsigned contract mode resolves to `spot_fallback`.
- **Negative regression**: a signed contract settles at contract terms, not the 0.8 fallback.

## Verified capabilities (no finding)

Four statuses (`markets.ts:149-153`), engine-set price with caller keys rejected (`markets.ts:435-445`), unique contract records with delivery/payment dates, delivery-miss penalty (`market-system.ts:721`), buyer default haircut and remembered reputation (`marketing-contracts.ts:941,1281`), appeal path, 16 lien guard call sites, day-306 covenants, and durable ledger/NAV. All **source-verified**; none runtime-probed.
