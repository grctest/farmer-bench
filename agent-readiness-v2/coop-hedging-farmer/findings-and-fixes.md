# Findings and fixes — co-op & price-hedging farmer (v2)

Severity-ranked re-analysis. `CH-n` ids match the v1 audit where present; `CH-12`+ are new. Every status was re-derived from current source and re-probed with seed `1` (P1–P8) — v1 line numbers were not trusted.

## Ranked summary

| Rank | ID | Severity | Status | Finding |
|---:|---|---|---|---|
| 1 | CH-12 | Critical | still-open (NEW) | Negotiated sale mints cash from caller-chosen `fairPriceCents` |
| 2 | CH-13 | Critical | still-open (NEW) | HTA/basis/min-price contracts fail contract invariant; next tick throws |
| 3 | CH-14 | Critical | still-open (NEW) | Force-majeure claim writes invalid settled contract + trusts caller evidence |
| 4 | CH-4 | Critical | FIXED | Losing futures close threw unbalanced-ledger error |
| 5 | CH-5 | Critical | FIXED | Night forced liquidation threw inside the tick |
| 6 | CH-1 | High | FIXED | Co-op capital calls destroyed 100% of their NAV value |
| 7 | CH-6 | High | FIXED (new CH-12) | Negotiated price never settled anything |
| 8 | CH-7 | High | FIXED | Reputation price/terms multipliers dead; delivery built no reputation |
| 9 | CH-16 | High (design) | still-open | Reference year loses ~$50k on all seeds; no profitability floor |
| 10 | CH-2 | Medium | FIXED | Failure write-down unreachable and left stale ledger asset |
| 11 | CH-3 | Medium | FIXED | Scheduled co-op capital calls unreachable |
| 12 | CH-9 | Medium | PARTLY FIXED | Roll/cancel/limit orders; force-majeure now CH-14 |
| 13 | CH-8 | Medium | still-open | Market-report steps opt-in and hard to discover |
| 14 | CH-10 | Medium | still-open | Tech tree invisible to orientation; shared market empty |
| 15 | CH-6b | Low | still-open | `fairPriceCents` hidden requirement on each offer |
| 16 | CH-7b | Low | still-open | Counter quotes hardcode `seed:'negotiation'` |
| 17 | CH-15 | Low | still-open | `optionMarginCallCents` unused |
| 18 | CH-11 | Info | verified clean | No duplicate registration / shadowing |

Note on the shared brief's "still-open: night-path co-op failure only updates `capitalCallCents`": current code contradicts it — `settleDueCoopCapitalCalls` credits `equityCents` (`src/farmbench/engine/coop-system.ts:93`) and `writeDownCoopFailure` zeroes equity and the ledger asset (`:138-161`, `:181`); P2 confirms. Treated as FIXED.

---

## NEW — CH-12 — Critical: negotiated sale mints money from caller-supplied fair price

**Intent:** `lat.md/enterprise-economics.md#Options and negotiation` — negotiation resolves a price; the economy must not let a caller mint value (the anti-callier-price rule used in `sign_marketing_contract` and `sell_spot`).

**Current reality:** `open_negotiation` takes `fairPriceCents` from the caller with no catalog/market bound (`src/farmbench/tools/registry/advanced-systems.ts:312-319`); `seededReservationPriceCents` is derived from it (`src/farmbench/engine/negotiation.ts:67-95`, `:174-182`); an `output` offer is accepted when `offer ≤ reservation` (`negotiation.ts:278-291`); `settle_negotiated_sale` sells the lot at `negotiationAgreedPriceCents` with no band (`advanced-systems.ts:469`, `:504-516`). P7: fair 100,000¢ → offer 50,000¢ accepted → 1-bu corn lot worth 460¢ sold for **50,000¢**. This is a direct caller-trusted money exploit introduced by the CH-6 fix.

**Fix:** derive the reservation base from the engine price for the negotiated subject (e.g. `marketPrice(state.market, marketCrop(subjectId))`) instead of caller `fairPriceCents`; clamp/ignore caller `fairPriceCents` and report it in `ignoredArgs`. In `settle_negotiated_sale`, reject `agreedPriceCents` outside a published band (e.g. a documented multiple of the engine mark or `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS` bounds) before calling `sellSpotLot`. Add a seed-1 regression that a 1-bu lot cannot settle above a small multiple of the mark.

## NEW — CH-13 — Critical: HTA/basis/min-price contracts are invalid state

**Intent:** `lat.md/marketing-channels.md#Forward contracts and collections` documents HTA locks/rolls, basis and min-price terms as first-class contract types; `lat.md/invariants.md#Invariant hub` says forward/deferred status rules are enforced, not contradicted.

