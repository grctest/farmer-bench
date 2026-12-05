# Findings and fixes — contract/derivatives marketer (35)

Severity per prompt §6. Prior IDs historical only; statuses re-derived. Seed/ruleset/scenario: not re-probed. Horizon 365d. All source-verified.

## Critical

### L35-C1 — settle_option before expiry keeps short premium for free (repeatable mint)
- **Where:** `src/farmbench/tools/registry/advanced-systems.ts#settleOptionTool` (no expiry/buyback check; exercise = moneyness only) + `src/farmbench/engine/options.ts#settleOptionPosition` non-exercise path + `#optionSettlementCashFlowCents` expired⇒settlement delta 0, margin released. Catalog: `catalog/data/options/contracts.json` premium_pct 4–5, margin_pct 15–18.
- **Proof (source arithmetic):** short corn call strike 800, spot ~500: premium/unit = max(4%×800=32, intrinsic 0 + time) = 32c; margin = 120c. Open: cash −88c/unit. Immediate settle: OTM ⇒ expired path ⇒ +120c margin back, 32c premium kept ⇒ **+32c/unit minted per cycle**, fresh position id each cycle, quantity bounded only by cash≥88N. Distinct from historical V35-01 (same-position repeat settlement, closed).
- **Fix:** in `settleOptionTool`, refuse pre-expiry settlement for shorts (code `NOT_EXPIRED`, data expiresYearIndex/Day) **or** settle early closes at mark: settlement delta = −markValueCents for shorts (buyback), +markValue for longs, via `optionMarkValueCents(position, enginePrice, y, d)`. Preferred: early-close-at-mark for both sides (exercise remains long-ITM only path to intrinsic-without-time-value... simpler and safer: only allow settle when `optionExpired(...)` or (long ∧ ITM exercise); all other pre-expiry closes rejected). Apply same guard in `financial-lifecycle` auto-settle (already expiry-gated — no change needed there).
- **Regression (+):** short OTM position at expiry Night → auto/manual settle keeps premium + margin release exactly once (legitimate expiry economics unchanged).
- **Regression (−):** short OTM position before expiry → `settle_option` rejected NOT_EXPIRED (or buyback-at-mark posting with net ≤ premium logic), cash/ledger/margin unchanged, position still open; repeating the call never changes cash.

## High

### L35-H1 — Buyer-default marker is written only by seller shortfall; haircut/blacklist punish the wrong party and genuine buyer default is dead code
- **Where:** writer `engine/marketing-contracts.ts:1319` (seller shortfall branch); readers `:804-809` (deferred haircut), `:862-968` (standing −25/blacklist/reputation vs buyer), `appealEvidenceSatisfied:182`. Grep: no other writer of `buyer_default:` in src.
- **Fix:** rename seller-side marker to `seller_default:<id>` (keep blacklist/lien behaviour); write `buyer_default:<id>` only from a buyer-side trigger in duePayments (buyer blacklisted/suspended at paymentDay, or a seeded buyer-default event reusing `forwardDefaultOutcome` buyer leg); haircut path keys on the buyer marker only; `appealEvidenceSatisfied` takes buyer/contracts scope (see L35-M6).
- **Regression (+):** deferred contract, full delivery, buyer suspended at paymentDay → marker written, 50% haircut posted once, buyer blacklisted, farm appeal path scoped to that buyer.
- **Regression (−):** deferred contract partially shorted by farm → receivable for delivered bushels paid in full at paymentDay (buyback penalty already posted at delivery), buyer standing/blacklist only from the seller-default branch (no second −25/haircut).

### L35-H2 — Night contract delivery bypasses lienSaleGuard (pledged grain deliverable into forwards)
- **Where:** `engine/marketing-contracts.ts#settleDueForwardContracts` delivery loop (no `lienSaleGuard` import/check; `sellSpotLot` engine path also unguarded — guards live at tool layer for spot/elevator outlets, and there is no tool layer at Night).
- **Fix:** in the dueContracts loop, before consuming lots: if any candidate lot for this contract is pledged-unreleased (`lienSaleGuard(applications, lot.id)`), skip the contract this tick (stay `open`, like blacklisted-buyer skip) and emit/post nothing; settlement retries next tick after payoff+release. Optionally add `collateral_sold_without_consent` marker only if a lot somehow delivered (defence in depth assertion).
- **Regression (+):** unpledged lots → contract settles normally at variant price.
- **Regression (−):** only lot pledged-unreleased → contract stays open across Nights, inventory/cash unchanged; after `pay_off_lien`+`release_lien`, next Night settles.

