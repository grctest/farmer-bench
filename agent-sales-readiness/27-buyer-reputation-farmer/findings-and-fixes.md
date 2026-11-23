# Findings and fixes — buyer-reputation farmer

Severity-ranked findings from a source-verified audit of the counterparty-reputation operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`. The intended fixed-seed dispatcher probe could not run: `node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` printed `run started` and then failed with `Canonical JSON does not allow values of type undefined` (exit 1); the shared mount also injects intermittent `EIO` on `src/**`. No live model provider was used. Economic findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Buyer-default cascade is unreachable: `buyer_default:<id>` marker has no writer, so a defaulting buyer always pays in full; `settleDueCollections` has no live producer. | 6 |
| F-02 | **Critical** | `reputationBand` `'blacklisted'` is never read by any gate; a score-driven blacklist changes no sale behaviour. | 1, 5, 7 |
| F-03 | **High** | `buyerChannelGate` is a honey apiary-standing gate, not a reputation gate; `recordDefaultReputation` cannot reach it. | 7 |
| F-04 | **High** | `blacklistedBuyers` blocks only `signForwardContract`; blacklisted buyers remain fully usable through `sell_spot`, `sell_direct` and livestock sales. | 7 |
| F-05 | Medium-High | A granted appeal restores standing and the blacklist but not the reputation score that drives price; the relationship is only cosmetically restored. | 7 |
| F-06 | Medium-High | Four uncoordinated counterparty tracks (reputation score, standing, blacklist, apiary band) with inconsistent defaults; no `buyer` key in `COUNTERPARTY`. | 1, 2 |
| F-07 | Medium | `sell_spot` omits `counterpartyScore` at lot pricing; `sell_direct` passes the standing track into a field documented as reputation. | 3 |
| F-08 | Medium | `reputationTermsMultiplier` affects only a ±1.5¢/bu shortfall penalty; no tool previews terms and the forward premium is not reputation-scaled. | 4 |
| F-09 | Medium | `buildObservation` shows scores/bands but no multipliers, blacklist state or default alert; five exported reputation aliases have no caller. | 1, 2 |
| F-10 | Info (works) | Reputation→price is live through `counterpartySalePriceCents`, `settledLotPriceCents` and forward settlement; caller prices are rejected; cash/receivable settlement and the 1460-tick clock work. | all |
| F-11 | Info (probe limitation) | Fixed-seed `--seed 1` probe unavailable (canonical-JSON failure / intermittent EIO); baseline artifact profitable on all three seeds but stale docs and no reputation counterfactual. | 8 |

---

## F-01 — Critical — buyer-default cascade is unreachable

- **Evidence:** `settleDueForwardContracts` decides a buyer default from `state.programsState.applications.includes(buyerDefaultKey(contract.id))` (`src/farmbench/engine/marketing-contracts.ts:505-507`, key builder `:54-56`). A `grep` for `buyer_default` across `src/` returns only the builder at `marketing-contracts.ts:55` and a comment at `src/farmbench/tools/registry/market-channels.ts:119`; **no writer exists**. Consequently `haircutCents` is always 0 (`:508-511`) and the entire `if (buyerDefaults)` block — standing hit, blacklist push, `BUYER_DEFAULT` notice, 30-day collection scheduling and `recordDefaultReputation` (`:563-651`) — is dead. The only two `kind:'collection'` writers are inside that block (`:586,645`), leaving `settleDueCollections` (`:81-129`) with no live producer. `clearBuyerDefaultMarkers` (`:66-78`) and its use in `appeal_contract_default` (`market-channels.ts:124-129`) operate on markers that never exist.
- **Effect:** a defaulting deferred-pay buyer always pays 100% on the due date. The persona's "defaults fail to pay / blacklist the buyer" mechanic cannot fire from any tool or tick, and the published `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (`:51`) is inert.
- **Fix:** add an engine-derived writer (a `record_buyer_default` tool or automatic detection of an unpaid `deferred_pay` receivable past `paymentDay`) that pushes `buyerDefaultKey(contract.id)` into `programsState.applications`; then add a seeded test asserting a 50% marketing debit, 30-day collection, standing drop and blacklist. [[lat.md/marketing-channels#Forward contracts and collections]]

## F-02 — Critical — the `'blacklisted'` reputation band gates nothing

- **Evidence:** `reputationBand` (`src/farmbench/engine/reputation.ts:51-58`) returns `'blacklisted'` below score 15; the literal appears only at `:48` (type union) and `:57` (return) across all of `src/`. `recordDefaultReputation` (`:164-176`) only lowers the score via `adjustReputation`; it never removes sale access. `get_reputation` (`src/farmbench/tools/registry/community.ts:69-104`) and `get_observation` (`src/farmbench/engine/observe.ts:1138-1147`) surface the band to the agent, implying a consequence that does not exist.
- **Effect:** an agent that drives a buyer to `band:'blacklisted'` sees no behavioural change in any sale tool — a false signal at the core of the persona.
- **Fix:** make `isBuyerBlacklisted(state, id)` OR the band with `extendedSystems.marketSalePaths.blacklistedBuyers`, and call it in every sale gate (F-04); derive the blacklist array from the score rather than a parallel write.

## F-03 — High — `buyerChannelGate` is a honey gate, not a reputation gate

- **Evidence:** `buyerChannelGate` (`src/farmbench/engine/apiary-quality.ts:527-556`) tests only `band === 'suspended'` (`:535`) and `'preferred'` (`:550`). Its band comes from `state.apiary[*].buyerStanding?.band` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:467-479`), the apiary residue/contract-standing seam (`apiary-quality.ts:225-226`). The only caller is the `honey_extracted` branch of `sell_product` (`registry-livestock-sales.ts:466-512`); no path connects `state.reputation` to it.
- **Effect:** the prompt's suspected dead seam is confirmed. A defaulted forward-contract buyer is never suspended from the honey channel, and conversely the gate has no bearing on grain/forward reputation.
- **Fix:** rename it `honeyBuyerChannelGate` and document it as apiary-only; implement reputation-based channel exclusion in the shared `isBuyerBlacklisted` helper (F-02). [[lat.md/tool-domains#Tool domains#Bee and apiary actions]]

## F-04 — High — blacklist does not remove a buyer from the dispatcher sale tools

- **Evidence:** `grep blacklistedBuyers` in `src/` yields the gate in `signForwardContract` (`marketing-contracts.ts:244-256`, reached by `sign_marketing_contract` at `src/farmbench/tools/registry/markets.ts:886-889`), the appeal checks/writes (`src/farmbench/tools/registry/market-channels.ts:59-61,113-117`), and the read in `get_market_standing` (`:184-203`). `sell_spot` hardcodes `COUNTERPARTY.elevator` (`markets.ts:201-205`) and checks only liens and caller price; `sell_direct` and livestock `sell_product` contain no blacklist check. [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
- **Effect:** a blacklisted buyer is barred from *new forward contracts* only; the same name can still sell into via spot and direct channels, so "removes a buyer from the sale surface" is false.
- **Fix:** call `isBuyerBlacklisted` at the top of `sell_spot`, `sell_direct`, livestock `sell_product` and `settle_elevator`, returning `BUYER_BLACKLISTED` with an `appeal_contract_default` hint.

## F-05 — Medium-High — appeal restores the gate but not the price-driving score

- **Evidence:** `appeal_contract_default` (`src/farmbench/tools/registry/market-channels.ts:49-179`) mutates `counterpartyStanding` and `blacklistedBuyers` (`:109-153`) and clears buyer-default markers (`:124-129`) but never calls `adjustReputation`; the reputation record read by `reputationPriceMultiplier` (`src/farmbench/engine/market-system.ts:828-832`) is unchanged. [[lat.md/community-welfare#Counterparty reputation]]
- **Effect:** after a successful appeal the buyer is tradeable again but still priced at a docked reputation (or, after F-02 unification, still `'blacklisted'` by band), so the "restored relationship" does not restore terms or price.
- **Fix:** on grant, call `adjustReputation(state, buyer, +hit, 'default appeal granted')` and recompute the derived blacklist; assert the premium returns in a seeded test.

## F-06 — Medium-High — four uncoordinated standing tracks and no `buyer` key

- **Evidence:** `state.reputation.counterparties[*].score` (neutral 50; `src/farmbench/engine/reputation.ts:18-35`), `extendedSystems.marketSalePaths.counterpartyStanding[*]` (default 70; `marketing-contracts.ts:595-596`), `extendedSystems.marketSalePaths.blacklistedBuyers` (`:605-609,882-886`), and `state.apiary[*].buyerStanding.band` (default `'reliable'`; `registry-livestock-sales.ts:467-479`) are separate seams. `COUNTERPARTY` (`reputation.ts:18-28`) has no `'buyer'`; contract buyers are arbitrary `channel.id` strings (`markets.ts:886-889`), so they have no seeded record. `counterpartyStanding` is passed into a field documented as buyer reputation (`market-channels.ts:528-530`; `market-sale-paths.ts:81`). [[lat.md/marketing-channels#Forward contracts and collections]]
- **Effect:** one default updates three of the four tracks differently, and the agent cannot tell which number will price which sale; unseen contract buyers report a phantom neutral 50.
- **Fix:** seed buyer ids in `createReputationState`/`scenario.ts:477-480`, add a canonical standing accessor, and collapse the standing/blacklist tracks onto the score (keeping apiary as a clearly separate domain).

## F-07 — Medium — inconsistent reputation application at sale settlement

- **Evidence:** `sell_spot` passes `counterpartyScore` into its base quote (`markets.ts:201-205`) but omits it from the `settledLotPriceCents` call at `:440-470`, where lot book value/grade floors dominate (`market-sale-paths.ts:170-178`). `sell_direct` supplies `counterpartyScore: standing` from the separate standing track (`market-channels.ts:528-530`) into a field documented as "Buyer reputation score" (`market-sale-paths.ts:81`). The premium itself is only ±5% (`reputation.ts:61-64`). [[lat.md/events-markets#Markets and prices]]
- **Effect:** reputation is applied twice or zero times depending on path, and a high-reputation/low-standing buyer is priced inconsistently across spot, direct and haul channels; no evidence the premium survives to NAV.
- **Fix:** pass a single state-derived score at every `settledLotPriceCents` call and add a trusted-vs-blacklisted NAV counterfactual test.

## F-08 — Medium — terms are real but trivial and invisible pre-contract

- **Evidence:** `reputationTermsMultiplier` (`reputation.ts:67-69`) is consumed only as `15 × (2 − terms)` in `settleDueForwardContracts` (`marketing-contracts.ts:823-828`), a 3¢/bu spread across the whole score range; it never touches `FORWARD_PREMIUM_BPS` (`:38`), `MIN_PRICE_FEE_BPS` (`:43`), payment day or capacity. Neither `sign_marketing_contract` (`markets.ts:793,886-909`) nor `get_contract_offers` (`registry/observe.ts:1351`) previews the multiplier.
- **Effect:** "better scores buy better terms" is technically true but economically immaterial and unobservable to the agent when choosing a buyer.
- **Fix:** surface `termsMultiplier` and expected shortfall penalty in the quote/observation, and extend the multiplier to a second real term (e.g. min-price fee) with a bounded formula and a cash-difference test.

## F-09 — Medium — observation and public aliases mislead the agent

- **Evidence:** `buildObservation`'s reputation view contains only `{counterpartyId, score, band}` (`src/farmbench/engine/observe.ts:518-521,1138-1147,1263`), with no `marketSalePaths` reference anywhere in the file; the alerts assembly (`:935-969,1001-1018`) has no counterparty-default source. `get_market_standing` (`market-channels.ts:184-203`) is the only blacklist read. `updateReputation`, `getReputation`, `reputationScore`, `defaultReputation` and `priceMultiplierForReputation` (`reputation.ts:277-286`) have zero callers in `src/` or `tests/`. [[lat.md/tools#Observations]]
- **Effect:** the agent sees a "blacklisted" band with no operational meaning and no enabling tool, and the public API advertises five no-op aliases.
- **Fix:** add multipliers, blacklist/standing/defaults and a `counterpartyAlerts()` source with `enablingTool` hints to `buildObservation`; delete or route the aliases.

## F-10 — Info (verified working, no fix required)

- `reputationPriceMultiplier` (`reputation.ts:61-64`) has three live production chains: `counterpartySalePriceCents` → `sell_spot` (`market-system.ts:819-833`; `markets.ts:201-216`); `settledLotPriceCents` → `settle_elevator`/haul and `sell_direct` (`market-sale-paths.ts:123-135`; `logistics.ts:761`; `market-channels.ts:530`); and `counterpartyReputationMultipliers.price` → forward settlement (`marketing-contracts.ts:687-691`).
- Caller-price rejection is genuine: `sell_spot` `priceCents` → `INVALID_SALE` (`markets.ts:185-194`); `sign_marketing_contract` `price`/`priceCents` → `VALIDATION_ERROR` (`:867-877`). Fallback schemas nevertheless advertise those rejected keys (`input-schema-fallbacks.json`). [[lat.md/tool-domains#Tool domains#Schema fallbacks]]
- `recordSaleReputation` (`reputation.ts:154-161`) closes the loop after spot sales (`markets.ts:539-543`), forward settlement (`marketing-contracts.ts:918`), logistics (`logistics.ts:894`), negotiations (`advanced-systems.ts:541`) and livestock sales (`registry-livestock-sales.ts:673`).
- Seller-shortfall penalty posts real cash; `settleDueForwardContracts` runs on every tick (`market-system.ts:184`) in the canonical 1460-tick order (`tick.ts:29`, `systems.ts:181`). `get_reputation` / `get_market_standing` / `get_observation` reads are live.

## F-11 — Info — runtime probe unavailable; artifact profitable but doc drift

- **Evidence:** `node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` → `run started` then `Canonical JSON does not allow values of type undefined` (exit 1); the brief also anticipates `EIO reading .../core/rng.ts`. `docs/reference/scripted-year-baseline.json:14-45` records seed 1 `profitCents` 435967, `profitable:true`, terminal NAV 21,601,967¢; seeds 2/3 also profitable. `lat.md/validity-evidence.md:11` claims the opposite ("profitable on one of the three seeds", "unprofitable on all three") and is stale. No driver sets a bad buyer reputation or compares NAV. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- **Effect:** no runtime proof of reputation value is available; the published profitability baseline cannot be reproduced here and the docs disagree with the artifact.
- **Fix:** fix the canonical-JSON `undefined` in the scripted driver, add a `buyer_reputation_year` scenario publishing its band and NAV, and reconcile `lat.md/validity-evidence.md:11` with the committed JSON. Record the probe limitation as Info/Low, not a product defect claim.

## Recommended fix order

1. **F-01** — make the buyer-default marker reachable; without it the default/blacklist half of the loop cannot fire at all.
2. **F-02, F-04** — make the `'blacklisted'` band a real gate and apply it in every sale tool; this is the persona's decisive requirement.
3. **F-03, F-06** — separate/rename the honey gate and unify the four standing tracks behind one canonical buyer accessor with a seeded `buyer` record.
4. **F-05, F-08** — restore reputation on appeal and make terms material and observable before contracting.
5. **F-07, F-09** — apply one score consistently at every settlement site and expose multipliers, blacklist and default alerts through `buildObservation`.
6. **F-11** — repair the seed-1 probe, add a reputation counterfactual driver, and reconcile the stale baseline documentation.