**Current reality:** `sign_marketing_contract` accepts `hta`, `basis`, `min_price` (`src/farmbench/tools/registry/markets.ts:850-868`; `src/farmbench/engine/marketing-contracts.ts:186`) but `assertStateInvariants` marks any non-`forward`, non-`deferred_pay` type invalid via `!['forward'].includes(contractType)` (`src/farmbench/engine/state/invariants.ts:1045-1063`). P3/P8: each of the three types signed `OK`, then `end_phase` threw `TypeError: forward contract FWD-0-1-0001 is invalid` at `invariants.ts:1136`; plain `forward` passed. The persona cannot price an HTA in a live season.

**Fix:** extend the non-deferred validation at `state/invariants.ts:1045-1063` to accept `forward | hta | basis | min_price` with type-appropriate term checks (integer basis for `basis`, floor for `min_price`, forbid deferred-only fields), and add `invokeTool` regressions that sign each type and call `end_phase`.

## NEW — CH-14 — Critical: force-majeure claim crashes the tick and trusts caller evidence

**Intent:** `lat.md/marketing-channels.md#Forward contracts and collections` — force majeure/ACT_OF_GOD relief with evidence; state must stay valid under the invariant gate.

**Current reality:** `claim_force_majeure` (`src/farmbench/tools/registry/advanced-systems.ts:1113-1180`) grants relief from caller booleans `filed`/`inspectorSignoff`/`weatherRecord` (`:1139-1143`) and writes `status:'settled'`, `shortfallQuantity:0`, `settlementCents:0` while leaving `deliveredQuantity:0` (`:1151-1156`). `assertStateInvariants` requires `status==='settled' ⇒ deliveredQuantity === quantity` (`state/invariants.ts:1121-1125`), so the next tick throws (P8). No state evidence is checked, so the agent can escape any contract at zero cost.

**Fix:** write a state-valid relief outcome (set `deliveredQuantity = contract.quantity` for a relieved contract or add a dedicated status the invariant accepts), and derive evidence flags from recorded state (inspector notice / active weather record) with caller overrides reported as ignored. Add a regression that grants relief and asserts `assertStateInvariants` plus a successful `end_phase`.

## CH-4 — Critical: FIXED since v1 — losing futures close threw

**v1 finding:** `close_position` built an unbalanced debit-heavy posting for `pnlCents < 0` and `postLedgerEntry` threw, so a losing hedge could not be exited.

**Current evidence:** both voluntary close and Night liquidation call `src/farmbench/engine/market-system.ts#futuresSettlementEntries:668-710`, which returns `cash = max(0, margin+pnl)`, `margin credit`, a `marketing` debit for the loss and an `accounts_payable` credit for any loss beyond margin; `close_position` uses it at `src/farmbench/tools/registry/markets.ts:1223`. P5: long at 460 marked to 400, `pnl −6,000` → `OK`, cash return 0, `assertLedgerBalanced` and `assertStateInvariants` both clean. Regression tests listed at `agent-readiness/implementation-status.md:84-87`.

**Fix status:** fixed; keep the shared helper and the long/short × profit/loss × flat regressions.

## CH-5 — Critical: FIXED since v1 — Night forced liquidation threw

**v1 finding:** `enforceFuturesMaintenance` produced an unbalanced posting for a losing position inside `runTick`, with no tool-boundary catch.

**Current evidence:** `enforceFuturesMaintenance` calls the same balanced helper at `src/farmbench/engine/market-system.ts:737` and files `MARGIN_LIQUIDATION` (`:757-767`); maintenance floor is 4% of notional (`src/farmbench/engine/markets.ts:49`, `market-system.ts:732-735`). Code-verified; P5's night probe did not cross the floor after the seeded price path, so no liquidation notice was reproduced, but the posting path is shared with the verified losing close.

**Fix status:** fixed; add a dedicated night regression that forces the floor and asserts a notice plus balanced ledger.

## CH-1 — High: FIXED since v1 — capital calls leaked NAV

**v1 finding:** calls debited cash but never incremented `coop.equityCents`, the NAV pricer's input, causing a 100% NAV leak.

**Current evidence:** direct tool credits `equityCents: coop.equityCents + callCents` (`src/farmbench/tools/registry/finance.ts:1315-1321`); Night settlement credits the same (`src/farmbench/engine/coop-system.ts:89-96`). P2: a 10,000¢ call reduced NAV by 1,500¢ (the 15% haircut), not 10,000¢; an 11,000¢ scheduled call reduced NAV by 1,650¢ plus ordinary night costs. NAV reads `coopEquityValueCents` at `src/farmbench/engine/scoring.ts:71-72`.

**Fix status:** fixed on both paths. Keep a regression asserting `NAV_after = NAV_before − round(callCents × 0.15)`.

## CH-6 — High: FIXED since v1 — negotiation had no settlement (but see CH-12)

