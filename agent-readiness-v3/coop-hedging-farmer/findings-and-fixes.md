# Findings and fixes — co-op & price-hedging farmer (v3)

Severity-ranked re-analysis. `CH-n` ids match the v1/v2 audits where present; `CH-17`+ are new. Every status was re-derived from current source and re-probed with seed `1` (probes A/B/C/C2/D/D2/E/E2/FM/profit) — no v1/v2 line number was trusted. No v1 folder exists for this scenario; v1 findings are tracked through the v2 record.

## Ranked summary

| Rank | ID | Severity | Status | Finding |
|---:|---|---|---|---|
| 1 | CH-16 | High (design) | still-open | Reference year loses ~$5M on all seeds; no profitability floor (external data) |
| 2 | CH-10 | Medium | still-open | Co-op/reputation/report views and levers fixed; `get_shared_market` empty under `standard` |
| 3 | CH-17 | Low | NEW | Coop/hedge levers absent from fresh-run four-item opportunity slice |
| 4 | CH-18 | Low | NEW | Force-majeure relief books a fictional delivery with no cash/reputation effect |
| 5 | CH-12 | Critical | FIXED | Negotiated sale minted cash from caller-chosen `fairPriceCents` |
| 6 | CH-13 | Critical | FIXED | HTA/basis/min-price contracts failed the contract invariant / next tick |
| 7 | CH-14 | Critical | FIXED | Force-majeure claim wrote invalid state + trusted caller evidence |
| 8 | CH-4 | Critical | FIXED | Losing futures close threw an unbalanced-ledger error |
| 9 | CH-5 | Critical | FIXED | Night forced liquidation threw inside the tick |
| 10 | CH-1 | High | FIXED | Co-op capital calls destroyed 100% of their NAV value |
| 11 | CH-6 | High | FIXED | Negotiated price never settled anything |
| 12 | CH-7 | High | FIXED | Reputation price/terms multipliers dead; spot path now wired too |
| 13 | CH-2 | Medium | FIXED | Failure write-down unreachable and left stale ledger asset |
| 14 | CH-3 | Medium | FIXED | Scheduled co-op capital calls unreachable |
| 15 | CH-9 | Medium | FIXED | Roll/cancel/limit orders/force-majeure now real or honestly reported |
| 16 | CH-8 | Medium | FIXED | Market-report steps opt-in and hard to discover |
| 17 | CH-6b | Low | FIXED | `fairPriceCents` hidden requirement on each offer |
| 18 | CH-7b | Low | FIXED | Counter quotes hardcoded `seed:'negotiation'` |
| 19 | CH-15 | Low | FIXED | `optionMarginCallCents` unused |
| 20 | CH-11 | Info | FIXED | No duplicate registration / shadowing |

`FIXED` means verified in current source plus seed-1 probe unless noted as code-verified only. The Status vocabulary is FIXED / still-open / NEW.

---

## NEW — CH-17 — Low: coop/hedge levers absent from fresh-run opportunity slice

**Intent:** `lat.md/tools.md#Observations` says `buildObservation` publishes a bounded opportunity list with `tool`/`label`/`requires` so a text-only agent can act on it; `get_profit_levers` is the full catalog (`lat.md/tool-catalog.md#Info, compliance, and systems`).

**Current reality:** `PROFIT_OPPORTUNITIES` does contain `coop_capital`, `contract_sale`, `hedge_futures`, `negotiation` and `market_rhythm` (`src/farmbench/engine/profit-opportunities.ts:241-269`), and `get_profit_levers` returned all 35 levers in probe A. But `opportunityRelevance` gives these levers 0 unless `coopActive` is true (`profit-opportunities.ts:395-398`, `:459-464`), where `coopActive` requires a co-op seam, a contract, or `marketSalePaths`. On a fresh seed-1 farm the four-slot observation slice started with `poultry`, `crop`, `livestock_processing`, `herd`; the institutions the persona needs were not free. Probe-profit confirmed the `coop` observation view appears only after `join_coop`.

**Fix:** give the coop/hedge levers a small non-zero baseline relevance (for example 5) so they can appear within the four-slot slice on day 1, or raise the slice cap; keep `get_profit_levers` as the authoritative full list. Add a regression that a fresh observation includes at least one of `coop_capital`/`contract_sale`/`hedge_futures`.

## NEW — CH-18 — Low: force-majeure relief books a fictional delivery

**Intent:** `lat.md/marketing-channels.md#Forward contracts and collections` describes force majeure / ACT_OF_GOD relief with evidence; relief should be distinguishable from performance.