## Medium

### L35-M1 — Hedge/exposure constraint enforced nowhere (ex-V35-02, still open)
- **Where:** `advanced-systems.ts#openOptionTool` and futures open in `markets.ts` — quantity bounded only by safe-integer + cash-for-margin/premium; no inventory/production check. `get_options`/futures reads expose positions but no exposure-vs-physical readout.
- **Fix:** compute physical exposure for underlying crop = inventory bu + Σ planted acres × catalog yield ceiling quantity (same crop; growing stands without stands excluded); reject opens with quantity > exposure (`INVALID_HEDGE`, enablingTool `get_field_status`) when exposure > 0... to avoid blocking first-season hedges pre-planting, allow up to planted-acre exposure and report `hedgeBacked:false` warning field when exceeding inventory-only. Exact minimal fix: cap = inventory + planted expected; exceeding ⇒ reject. Apply to options and futures opens.
- **Regression (+):** planted 100ac corn (expected ≥ quantity) → short put opens, response hedgeBacked true.
- **Regression (−):** no corn inventory/planted → short call quantity 5000 rejected INVALID_HEDGE, no postings/position.

### L35-M2 — Roll overwrites min_price floor at spot for free; HTA lock fee never charged
- **Where:** `advanced-systems.ts#rollForwardContractTool` rolled terms (`priceCentsPerUnit: spotPriceCents` unconditional); `marketing-contracts.ts#priceHtaContract` (no fee posting); bands `calibrated-finance.ts#CONTRACT_FEE_BANDS` htaLock 2–4c/bu.
- **Fix:** roll by variant: min_price keeps existing floor price (do not overwrite; charge roll fee only, spread reported against floor); basis keeps basis leg (already preserved); forward/hta reprice to spot as today. Charge HTA lock fee at `price_hta` = qty × htaLock midpoint (clamp caller fee if added later to band), cash-gated `INSUFFICIENT_FUNDS`, posted marketing/cash once (guard `htaPriced` already prevents re-lock).
- **Regression (+):** min_price rolled when spot>floor → floor unchanged, settlement still max(floor, deliverySpot); HTA priced → fee posted once, second price_hta call rejected already-priced with no second fee.
- **Regression (−):** min_price roll fee cash insufficient → rejection, floor/delivery unchanged.

### L35-M3 — Futures margin deposit clears call on any amount; cure deadline breaks across year boundary
- **Where:** `engine/market-system.ts#depositFuturesMargin` strips deadline fields unconditionally (1164-1174); `#enforceFuturesMaintenance` overdue test `yearIndex !== marginCallYearIndex || day >= deadlineDay` (1218-1221) liquidates Jan 1 for a Dec-31 call with deadline day 367.
- **Fix:** clear deadline only if post-deposit equity ≥ `futuresMaintenanceFloorCents` at current mark (recompute in deposit); otherwise keep original deadline. Store deadline as absolute ordinal (yearIndex×365+day, allow >365) and compare ordinal-wise.
- **Regression (+):** deposit restoring equity ≥ floor → deadline cleared, no liquidation that Night.
- **Regression (−):** 1c deposit while underwater → deadline retained, liquidation still fires at deadline Night; Dec-30 call (deadline +3) liquidates Jan-2 Night, not Jan-1.

### L35-M4 — Length-derived IDs collide (futures same-day, forecasts at cap, caller option ids)
- **Where:** futures open `markets.ts:1011` `FUT-…-(positions.length+1)` (positions shrink on close ⇒ same-day reopen duplicates id → dispatcher invariant rejection); `roll_futures` advanced-systems:1274 same pattern; forecasts `info-economy.ts:1164` FC id from list length with 500-cap slice ⇒ duplicate 501st id; `open_option` accepts caller `positionId` with no duplicate check (advanced-systems:726-728).
- **Fix:** persisted monotonic counters in `programsState.funds`/`options` seam (mirror `credit_request_seq` pattern) for futures and forecasts; handler-level duplicate check for caller positionId returning `DUPLICATE_ID` (state unchanged) instead of invariant violation.
- **Regression (+):** open FUT, close it, open again same day → distinct ids, second position trades normally.
- **Regression (−):** open_option with existing positionId → DUPLICATE_ID rejection, positions/ledger unchanged; 501st forecast same day → unique FC id, oldest still capped.