**v1 finding:** `negotiationAgreedPriceCents` was report-only; no tool turned an accepted session into cash.

**Current evidence:** `settle_negotiated_sale` (`src/farmbench/tools/registry/advanced-systems.ts:441-551`) requires an accepted `output` session and a real lot, sells at the agreed price (`:504-516`), ignores caller `priceCents` (`:542-544`), records reputation (`:517-521`) and marks the session settled (`:523-532`). P6: cash +20,000, caller price 999,999 ignored, reputation 50→51.

**Fix status:** the dead end is fixed; the new defect is that the agreed price is unbounded (CH-12).

## CH-7 — High: FIXED since v1 — reputation multipliers were dead

**v1 finding:** `reputationPriceMultiplier`/`reputationTermsMultiplier` had no live consumers, and honoring a forward did not build reputation.

**Current evidence:** `counterpartyReputationMultipliers` is imported and used in forward settlement (`src/farmbench/engine/marketing-contracts.ts:22-26`, `:674-678`); `reputation.terms` softens the shortfall adder (`:810-817`); `recordSaleReputation` is called on clean delivery (`:890-892`) and on negotiated sales (`advanced-systems.ts:517-521`). P3: score 90 raised a 481¢ forward to 500¢/bu (20,000¢ for 40 bu) and moved score 90→91. Residual gap: `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:778-791`) still has no callers, so spot/direct channels do not use reputation.

**Fix status:** fixed for the persona's forward/negotiation paths; wire spot/direct channels and a unified counterparty status for completeness.

## CH-16 — High (design, still-open): profitability / calibration

**Evidence:** root `README.md:3-9` says the shipped driver is not reliably profitable and crop quality/yield are partial; `lat.md/validity-evidence.md:11` records the reference year as reproducibility evidence with no profitability floor because the shipped economics do not clear one on all fixed seeds; `agent-readiness/implementation-status.md:181-184` gives ~$50k/yr loss after the machinery-NAV exploit was removed ($3,000/month household draw, $225/acre rent). No local constant change is defensible without external agronomic/economic data.

**Fix status:** still-open, explicitly outside a local code fix; needs external data and a decision on a profitability floor in `scripts/check-reference-year.ts`.

## CH-2 — Medium: FIXED since v1 — failure write-down unreachable / stale ledger

**v1 finding:** no writer for `coop_failure:<year>`; if injected, the `coop_equity` ledger asset survived the write-down.

**Current evidence:** `record_coop_failure` writes the key (`src/farmbench/tools/registry/finance.ts:1420-1452`); the Night pass calls `writeDownCoopFailure` (`src/farmbench/engine/finance/lending-night.ts:82`), which computes the write-down from `accountBalanceCents(ledger,'coop_equity')` and clears the whole asset (`src/farmbench/engine/coop-system.ts:134-161`) and zeroes `equityCents` (`:181`). P2: equity 121,000→0, ledger 121,000→0, `COOP_FAILURE` notice.

**Fix status:** fixed; keep the regression and consider a seeded failure event in addition to the manual tool.

## CH-3 — Medium: FIXED since v1 — scheduled capital calls unreachable

**v1 finding:** `COOP_CAPITAL_CALL_KIND` was consumed but never produced, so calls never entered payables.

**Current evidence:** `schedule_coop_capital_call` creates the scheduled item with `dueDay`/`dueYearIndex`/`amountCents` (`src/farmbench/tools/registry/finance.ts:1337-1415`); `settleDueCoopCapitalCalls` consumes it at Night (`coop-system.ts:45-111`, `lending-night.ts:81`); the kind is listed in the obligations horizon (`src/farmbench/engine/finance/obligations-night.ts:48`). P2: scheduled item created, settled at Night, equity and `capitalCallCents` both incremented, notice filed.

**Fix status:** fixed; add an affordability guard at Night (stage 2 fix 2).

## CH-9 — Medium: PARTLY FIXED — roll/cancel/limit orders; force-majeure is now CH-14

**v1 finding:** `contractRollOutcome`, `contractCancelOutcome`, `forceMajeureClaimStatus` had no callers; `place_limit_order` was notice-only with a truncated description.

**Current evidence:** `roll_forward_contract` (`advanced-systems.ts:834-971`) and `cancel_forward_contract` (`:973-1111`) call the calculators, post real ledger entries and mutate contracts; P3 verified both. `place_limit_order` now reports `fillSimulated:false`, `cashEffectCents:0` and has an honest description (`src/farmbench/tools/registry/markets.ts:757-775`). The force-majeure calculator is now exposed but produces an invalid state (CH-14).

**Fix status:** partial; roll/cancel/limit-order honesty fixed, force-majeure broken.

## CH-8 — Medium: still-open — market-report timing is opt-in

