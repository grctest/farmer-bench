# Findings and fixes — buyer-reputation farmer

Source-verified re-audit of the counterparty-reputation lens against the current tree. Every section-4 symbol was opened and its callers traced across `src/` and `tests/`; dispatcher registration, contract settlement, cash/receivable/standing mutations and the 1460-tick nightly order were checked. The fixed-seed probe could not run (three attempts: EIO on `cli/commands/report.ts`, `Script not found`, EIO on `cli/commands/smoke.ts`); no live model provider was used and no result was fabricated. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | The `'blacklisted'` reputation band gates nothing; no sale tool reads it. | 1, 7 |
| F-02 | **High** | `blacklistedBuyers` blocks only new forward contracts; spot, direct and livestock sales remain open to the buyer. | 7, 8 |
| F-03 | Medium-High | A granted appeal claims to restore reputation but never calls `adjustReputation`; only standing/blacklist change. | 5, 7 |
| F-04 | Medium-High | Four uncoordinated standing tracks; `COUNTERPARTY` has no `buyer` key; elevator averages two tracks. | 1, 2, 3 |
| F-05 | Medium | Terms multiplier reaches elevator price and shortfall but not forward premium/min-price fee and is not pre-contract visible. | 4 |
| F-06 | Medium | Observation shows score/band/multiplier but not blacklist, defaults or a reputation action. | 1 |
| F-07 | Medium | `sell_direct` passes a standing value into the reputation-named `counterpartyScore` field. | 3, 6 |
| F-08 | Medium | Default marker has a writer only on seller shortfall; no direct default tool or delinquency detection, and collections are normally empty. | 5, 6 |
| F-09 | Low | `buyerChannelGate` is a honey apiary gate, not a reputation gate. | 7 |
| F-10 | Info (works) | Reputation→price/terms/default cascade/blacklist-for-forwards, caller-price rejection, real cash/receivable/standing settlement. | 3–7 |
| F-11 | Info/Low (probe) | Fixed-seed probe unreproducible; no runtime reputation counterfactual observed. | 8 |
| F-12 | Low | Profit prose disagrees with the committed baseline JSON. | 8 |

---

## F-01 — High — the `'blacklisted'` band gates nothing