**Current reality:** a granted claim writes `status:'settled'`, `deliveredQuantity = contract.quantity`, `grossDeliveredQuantity = contract.quantity`, `settlementCents: 0` (`src/farmbench/tools/registry/advanced-systems.ts:1193-1202`). This is the only shape accepted by the invariant (`status==='settled' ⇒ deliveredQuantity===quantity`, `src/farmbench/engine/state/invariants.ts:1121-1125`), so it is state-valid and ticks cleanly (probe FM), but downstream readers of `deliveredQuantity` will count undelivered bushels as delivered, and no reputation or ledger entry records the relief.

**Fix:** add a `relieved` status accepted by `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:1088-1135`) and write it from `claim_force_majeure`; alternatively post a zero-value relief ledger entry and a `FORCE_MAJEURE_RELIEF` reputation note so the books separate excused non-delivery from performance.

---

## CH-16 — High (design): FIXED? No — still-open — profitability / calibration

**Evidence:** root `README.md:3-9` says the shipped driver is not reliably profitable and crop quality/yield are partial; `lat.md/validity-evidence.md#Baselines` records the reference year with no profitability floor; `docs/reference/scripted-year-baseline.json` shows seed 1 `profitCents:-5,634,594`, seed 2 `-5,100,325`, seed 3 `-4,928,778` (opening NAV 26,586,000 each). `scripts/check-reference-year.ts` verifies opening/terminal NAVs, profit and lot counts but does not enforce a floor because the economics do not clear one.

**Fix status:** still-open; needs external agronomic/economic data and a product decision on a profitability floor in `scripts/check-reference-year.ts`. No local constant change is defensible.

## CH-10 — Medium: still-open (partly fixed) — tech-tree visibility / shared market

**Fixed part:** `buildObservation` now publishes `coop`, `reputation` and `marketReport` views (`src/farmbench/engine/observe.ts:1113-1118`, `:1181`, `:1194`), and `get_profit_levers` advertises co-op/contract/hedge/negotiation/report levers (`src/farmbench/engine/profit-opportunities.ts:241-269`). Probe A/B/profit verified all of them.

**Open part:** `get_shared_market` returns nulls on seed 1 because the competitor arena is only created when `catalog.competitors` exists (`src/farmbench/runner/dispatcher.ts`, probe A: `sharedMarketId:null`, `competitorCount:0`).

**Fix:** supply a competitor catalog for standard runs, or document the empty shared market in `lat.md/events-markets.md#Supply shocks and competitors` and direct agents to competitor tools instead.

## CH-12 — Critical: FIXED — negotiated sale no longer mints cash

**v2 finding:** caller `fairPriceCents` set the reservation and `settle_negotiated_sale` sold at the resulting agreed price with no band; 1 bu worth 460¢ settled for 50,000¢.

**Current evidence:** `open_negotiation` resolves the fair base from `marketPrice(market, marketCrop(subjectId))` (`src/farmbench/tools/registry/advanced-systems.ts:287-303`), clamps a caller value to `MAX_NEGOTIATION_FAIR_PRICE_CENTS` (`:65`) and reports overrides in `ignoredArgs` (`:314-317`). `settle_negotiated_sale` rejects agreed prices outside `[0.5x, 2x]` of the engine mark (`src/farmbench/engine/negotiation.ts:52-69`; `advanced-systems.ts:512-527`) and ignores caller `priceCents` (`:528`, `:566`). Probe E2: fair 100,000 → resolved 460 and ignored; offer 1000 → `COUNTERED` (cannot force a high agreed price); offer 460 → `ACCEPTED` and settled +23,000 for 50 bu.

**Fix status:** fixed; keep the engine-mark binding, the band, and the mint regression.

## CH-13 — Critical: FIXED — HTA/basis/min-price are state-valid

**v2 finding:** those contract types were accepted by the tool but rejected by `assertStateInvariants`, so the next `end_phase` threw.

**Current evidence:** `signForwardContract` stores `type:'forward'` for the whole family and preserves the requested kind in `pricingVariant` (`src/farmbench/engine/marketing-contracts.ts:368-412`; reader `src/farmbench/engine/markets.ts:64`), so `src/farmbench/engine/state/invariants.ts:1045-1063` accepts them. `priceHtaContract` (`marketing-contracts.ts:420`) sets `htaPriced:true` on an HTA. Probe C2 signed `min_price`, `hta` and `basis`, priced the HTA, and ticked after each with `INV OK`.

**Fix status:** fixed; keep the `pricingVariant` seam and the sign→price→tick regression for every type.