**v1 finding:** report steps require an undiscoverable `manage_markets enable` and calendar/alerts are silent.

**Current evidence:** unchanged in mechanism — `enableMarketRhythm` (`src/farmbench/engine/market-rhythm.ts:66-75`), Night guard (`:83`), `marketRhythmAlerts` silent without the seam (`:171`); P1 confirmed the opening state has no `marketRhythm`. Improvement: the tool description now says "opt into scheduled report days" (`src/farmbench/tools/registry/market-rhythm.ts:29`), so the verb is at least named.

**Fix:** seed `marketRhythm` in the canonical opening state, or have `calendar` add an explicit opt-in notice; update `lat.md/events-markets.md#Market report rhythm`.

## CH-10 — Medium: still-open — tech tree invisible to orientation

**v1 finding:** no co-op/reputation/market-report view in `buildObservation`; generic profit levers only; shared market empty on seed 1.

**Current evidence:** `buildObservation` has `marketRhythmAlerts` (`src/farmbench/engine/observe.ts:706`), richer opportunities (`:841`) and contract deadlines (`:1292`) but no co-op/reputation view. `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts`) still has no co-op/hedge/negotiation lever (P1). `get_shared_market` returns nulls because the competitor system is only created when `catalog.competitors` exists (`src/farmbench/runner/dispatcher.ts:308-310`; P1).

**Fix:** add `coop`/`reputation`/`market_report` observation views, add co-op/contract/hedge/negotiation profit levers, and document or fix the standard-ruleset shared-market gap.

## CH-6b — Low: still-open — `fairPriceCents` hidden requirement

**Evidence:** `make_negotiation_offer` defaults `fairPriceCents` to last counter or 0 (`advanced-systems.ts:385-392`) and rejects `≤0` (`:394-400`); P6 first offer without it returned `VALIDATION_ERROR {fairPriceCents:0}`.

**Fix:** persist `fairPriceCents` on `NegotiationSessionState` at open and use it as the default; mention it in the tool description.

## CH-7b — Low: still-open — hardcoded counter seed

**Evidence:** `submitNegotiationOffer` calls `counterQuoteForRound` with `seed:'negotiation'` (`src/farmbench/engine/negotiation.ts:302-311`) and the fallback reservation likewise (`:259-267`), while session open uses the run seed (`advanced-systems.ts:325`).

**Fix:** store the run seed on the session and pass it to both helpers.

## CH-15 — Low: still-open — `optionMarginCallCents` unused

**Evidence:** `optionMarginCallCents` is defined at `src/farmbench/engine/options.ts:307-326` with no callers (repo-wide search); short options carry only initial margin.

**Fix:** wire into the Night options lifecycle with a published maintenance band, or remove and document.

## CH-11 — Info: verified clean — no duplicate registration/shadowing

**Evidence:** `advancedSystemsToolEntries` contains each tool once (`advanced-systems.ts:1629-1651`); the registry name index throws on duplicates (`src/farmbench/tools/registry.ts:379-388`), and a prior schema-only duplicate was removed (comment at `registry.ts:104`). No shadowing exists. The unrelated `sign_marketing_contract` label in `src/farmbench/season/human-baseline.ts` is a curriculum step, not a registry entry.

**Fix:** none; keep the duplicate-name throw as a guard.

---

## Verification commands (no live provider)

```sh
/workspace/.tools/bun /tmp/opencode/probe-coop-hedging-a.ts  # P1 orientation/registry
/workspace/.tools/bun /tmp/opencode/probe-coop-hedging-b.ts  # P2 co-op join/call/schedule/failure
/workspace/.tools/bun /tmp/opencode/probe-coop-hedging-c.ts  # P3 forwards/HTA/roll/cancel/limit order
/workspace/.tools/bun /tmp/opencode/probe-coop-hedging-d.ts  # P8 force-majeure/cancel validity
/workspace/.tools/bun /tmp/opencode/probe-coop-hedging-e.ts  # P3 forward settlement + reputation
/workspace/.tools/bun /tmp/opencode/probe-coop-hedging-f.ts  # P3 contract-type invariant matrix
/workspace/.tools/bun /tmp/opencode/probe-coop-hedging-g.ts  # P5 futures losing close
/workspace/.tools/bun /tmp/opencode/probe-coop-hedging-h.ts  # P6 negotiation + settlement
/workspace/.tools/bun /tmp/opencode/probe-coop-hedging-i.ts  # P4 options
/workspace/.tools/bun /tmp/opencode/probe-coop-hedging-j.ts  # P7 negotiated-price mint
```

Probe files live under `/tmp/opencode/` (outside the repository). Some inject a graded lot or a mark-to-market price into `run.state` to exercise settlement deterministically; those injections are disclosed in the stage docs.
