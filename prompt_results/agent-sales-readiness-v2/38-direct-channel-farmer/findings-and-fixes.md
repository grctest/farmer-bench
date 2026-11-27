# Findings and fixes — direct channel farmer (v2)

Original re-audit of the standing-scaled direct-premium loop against current source. Every section-4 symbol and each helper named in [[lat.md/marketing-channels#Marketing channels#Direct channels]] was opened and traced to all callers; catalog loading, tool registration, ledger postings, standing feedback and the committed artifact were checked. Three fixed-seed probe attempts failed with shared-mount EIO before any tool call; no runtime result is fabricated.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | `directStandingDelta(true, true)` is hardcoded at both sale sites; late/unfulfilled branches are unreachable, so standing is a sale counter. | 5, 8 |
| F-02 | **High** | Orientation hides premiums, capacity and gate status; no `get_market_channels` tool and direct channels filtered from `get_market_offers`. | 1, 6, 7 |
| F-03 | Medium-High | Crop-branch `revenueCents` excludes the labour debit, overstating premium net of labour. | 4, 8 |
| F-04 | Medium | `CERTIFICATION_REQUIRED` omits `enablingTool: 'apply_certification'`. | 6 |
| F-05 | Medium | Standing applied twice and shares the forward default/appeal standing map; not documented. | 2, 7 |
| F-06 | Medium-High | No seeded direct-channel artifact or direct-vs-spot NAV counterfactual. | 8 |
| F-07 | **Info (works)** | Premium, capacity, labour, gates, caller-price rejection and settlement are live and engine-derived. | 2–8 |
| F-08 | Info (probe limitation) | Three `--seed 1` attempts aborted on 9p EIO while loading CLI command modules. | 7, 8 |

---

## F-01 — High — on-time fulfilment never changes standing

- **Evidence:** `sell_direct` calls `directStandingDelta(true, true)` unconditionally at `src/farmbench/tools/registry/market-channels.ts:500` and `:639`. The helper (`src/farmbench/engine/direct-channels.ts:78-84`) defines `+2`/`−2`/`−8` branches, but only the on-time branch is reachable from the direct path; `deliveryWindowStandingDelta` (`:87-93`) is used only by scheduled `kind:'delivery'` bookings via `applyDeliveryWindowMisses` (`src/farmbench/engine/market-system.ts:568-601`), which `sell_direct` never creates. Both results write `clampStanding(standing + 2)` into `counterpartyStanding[channelId]` (`market-channels.ts:499-502,638-641`). [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- **Effect:** standing and therefore the premium rise with every sale regardless of fulfilment quality; a late or missed direct order is free. The persona's core lever is inert.
- **Fix:** derive `fulfilled`/`deliveredOnTime` from a real per-sale delivery window or clock signal; pass them at `:500,639`; give `sell_direct` a missable slot and route misses through `applyDeliveryWindowMisses`; correct the tool description.

## F-02 — High — channel terms are invisible to the agent

- **Evidence:** `get_market_offers` filters `channel.channel_type !== 'direct'` (`src/farmbench/tools/registry/observe.ts:1346`); `get_market_standing` returns only `counterpartyStanding` and `directSales` (`market-channels.ts:222-238`); no `get_market_channels` tool exists anywhere in `src/`; `PROFIT_OPPORTUNITIES` rows carry only `{id,tool,label,requires}` (`profit-opportunities.ts:38,348,355`). The terms live only in `catalog/data/markets/markets.json:54-101`. [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
- **Effect:** an agent cannot discover the 22%/8% premiums, 600/2500 caps, labour minutes or gate definitions through the public tool surface and must guess channel ids.
- **Fix:** add `get_market_channels` over the catalog rows with premium, capacity, labour, crops, `gateSatisfied` and enabling tools; stop filtering direct from `get_market_offers`; extend `get_market_standing`. [[lat.md/catalog-domains#Catalog domains]]

## F-03 — Medium-High — crop result overstates net-of-labour revenue

- **Evidence:** the crop branch returns `revenueCents: sale.revenueCents` (`market-channels.ts:678`), which excludes the `labour`/`cash` debit posted at `:594-620`, while the livestock branch returns `revenueCents: channelRevenue − labourCents` (`:537`). `labourCents` is echoed separately (`:624`).
- **Effect:** the exact quantity this persona cares about — premium net of labour — is overstated by `labourCents` on every crop sale; an agent reconciling tool result to cash sees a discrepancy.
- **Fix:** return net `revenueCents` on the crop branch plus a `grossRevenueCents`/`labourCents` reconciliation, and assert `cashDelta === revenueCents` in a seeded test.

## F-04 — Medium — certification rejection lacks an enabling tool

- **Evidence:** the `CERTIFICATION_REQUIRED` branch returns `{channel, required}` only (`market-channels.ts:323-327`); no `enablingTool: 'apply_certification'` unlike other domain rejections. The gate itself is real (`markets.json:96`) and `local_csa` is earnable in one season (`src/farmbench/engine/certifications.ts:342-352`; tool at `tools/registry/certification.ts:41,97-102`). [[lat.md/compliance-trade#Certifications]]
- **Effect:** the agent is told what is missing but not which tool grants it, and no read pre-reports gate status.
- **Fix:** add `enablingTool` and a `certifiableInSeason` hint to the rejection, and expose `gateSatisfied` in the channel read. [[lat.md/tool-domains#Tool domains#Result codes]]

## F-05 — Medium — double standing term and shared map

- **Evidence:** standing scales the channel premium inside `directSalePriceCents` (`market-channels.ts:568`; `direct-channels.ts:23-43`) and again as `counterpartyScore` in `settledLotPriceCents` (`:578`; `market-sale-paths.ts:123-136`, `src/farmbench/engine/reputation.ts:60-69`). `appeal_contract_default` mutates the same `counterpartyStanding[buyer]` map (`market-channels.ts:141-151,179-181`).
- **Effect:** the headline premium is not a complete predictor of realized price, and a persona that signs no forwards can have direct standing moved by unrelated forward events.
- **Fix:** document both terms or collapse to one; namespace direct standing separately from forward-buyer standing; add a seeded price-prediction assertion.

## F-06 — Medium-High — no fixed-seed direct evidence

- **Evidence:** `docs/reference/scripted-year-baseline.json:47-334` has 13 mechanic scenarios and none calls `sell_direct`; `src/farmbench/runner/scripted.ts` settles grain with `sell_spot` (`:721,1019,1093,1117`). Year profits are −470,673 / +883,993 / +1,511,275 cents (`:14-44`). `src/farmbench/validity/counterfactual.ts` has no direct-vs-spot comparison. [[lat.md/validity-evidence#Baselines]]
- **Effect:** the standing-scaled premium net of labour has no committed artifact or counterfactual proving it reaches cash/NAV.
- **Fix:** add a `direct_channel` driver publishing per-sale price/labour/net revenue/standing/cash and a NAV counterfactual against `sell_spot`.

## F-07 — Info (verified working, no fix required)

- **Evidence / live-caller chains:** `directPremiumPct` (`direct-channels.ts:23-29`) ← `directSalePriceCents` (`:32-43`) ← `sell_direct` (`market-channels.ts:568`) → `settledLotPriceCents` (`market-sale-paths.ts:109-194`) → `sellSpotLot` → cash. `directCapacityRemaining` (`:46-57`) gates at `market-channels.ts:400-413` with `CAPACITY_EXCEEDED`. `directLabourCostCents` (`:60-75`) is posted as a balanced `labor`/`cash` entry (`market-channels.ts:594-620`). `clampStanding` (`:96-98`) bounds standing. Catalog rows load via `loadMarketCatalog` (`src/farmbench/catalog/markets.ts:13,29,47,66`) and tools route via `registry.ts:149`. Caller price marks are never used on the ordinary path; finished-good price args are echoed in `ignoredArgs` (`market-channels.ts:389-391,683`). [[lat.md/marketing-channels#Marketing channels#Direct channels]]
- **Effect:** the v1 "advisory seam" suspicion is disproven; premium, capacity, labour and gate are live.
- **Fix:** none; preserve these mechanics when addressing F-01–F-06.

## F-08 — Info (probe limitation)

- **Evidence:** three `--seed 1` attempts via `./node_modules/.bin/bun` (script twice, direct CLI once) each exited 1 with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/<leaderboard|report|verify-run>.ts"`; no tool call executed. No live model provider was used.
- **Effect:** no runtime confirmation of cash deltas or standing feedback; findings are source/artifact verified.
- **Fix:** re-run on a healthy mount or via an in-process dispatcher harness and commit the exact tool codes. [[lat.md/validity-evidence#Baselines]]

## Resolved since v1

No v1 finding in this lens is fully resolved in current source. The previously verified mechanics (premium, capacity, labour, gate, caller-price rejection) remain intact and are re-confirmed as F-07 rather than reported as open defects; the six v1 gaps (standing quality, orientation, labour-net result, enabling tool, double standing, seeded evidence) are still present and are re-derived from current line numbers above.

## Recommended fix order

1. **F-01** — make standing reflect real on-time fulfilment; this is the persona's only premium lever.
2. **F-02** — publish channel terms through reads so the agent can choose a channel and gate before acting.
3. **F-03, F-04** — report net-of-labour revenue and give the certification rejection its enabling tool.
4. **F-06** — add the seeded direct-channel driver and direct-vs-spot NAV counterfactual.
5. **F-05** — document or collapse the two standing applications and decouple forward standing.
6. **F-08** — re-probe when the mount permits.