## CH-14 — Critical: FIXED — force majeure is state-valid and state-derived

**v2 finding:** caller booleans granted relief and the write left `deliveredQuantity:0` with `status:'settled'`, so the next tick threw.

**Current evidence:** `claim_force_majeure` reads `state.forceMajeure` plus a recorded `SAFETY_INSPECTION_DONE` notice / `programsState` key (`src/farmbench/tools/registry/advanced-systems.ts:1166-1180`), ignores caller booleans (`:1163-1165`), denies when no filing exists (probe C: `CLAIM_DENIED` with three ignored args), and on grant writes `deliveredQuantity = quantity` with full settlement metrics (`:1193-1202`), satisfying `src/farmbench/engine/state/invariants.ts:1121-1125`. Probe FM granted relief and `end_phase` returned OK. See CH-18 for the accounting caveat.

**Fix status:** fixed; keep the state-derived evidence and the grant+tick regression.

## CH-4 — Critical: FIXED — losing futures close

**Current evidence:** voluntary close and Night liquidation share `futuresSettlementEntries` in `src/farmbench/engine/market-system.ts`, returning `cash = max(0, margin + P&L)`, a `marketing` debit for the loss and an `accounts_payable` credit for any loss beyond margin. v2 P5 recorded a −6,000¢ close with balanced ledger and clean invariants. Probe D2 verified flat close + margin return; the posting path is shared. Code-verified, not re-crossed at a loss in v3.

**Fix status:** fixed; keep long/short × profit/loss/flat regressions.

## CH-5 — Critical: FIXED — Night forced liquidation

**Current evidence:** `enforceFuturesMaintenance` calls the same balanced helper; 4% maintenance floor at `src/farmbench/engine/markets.ts:49`. Code-verified; probe D2 did not cross the floor after the seeded path, so no `MARGIN_LIQUIDATION` notice was reproduced.

**Fix status:** fixed; add a dedicated night regression that forces the floor and asserts a notice plus `assertLedgerBalanced`.

## CH-1 — High: FIXED — capital calls leaked NAV

**Current evidence:** direct tool credits `equityCents` (`src/farmbench/tools/registry/finance.ts:1489`); Night settlement credits the same (`src/farmbench/engine/coop-system.ts:93`). NAV reads `coopEquityValueCents` at `src/farmbench/engine/scoring.ts:84`. Probe B: a 10,000¢ call reduced NAV by 1,500¢ (15% haircut), not 10,000¢; scheduled call 11,000 reduced NAV by 1,650¢ plus night costs.

**Fix status:** fixed; keep the `NAV_after = NAV_before − round(callCents × 0.15)` regressions.

## CH-6 — High: FIXED — negotiated sale posts cash

**Current evidence:** `settle_negotiated_sale` (`src/farmbench/tools/registry/advanced-systems.ts:452`) requires an accepted `output` session and a real lot, sells at the agreed price through `sellSpotLot` (`:529-540`), ignores caller `priceCents` (`:566`), marks the session settled (`:551-555`) and records reputation (`:541-545`). Probe E2: cash +23,000, caller price 999,999 ignored, session settled.

**Fix status:** fixed (price bound is CH-12, now closed).

## CH-7 — High: FIXED — reputation multipliers are live

**Current evidence:** `counterpartyReputationMultipliers` (`src/farmbench/engine/reputation.ts:103`) is consumed in forward settlement (`src/farmbench/engine/marketing-contracts.ts`), `reputationTermsMultiplier` (`:67`) softens the shortfall adder, and `recordSaleReputation` (`:154`) fires on clean delivery and negotiated sales. `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:778`) is now called by `sell_spot` (`src/farmbench/tools/registry/markets.ts:203`), closing the v2 spot-channel residual. Probe-profit: score 90 turned a 481¢ forward into 500¢/bu and moved 90→91.

**Fix status:** fixed for forward, negotiated and spot paths; direct/specialty channels remain unwired (document).

## CH-2 — Medium: FIXED — failure write-down

**Current evidence:** `record_coop_failure` writes `coop_failure:<year>` (`src/farmbench/tools/registry/finance.ts:1660`); `writeDownCoopFailure` (`src/farmbench/engine/coop-system.ts:114-181`) clears the `coop_equity` ledger asset and zeroes `equityCents`. Probe B: equity 121,000→0, ledger 121,000→0, `COOP_FAILURE` notice.

**Fix status:** fixed; keep regression.

## CH-3 — Medium: FIXED — scheduled capital calls