- **Evidence:** `reputationBand` (`src/farmbench/engine/reputation.ts:51-58`) returns `'blacklisted'` below 15, but the literal occurs only at `:48` (type union) and `:57` (return) across `src/`. `recordDefaultReputation` (`:164-176`) only calls `adjustReputation`; no sale gate calls `reputationBand(...) === 'blacklisted'`. Observation surfaces the band (`observe-views.ts:689-698`), implying a consequence that does not exist. [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- **Effect:** an agent that drives a buyer to `band:'blacklisted'` sees no behavioural change in any sale tool — a false signal at the core of the persona.
- **Fix:** add `isBuyerBlacklisted(state, id)` that ORs the band with `marketSalePaths.blacklistedBuyers`, and call it at the top of `sell_spot`, `sell_direct`, livestock `sell_product` and `settle_elevator` with `BUYER_BLACKLISTED`.

## F-02 — High — blacklist does not remove a buyer from the sale surface

- **Evidence:** `grep blacklistedBuyers` finds only `signForwardContract` (`marketing-contracts.ts:432-434`), the appeal checks/writes (`tools/registry/market-channels.ts:76,145-149`) and `get_market_standing` (`:233-234`). `sell_spot` hardcodes `COUNTERPARTY.elevator` (`markets-tool-sell-spot.ts:151-155`) and checks only liens/caller price; `sell_direct` (`market-channels.ts:565-580`) and livestock `sell_product` (`registry-livestock-sales.ts:190+`) contain no blacklist check.
- **Effect:** a banned buyer is barred from new forward contracts only; the same id can still sell into spot, direct and livestock channels, so "blacklisting removes a buyer" is false.
- **Fix:** call the canonical blacklist check in every sale tool and return `BUYER_BLACKLISTED` with an `appeal_contract_default` hint.

## F-03 — Medium-High — appeal claims to restore reputation but does not

- **Evidence:** `appeal_contract_default` (`tools/registry/market-channels.ts:62-194`) mutates `counterpartyStanding` and `blacklistedBuyers` (`:145-149`) and clears default markers (`:156`), but no `adjustReputation` call exists in the handler. Its description and success message nevertheless say "reputation ... restored" (`:62,194`). The score read by `reputationPriceMultiplier` (`reputation.ts:61-64`) is unchanged.
- **Effect:** after a granted appeal the buyer is tradeable again but still priced and banded at a docked reputation — the "restored relationship" does not restore terms or price.
- **Fix:** call `adjustReputation(state, buyer, +hit, 'default appeal granted')` on grant, recompute the derived blacklist, and assert premium restoration in a seeded test.

## F-04 — Medium-High — four standing tracks and no `buyer` key

- **Evidence:** `state.reputation.counterparties[*].score` (neutral 50, `reputation.ts:18-35`), `marketSalePaths.counterpartyStanding[*]` (default 70, `marketing-contracts.ts:833`), `marketSalePaths.blacklistedBuyers` (`:842-846,1153-1157`) and `apiary[*].buyerStanding.band` are separate seams. `COUNTERPARTY` (`:18-28`) has no `buyer`; elevator settlement averages reputation and standing (`logistics.ts:892-901`). [[lat.md/marketing-channels#Marketing channels#Forward contracts and collections]]
- **Effect:** one default updates three tracks differently, and the agent cannot tell which number prices which sale; unseen contract buyers report a phantom neutral 50.
- **Fix:** add a canonical `getBuyerStanding` accessor, seed buyer ids in `createReputationState`, and collapse standing/blacklist onto the score while keeping apiary as a separate domain.

## F-05 — Medium — terms are live but narrow and invisible pre-contract

- **Evidence:** `reputationTermsMultiplier` (`reputation.ts:67-69`) is applied at `elevator.ts:1015-1029` → `logistics.ts:1099-1102` and reported at `:1302`; forward settlement reads `terms` via `counterpartyReputationMultipliers` (`marketing-contracts.ts:936-940`). It never touches `FORWARD_PREMIUM_BPS`, `MIN_PRICE_FEE_BPS`, payment day or capacity, and neither `sign_marketing_contract` nor `get_contract_offers` previews it (observation publishes only generic fee bands, `observe-views.ts:701-706`).
- **Effect:** "better scores buy better terms" is technically true but narrow, and the agent cannot compare terms when choosing a buyer.
- **Fix:** surface buyer-specific `termsMultiplier` and expected price/shortfall effects in the offer quote and observation, and extend the multiplier to one additional real term with a cash test.

## F-06 — Medium — observation cannot see blacklist, defaults or a reputation action

- **Evidence:** `buyerStanding.counterparties` carries only `{counterpartyId, score, band, priceMultiplier, enablingTool:'get_market_standing'}` (`observe-views.ts:689-698`); `buildObservation`'s alert sources have no counterparty-default seam, and no tool advertises a reputation-changing action. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- **Effect:** the agent sees a `blacklisted` band with no operational meaning and no next step.
- **Fix:** add `blacklisted`, `defaults`, `lastDefaultDay` and a `counterpartyAlerts()` source with `enablingTool` hints to `buildObservation`.

## F-07 — Medium — inconsistent score application at sale settlement

- **Evidence:** `sell_direct` supplies `counterpartyScore: standing` from `priorSales.counterpartyStanding[channelId]` (`tools/registry/market-channels.ts:573-580`) into a field documented as buyer reputation (`market-sale-paths.ts:109-130`); elevator settlement averages two tracks (`logistics.ts:892-901`); forward settlement uses reputation alone (`marketing-contracts.ts:936-940`).
- **Effect:** reputation is applied differently across spot, direct, elevator and forward, and no evidence shows the premium survives to NAV.
- **Fix:** pass the canonical state-derived score at every settlement site and add a trusted-vs-blacklisted NAV counterfactual.

## F-08 — Medium — default marker has no direct producer; collections normally empty

- **Evidence:** `buyerDefaultKey` is written only in the seller-shortfall branch (`marketing-contracts.ts:1173-1199`); no `record_buyer_default` tool exists and no delinquency detector scans unpaid `deferred_pay` receivables. `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` defaults to 0, so the `kind:'collection'` booking (`:810-830`) is absent in default runs and `settleDueCollections` (`:269`, called at `:903`) has no producer.
- **Effect:** the agent cannot deliberately record a default, and a buyer that simply fails to pay still receives 100% unless a seller shortfall was previously recorded.
- **Fix:** add a `record_buyer_default` tool or evening delinquency detection, and calibrate the recovery percentage with a seeded collection test.

## F-09 — Low — `buyerChannelGate` is a honey gate, not a reputation gate

- **Evidence:** `buyerChannelGate` (`apiary-quality.ts:813-840`) tests only `band === 'suspended'` (and uses `'preferred'` for a price multiplier); its band comes from `apiary[*].buyerStanding.band` via `registry-livestock-sales.ts:634`. No path connects `state.reputation` to it. [[lat.md/tool-domains#Tool domains#Bee and apiary actions]]
- **Effect:** the prompt's suspected dead seam is confirmed as a mis-scoped helper: a defaulted forward buyer is never suspended from the honey channel, and the gate has no bearing on reputation.
- **Fix:** rename it `honeyBuyerChannelGate`, document it as apiary-only, and implement reputation exclusion in the canonical blacklist helper (F-01).

## F-10 — Info (verified working, no fix required)

- Reputation→price has live chains: `reputationPriceMultiplier` → `counterpartySalePriceCents` (`market-system.ts:890-902`) → `sell_spot` (`markets-tool-sell-spot.ts:151-162`); `settledLotPriceCents` (`market-sale-paths.ts:109-130`) → elevator (`logistics.ts:1064-1097`) and direct (`market-channels.ts:573-580`); forward settlement (`marketing-contracts.ts:936-940`).
- The buyer-default cascade is now reachable (marker written `:1173-1199`, read `:737-743`, haircut/standing/blacklist/`recordDefaultReputation` at `:795-901`), and the blacklist genuinely blocks `signForwardContract` (`:432-434`).
- Caller prices are rejected (`markets-tool-sell-spot.ts:132-144`); cash/receivable/ledger/reputation postings are real and neutral scores leave default runs unchanged (`reputation.ts:61-64`). [[lat.md/events-markets#Markets and prices]]

## F-11 — Info/Low — fixed-seed probe unavailable

- **Evidence:** `bun run farmbench run --seed 1` → `EIO reading ".../cli/commands/report.ts"`; retry → `Script not found "farmbench"`; `bun src/farmbench/cli.ts run --seed 1` → `EIO reading ".../cli/commands/smoke.ts"`. No live model provider was invoked and no result was invented.
- **Effect:** no runtime proof of a reputation/blacklist cash delta; this is an evidence gap, not a product defect claim. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- **Fix:** re-run on a stable filesystem and publish tool result codes plus per-sale cash/NAV deltas.

## F-12 — Low — profitability prose disagrees with the committed JSON

- **Evidence:** `README.md:3` and `lat.md/validity-evidence.md:11` quote −478,835 / +945,707 / +1,469,650c; `docs/reference/scripted-year-baseline.json:14-44` records −470,673 / +883,993 / +1,511,275c.
- **Effect:** an agent sizing a reputation strategy from prose sees different economics than the artifact supports.
- **Fix:** regenerate the prose from the JSON and add a check that the two agree.

## Resolved since v1

- v1's unreachable buyer-default cascade is fixed: `buyerDefaultKey` is written at `src/farmbench/engine/marketing-contracts.ts:1173-1199` and read at `:737-743`, with haircut/standing/blacklist/notice/`recordDefaultReputation` at `:795-901`.
- `recordDefaultReputation` now has production callers at `marketing-contracts.ts:900,1168` (v1: no caller).
- `reputationTermsMultiplier` is now applied to an actual settlement price (`src/farmbench/engine/elevator.ts:1015-1029`; `src/farmbench/tools/registry/logistics.ts:1099-1102`) rather than only a shortfall penalty.
- `buildObservation` now publishes `buyerStanding` with score, band and price multiplier (`src/farmbench/engine/observe-views.ts:689-698`; `src/farmbench/engine/observe.ts:1249`), replacing v1's score-only view.
- v1's "all three seeds unprofitable" baseline claim is gone: `docs/reference/scripted-year-baseline.json:14-44` shows seed 1 unprofitable and seeds 2–3 profitable (prose still drifts, F-12).

## Recommended fix order

1. **F-01, F-02** — make the blacklist a real gate in every sale tool; this is the persona's decisive requirement.
2. **F-03, F-04** — restore reputation on appeal and unify the four standing tracks behind one buyer accessor.
3. **F-08** — give the default marker a direct producer and make collections settle.
4. **F-05, F-06, F-07** — apply one score everywhere, expose terms/blacklist/defaults pre-contract, and use one score in `sell_direct`.
5. **F-09, F-11, F-12** — rename the honey gate, capture a seeded counterfactual once the probe works, and re-sync the baseline prose; protect F-10 with regression tests.