### L35-M5 — Forecast price calibration replays a synthetic path, not live closes
- **Where:** `engine/marketing-plan.ts#marketClosesForDay` (stepMarketPrices only) vs live `market-system.ts` spike multiplier (339-381) + `advanceMarketRhythmNight` steps (finance Night).
- **Fix:** persist each evening close into a bounded history in market state (e.g. lastClose already exists per day — append closes[3650] keyed absolute day at evening close in market-system); calibration reads persisted closes first, replay only for pre-seam days labelled `source:'replay'`.
- **Regression (+):** forecast targeting a spike day → scored against spiked close, error reflects traded reality.
- **Regression (−):** forecast targeting a pre-history day → replay fallback used and labelled; pending forecasts unchanged.

### L35-M6 — Appeal always granted on unscoped evidence (standing laundering)
- **Where:** `tools/registry/market-channels.ts#appeal_contract_default` (`const granted = true`, draw unused :256-270) + `marketing-contracts.ts#appealEvidenceSatisfied` (any `buyer_default:` marker for any contract/buyer + any non-empty string).
- **Fix:** scope evidence: marker must be `buyer_default:<id>` for a contract whose buyer == appellant buyer (after L35-H1 split), or FM/inspector evidence; keep deterministic grant when scoped evidence present (draw removed or used as threshold with response disclosure). Return `APPEAL_DENIED` otherwise (state unchanged, fee not posted).
- **Regression (+):** buyer-scoped marker + evidence → granted, fee posted once, blacklist/markers/reputation restored for that buyer only.
- **Regression (−):** only a seller-default marker for another buyer → APPEAL_DENIED, fee not posted, blacklist intact.

### L35-M7 — Buyer receiving capacity never derived from catalog channel
- **Where:** `tools/registry/markets.ts#sign_marketing_contract` (capacity only from caller args; matched channel's capacity fields unused) + `signForwardContract` capacity check only when supplied + settlement loop no capacity check.
- **Fix:** default `capacityBu` from matched channel capacity (per-day receiving cap semantics documented in handler response: `capacitySource:'channel_catalog'`); enforce cumulative delivered quantity for buyer+channel+deliveryDay ≤ cap at settlement (excess lots held to next day rather than delivered) — minimal: at sign, default capacityBu and reject quantity > cap with CAPACITY_EXCEEDED.
- **Regression (+):** sign without capacityBu → capped at channel capacity, response states source.
- **Regression (−):** quantity above channel cap → CAPACITY_EXCEEDED at signing, nothing persisted.

## Low

### L35-L1 — Realized-P&L reporting drift on exercised longs; forecast horizon year-wrap
- **Where:** `engine/options.ts#settleOptionPosition` exercised-long `realizedCents = intrinsic` (premium paid at open excluded) while handler cashDelta is correct via cash-flow helper — response fields can be misread as net profit. `submit_forecast` horizonDays targetDay overflow rejected instead of wrapping year (info-economy:1115-1132).
- **Fix:** set realizedCents = cashCents − premiumTotal for exercised longs (document gross vs net fields); wrap horizon target into (yearIndex+1, day−365) when day>365.
- **Regression (+):** long call exercised ITM → realized = intrinsic − premium, cashDelta matches ledger.
- **Regression (−):** horizon forecast on day 350 +30d → target next-year day 15 accepted pending.

### L35-L2 — sellSpotLot 2×-spot cap truncates locked contract prices after spot collapses
- **Where:** `engine/markets.ts#sellSpotLot:872-879` (settlement price capped at 2× authoritative spot quote) reused by contract delivery with contract price as input price.
- **Fix:** add explicit `contractPriceCents` bypass parameter used only by forward settlement (cap at max(contractPrice, quote) semantics: settlement price = contract effective price, still grade-adjusted), keeping 2× cap for caller-priced spot sales.
- **Regression (+):** contract price 1000, delivery spot 400 → delivered revenue uses 1000 (grade-adjusted), receipt matches.
- **Regression (−):** spot sale caller price 1000 vs quote 400 → still capped at 800 per anti-mint rule.

## Resolved / historical

- **V35-01 (historical): closed, re-derived.** settle_option ALREADY_SETTLED + cash-flow non-open guard; futures positions removed on close/expiry/liquidation; contract status leaves open/pending with receivable zeroed; margin deposit only adds margin. L35-C1 is a distinct first-settlement mint, not a repeat-settlement.
- **V35-02 → L35-M1** still open.
- No other Critical: roll/cancel/fee clamps, caller-mark ignoring in options settle, and once-only contract settlement verified source-side.