**Current evidence:** `schedule_coop_capital_call` (`finance.ts:1577`) creates the `COOP_CAPITAL_CALL_KIND` item (`coop-system.ts:21`), `settleDueCoopCapitalCalls` consumes it at Night (`:45-111`), and the kind appears in the obligations horizon (`src/farmbench/engine/finance/obligations-night.ts`). Probe B confirmed creation, settlement and notice. Advisory: no Night affordability re-check (`coop-system.ts:60-78`).

**Fix status:** fixed; add the affordability guard proposed in stage 2.

## CH-9 — Medium: FIXED — roll/cancel/limit orders/force majeure

**Current evidence:** `roll_forward_contract` (`advanced-systems.ts:861`) and `cancel_forward_contract` (`:1000`) call the calculators (`marketing-contracts.ts:952`, `:999`) and post real ledger entries; probe C rolled (fee 40¢) and cancelled (net +60¢) cleanly. `place_limit_order` (`markets.ts:765`) honestly reports `fillSimulated:false`, `cashEffectCents:0`. Force majeure is now state-valid (CH-14).

**Fix status:** fixed; CH-18 is a new accounting caveat, not a regression.

## CH-8 — Medium: FIXED — market-report timing

**Current evidence:** the dispatcher seeds `marketRhythm: { appliedReports: [] }` in session state (`src/farmbench/runner/dispatcher.ts:370`), so `advanceMarketRhythmNight` (`src/farmbench/engine/market-rhythm.ts:78`) always has a seam. Probe A: `marketRhythm:true` on day 1 and `get_observation` `marketReport:{enabled:true, appliedReports:0}`. `manage_markets` still exposes `calendar` (days 90/190/210/250) and `bid` (`market-rhythm.ts:12`, `:132`).

**Fix status:** fixed; the opt-in tool remains for explicit control but is not required.

## CH-6b — Low: FIXED — hidden fair-price requirement

**Current evidence:** resolved `fairPriceCents` and `runSeed` are persisted on the session (`src/farmbench/engine/negotiation.ts:46-50`, `:214-215`) and reused by `make_negotiation_offer` (`advanced-systems.ts:394-395`; `negotiation.ts:286-289`). Probe E opened and offered without caller `fairPriceCents` successfully.

## CH-7b — Low: FIXED — hardcoded counter seed

**Current evidence:** `submitNegotiationOffer` uses `persisted.runSeed ?? 'negotiation'` (`negotiation.ts:285`) for both the reservation fallback and `counterQuoteForRound` (`:293`, `:336`). Probe E2 stored `runSeed:'1'`.

## CH-15 — Low: FIXED — option maintenance margin

**Current evidence:** `optionMarginCallCents` (`src/farmbench/engine/options.ts:307`) is called by the Night options lifecycle (`src/farmbench/engine/financial-lifecycle.ts:157-188`), debiting `margin` and crediting `cash`, and raising position margin. Previously a dead helper.

## CH-11 — Info: FIXED (verified clean) — no duplicate registration/shadowing

**Evidence:** `advancedSystemsToolEntries` lists each tool once (`src/farmbench/tools/registry/advanced-systems.ts:1717-1738`); the registry name index throws on duplicates (`src/farmbench/tools/registry.ts`). All 27 target tools were present exactly once in probe A. No shadowing exists.

---

## Verification commands (no live provider)

```sh
/workspace/.tools/bun /tmp/opencode/probe-v3-coop-a.ts        # A orientation/registry
/workspace/.tools/bun /tmp/opencode/probe-v3-coop-b.ts        # B co-op join/call/schedule/failure/leave
/workspace/.tools/bun /tmp/opencode/probe-v3-coop-c.ts        # C forwards/roll/cancel/limit/invariants
/workspace/.tools/bun /tmp/opencode/probe-v3-coop-c2.ts       # C2 min_price/hta/price_hta/force-majeure grant
/workspace/.tools/bun /tmp/opencode/probe-v3-coop-fm.ts       # FM force-majeure clean grant+tick
/workspace/.tools/bun /tmp/opencode/probe-v3-coop-d2.ts       # D2 options/futures correct args
/workspace/.tools/bun /tmp/opencode/probe-v3-coop-e2.ts       # E2 negotiation band + mint guard
/workspace/.tools/bun /tmp/opencode/probe-v3-coop-profit.ts   # profit forward delivery + reputation + NAV
```

Probe files live under `/tmp/opencode/` (outside the repository). Injections (graded lot, reputation score, `forceMajeure` seam, `programsState` key) are disclosed in the stage docs and do not modify engine code.
