# Findings and fixes

Evidence basis for every finding: seed: none executed (source-only); rulesetId: `realism_v1`;
opening scenario: `standard`; horizon: 365 days / 1,460 ticks. No test suite, check chain, model
provider or dispatcher probe was run. Each claim is **source-verified** unless marked otherwise.

Severity rubric: Critical = core-loop blocker, state corruption, harness crash, or money mint;
High = advertised capability dead, materially misleading, economically exploitable, or major
compliance gap; Medium = partial mechanic, hidden state, or material agent friction; Low = localized
schema/document/helper drift.

---

## CDM-01 - Forward settlement writes contract state the invariant hub rejects

**Severity:** Critical · **Stage:** 2, 4, 7

**Evidence.** `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (line 832)
records gross deliveries and paid deliveries separately:
`grossDeliveredQuantity += quantity` (line 1308), `deliveredQuantity += sale.paidQuantity`
(line 1307), `scaleShrinkQuantity += sale.scaleShrinkQuantity` (line 1309). When the remaining
quantity is covered it rewrites `deliveredQuantity = contract.quantity - excusedQuantity`
(lines 1327-1329). `src/farmbench/engine/state/invariants.ts#assertMarket` then requires
`|grossDeliveredQuantity - deliveredQuantity - scaleShrinkQuantity| <= 1e-8` (lines 1810-1823),
requires a `settled` contract to have `deliveredQuantity === contract.quantity` (lines 1838-1842)
and requires every non-open contract to satisfy
`|deliveredQuantity + shortfallQuantity - contract.quantity| <= 1e-8` (lines 1846-1851).

Two cases break it, by source-derived arithmetic:

- **Scale shrink, full delivery.** gross = Q, shrink = S > 0, excused = 0, shortfall = 0. The
  rewrite sets delivered = Q. Then gross − delivered − shrink = −S ≠ 0 → invariant throws. A wet
  lot delivered against a forward is enough.
- **Moisture-excused bushels.** `moistureRejectedQuantity` accumulates (lines 1218-1225), excused =
  min(Q, rejected) and shortfall = 0. delivered = Q − excused. The `settled` branch and the final
  sum check both fail whenever excused > 0. With a partial delivery and shrink, shortfall > 0 and
  the final sum check fails by shrink + excused.

**Why it matters.** The invalid state is written during a morning/afternoon market-system pass;
`assertStateInvariants` runs at Night close (`src/farmbench/engine/tick.ts#runTick` lines 116-117,
`src/farmbench/engine/facade.ts` line 331) and throws, failing the attempt as a harness error. The
advertised elevator shrink and moisture-spec features therefore crash the run.

**Fix.** Make the contract book internally consistent in
`src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`: keep
`deliveredQuantity` as the paid quantity (`sale.paidQuantity`) and set
`shortfallQuantity = max(0, contract.quantity - grossDeliveredQuantity)` without subtracting
excused moisture (or add an explicit `excusedQuantity` field), and relax/redefine the invariant in
`src/farmbench/engine/state/invariants.ts#assertMarket` so the identity is
`grossDelivered = delivered + shrink` and `delivered + shortfall + excused = quantity`. Prefer one
reconciliation helper shared by the writer and the invariant.

**Regression scenarios.**
- *Positive:* seed fixed; sign a 1,000 bu corn forward; deliver a 1,000 bu lot at 18% moisture through the drying gate; end the day. Expect a receipt with gross 1,000, paid < 1,000, shrink > 0, shortfall 0, status `settled`, and `assertStateInvariants` passes at Night.
- *Negative:* same but dry grain at or below the gate; expect shrink 0 and unchanged settlement totals. Also: a contract with a moisture spec and a wetter lot must produce a structured excusal (or shortfall), never an invalid state.

---

## CDM-02 - `sign_marketing_contract` provider schema cannot express a contract

**Severity:** Critical · **Stage:** 2, 6

**Evidence.** Provider-facing schemas come from
`src/farmbench/tools/registry.ts#fallbackInputSchema` (line 435), which narrows
`fallbackArgKeysFor` through `mutationToolArgKeys` (lines 392-413) using words in the tool
description. `src/farmbench/tools/input-schema-fallbacks.ts#MARKETING_CONTRACT_HANDLER_ARG_KEYS`
(line 259) contributes only `signalRef` for `sign_marketing_contract`. The generated raw table in
`src/farmbench/tools/input-schema-fallbacks.json` lists `buyer`, `quantity`, `qty`, `type`,
`paymentDay`, `maxMoisturePct` and `capacityBu`, but the exported schema (projected from
`exportToolSchemas()`) contains none of them; it keeps `crop`, `unit`, `delivery_day`,
`delivery_slot`, `basisCentsPerUnit`, `floorPriceCentsPerUnit`, `contract_id`, `feeCentsPerUnit`
and `signalRef`. `fallbackInputSchema` is `additionalProperties: false` (line 457). The handler
reads `buyer`/`buyerId` and `quantity`/`qty` (`src/farmbench/tools/registry/markets.ts` lines
459, 598); with neither, it returns `VALIDATION_ERROR` from `signForwardContract` (quantity 0,
empty buyer). Dispatch validation is broader (`validationSchemaFor(domain, true)` over
`VALIDATION_ARG_KEYS`, registry.ts lines 260-279, 876-904), so direct/scripted callers work while a
schema-conforming provider cannot.

The same narrowing family affects other marketing tools: `submit_forecast` loses `variable` and
`value`; `price_hta` loses `signalRef` (the HTA advice rail is unusable from the provider surface);
`manage_markets` loses `crop`/`cropId` (bid-by-crop unusable); `record_marketing_plan` loses
`notes`; `get_forecast_calibration` loses `includeErrors`.

**Fix.** In `src/farmbench/tools/registry.ts#mutationToolArgKeys`, keep every key that the handler
surface actually reads (`handlerArgSurfaceFor(name, { strict: true })`) instead of filtering by
description words; or extend the per-tool handler maps in
`src/farmbench/tools/input-schema-fallbacks.ts` (the `MARKETING_CONTRACT_HANDLER_ARG_KEYS` pattern)
with every read key for `sign_marketing_contract`, `price_hta`, `manage_markets`,
`submit_forecast`, `record_marketing_plan` and `get_forecast_calibration`. Add a parity assertion
that `fallbackInputSchema(tool)` properties are a superset of the strict handler surface for these
tools.

**Regression scenarios.**
- *Positive:* the exported schema for `sign_marketing_contract` contains `buyer`, `quantity`, `type`, `deliveryDay`, `paymentDay` (for deferred), `basisCentsPerUnit`, `floorPriceCentsPerUnit`, `maxMoisturePct` and `capacityBu`; a call using only schema keys signs a forward and returns `OK`.
- *Negative:* an unknown key (`priceCents`) is still rejected by the boundary (`VALIDATION_ERROR`), and `submit_forecast` without `variable` still fails with a named path.

---

## CDM-03 - Cancel and force-majeure tools can never commit

**Severity:** High · **Stage:** 3

**Evidence.** `src/farmbench/tools/registry/advanced-systems.ts#cancelForwardContractTool`
(line 1779) rewrites the contract with
`src/farmbench/engine/marketing-plan.ts#cancelledForwardTerms` (line 729), i.e.
`excusedContractTerms(contract, 'cancelled')` (line 697), status `cancelled`.
`#claimForceMajeureTool` (line 1950) uses `relievedForwardTerms` (line 724), status `relieved`.
`src/farmbench/engine/state/invariants.ts#assertMarket` accepts only
`open|pending_payment|settled|defaulted` (line 1805). `src/farmbench/runner/dispatcher.ts`
line 1620 calls `assertStateInvariants(nextState)` after every non-read handler and converts the
throw into `VALIDATION_ERROR` (`INVARIANT_VIOLATION`). `src/farmbench/engine/info-state.ts`
publishes `EXCUSED_CONTRACT_STATUSES` and `isRelievedOrCancelledStatus` with a comment saying the
invariant hub uses the predicate (lines 151-167), but no invariant module imports it.

**Why it matters.** The only two recovery paths for a locked contract are dead. `get_contract_terms`
advertises them as enabling tools, and `get_upcoming_obligations` names `appeal_contract_default`
for defaults.

**Fix.** In `src/farmbench/engine/state/invariants.ts#assertMarket`, treat
`isRelievedOrCancelledStatus(contract.status)` as an excused branch that requires
`deliveredQuantity = shortfallQuantity = 0`, `receivableCents = 0` and a null settlement (as
`excusedContractTerms` writes), and keep the delivery checks for the four delivery statuses. Also
widen `ForwardMarketingContractStatus` in `src/farmbench/engine/markets.ts` (line 255) to include `relieved|cancelled` instead of casting through `unknown`. The relieved reconciliation in
`settleDueForwardContracts` must not flip the contract to `settled` (which would demand
`deliveredQuantity === quantity`); keep the excused status and stamp the reconciliation on it.

**Regression scenarios.**
- *Positive:* sign a forward, then `cancel_forward_contract` with enough cash; expect `OK`, status `cancelled`, one balanced spread/fee posting, and a Night-close invariant pass. Sign another, file force majeure on a non-trafficable field, `claim_force_majeure`; expect `OK`, status `relieved`, and the reconciliation fee at delivery.
- *Negative:* cancel or claim a settled contract; expect `PRECONDITION_FAILED` and no state change; claim with no filed force-majeure record; expect `CLAIM_DENIED` and the contract still `open`.

---

## CDM-04 - Seller shortfall is recorded as a buyer default

**Severity:** High · **Stage:** 2, 4, 7

**Evidence.** `src/farmbench/engine/marketing-contracts.ts#buyerDefaultKey` (line 151) documents an applications key "marking a buyer default on one deferred-pay contract". The only writer is the seller-shortfall branch of `settleDueForwardContracts` (lines 1367-1377). That branch also docks the buyer's `counterpartyStanding` by 25 and calls
`src/farmbench/engine/reputation.ts#recordDefaultReputation` (line 262) with `contract.buyer`, which increments the buyer's `defaults` and lowers the buyer's score by 25/30. Later, the deferred-payment branch (lines 878-935) reads the same marker as a buyer default: it pays only 50% of the farm's receivable (`BUYER_DEFAULT_HAIRCUT_PCT`, line 148), blacklists the buyer (lines 979-983), docks standing another 25, and emits `BUYER_DEFAULT`/`BUYER_DEFAULT_WRITE_OFF`.

**Why it matters.** The farm's own under-delivery causes (a) a 50% loss of its own receivable, (b) a blacklist that blocks future contracts with that buyer (`signForwardContract` lines 486-498), and (c) a reputation hit against an innocent counterparty that the appeal tool then "restores". It misattributes the default, compounds the penalty, and contradicts the documented claim in `lat.md/marketing-channels.md` that no workflow writes the marker.

**Fix.** In `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`, use a distinct key for seller shortfall (e.g. `seller_shortfall:<contractId>`) and never write `buyerDefaultKey` there; keep `buyerDefaultKey` for a real buyer-nonpayment event. Move the seller's relationship consequence to the farm-side record (or a clearly named `sellerDefaultKey`), and make `appealContractDefault`/`clearBuyerDefaultMarkers` operate only on buyer markers.

**Regression scenarios.**
- *Positive:* a seller shortfall on a deferred-pay contract books the buyback once, leaves the buyer's standing/reputation and the farm's receivable untouched, and the receivable is paid at 100%.
- *Negative:* a simulated buyer nonpayment (marker written by a buyer-default event) still produces the 50% haircut, blacklist, and an appealable notice.

---

## CDM-05 - Short-option maintenance margin shrinks as a short put goes in the money

**Severity:** High · **Stage:** 5

**Evidence.** `src/farmbench/engine/options.ts#optionMarginCallCents` (line 542) computes
`max(0, round(underlyingPriceCents × quantity × maintenancePct / 100) − marginCents)` for any short.
`src/farmbench/engine/market-system.ts#postOptionMarginCalls` (line 2135) posts that amount;
`src/farmbench/tools/registry/advanced-systems.ts#get_options` (lines 240-287) publishes the same
`maintenanceRequiredCents` and `marginCallCents`. There is no kind distinction.

**Why it matters.** For a short put, the liability is `max(0, strike − underlying) × quantity`.
As the underlying falls, the liability rises while required margin falls. Source-derived example:
strike 600c, quantity 5,000, posted margin 450,000c; at underlying 600c required = 600,000c (call
150,000c), at underlying 400c required = 400,000c (no call) while intrinsic liability is
1,000,000c. The risk readout and the margin engine both understate the loss exactly when it grows.

**Fix.** In `src/farmbench/engine/options.ts#optionMarginCallCents`, compute the requirement from
worst-case exposure per kind: for a short call `max(0, underlying − strike)` plus a premium/percent
buffer; for a short put `max(0, strike − underlying)` plus buffer; or a common
`max(strike, underlying) × quantity × maintenancePct`. Reuse it in `get_options` and in the Night
call. Add a short-put invariant that `marginCallCents` is monotone non-decreasing as the underlying
falls.

**Regression scenarios.**
- *Positive:* open a short put at strike 600 with underlying 600; move the mark to 400; expect a positive margin call and `get_options.marginCallCents` equal to the Night charge.
- *Negative:* a short call with a rising underlying still raises a call; a long option still reports zero call.

---

## CDM-06 - `maxMoisturePct` is an unbounded caller quality spec

**Severity:** Medium · **Stage:** 2

**Evidence.** `src/farmbench/tools/registry/markets.ts` passes `maxMoisturePct` through (lines
590-612); `src/farmbench/engine/marketing-contracts.ts#signForwardContract` accepts any finite
0..100 (lines 472-484) and stores it. At settlement, every matching lot above the spec increments
`moistureRejectedQuantity` (lines 1218-1225) and is excused from shortfall (lines 1318-1329). The
provider schema does not advertise the key, but the dispatch schema accepts it (it is in the
generated raw table).

**Why it matters.** With a 0% spec, any wet lot of the crop (which the agent can keep) excuses the
whole contract: it settles with no revenue, no buyback and no default - a free walk-away from a
locked price. (It also currently trips CDM-01.) The buyer would never agree to such a spec, so the
term should be engine-bounded.

**Fix.** In `signForwardContract`, bound `maxMoisturePct` to a catalog-derived range (for example
not below the elevator drying gate and not above the elevator severe-moisture gate from
`grainHandling`), reject out-of-band values with `VALIDATION_ERROR`, and make the excuse path
proportional (excuse only the rejected bushels and keep the shortfall for the rest).

**Regression scenarios.**
- *Positive:* a spec at the elevator drying gate excuses only bushels above that gate, and the remaining undelivered quantity still books a shortfall.
- *Negative:* `maxMoisturePct: 0` is rejected at signing; a dry lot is unaffected.

---

## CDM-07 - Contract-default appeal always grants and accepts unscoped evidence

**Severity:** Medium · **Stage:** 4

**Evidence.** `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default`
(lines 269-437) computes a seeded `draw` (lines 319-332) but sets `const granted = true`
(line 333); the draw is only returned as `reviewDraw`. `appealEvidenceSatisfied`
(`src/farmbench/engine/marketing-contracts.ts` lines 174-189) accepts *any* applications entry
starting `buyer_default:`, any `safety_inspection_done:` entry or notice, or a filed force majeure
whose `zeroTicks >= windowTicks`.

**Why it matters.** The random draw is dead code and the "review" is deterministic. Evidence from one contract or one buyer unlocks an appeal for a different buyer, and a safety inspection (unrelated to marketing) is accepted as default evidence.

**Fix.** In `appeal_contract_default`, use the draw (or remove it and state the deterministic rule) and scope `appealEvidenceSatisfied(state, evidence, buyer)` to markers belonging to that buyer's contracts (pass the contract ids from `state.market.contracts` filtered by `buyer`). Keep the fee posting only on the granted path (or refund on denial).

**Regression scenarios.**
- *Positive:* appeal buyer A citing A's `buyer_default:<A-contract>` marker and a written argument; expect `OK`, blacklist cleared, standing restored once.
- *Negative:* appeal buyer B citing A's marker; expect `APPEAL_DENIED` and no clearing.

---

## CDM-08 - Buyer-default delayed collection is unreachable

**Severity:** Medium · **Stage:** 4

**Evidence.** `src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_COLLECTION_RECOVERY_PCT`
is `0` (line 163). The collection booking requires `recoverableCents > 0` (lines 947-967), so no
scheduled item of kind `collection` is ever created; `settleDueCollections` (line 323) has no
producer. The `COLLECTION_PENDING` notice branch (lines 1000-1010) is dead, leaving only the
write-off notice. `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` (30) is published but unused.

**Why it matters.** The stage-4 advertised "haircut/write-off **or** delayed collection" has only the write-off arm, and there is no genuine buyer-nonpayment event at all (see CDM-04). The collection tool path is untestable end-to-end.

**Fix.** Decide the product: either (a) set `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` to a calibrated positive share so a collection is booked and `settleDueCollections` settles it once (unique `COLLECT-<contractId>` id), or (b) delete the collection branch and the unused delay constant and document that default is a permanent write-off. Also add a real buyer-default trigger (seeded nonpayment or a buyer-standing event) so the branch is reachable.

**Regression scenarios.**
- *Positive:* with recovery > 0 and a buyer-default marker, a `collection` item is scheduled for paymentDay + 30, then settles exactly once (cash debit, marketing credit), and a retry is a no-op.
- *Negative:* without a marker, the deferred payment pays 100% and schedules no collection.

---

## CDM-09 - Both NAV bases omit open derivative marks and obligations

**Severity:** Medium · **Stage:** 5, 7

**Evidence.** `src/farmbench/engine/scoring.ts#computeDetailedNav` includes `receivables` and
`margin = futuresMarginAssetCents(state)` (lines 811, 819, 849-855) but no futures or option mark,
and no liability for a short option beyond posted margin. `src/farmbench/engine/market-system.ts#nightlyPositionMarks` (line 1947) reports the marks read-only. `src/farmbench/engine/scoring.ts#terminalSettlementPayout` (line 1702) adds no position settlement.

**Why it matters.** At the horizon end an open losing short put or futures position is valued at its margin only; the obligation is invisible in both bases. A long option's remaining value is likewise invisible (conservative). This is a scoring completeness gap the prompt's "scoring includes the relevant assets and liabilities" gate names.

**Fix.** In `src/farmbench/engine/scoring.ts#computeDetailedNav`, add a signed `derivativeMark` bucket from `nightlyPositionMarks` (or a pure mark helper) - futures unrealized P&L and option mark value, floored at the payable side for shorts - and include it in both holding and forced bases with a published basis label in `NAV_BUCKET_BASES`. Alternatively force-settle open positions at the terminal tick in `terminalSettlementPayout`.

**Regression scenarios.**
- *Positive:* a short put deep ITM at day 365 lowers terminal NAV by its intrinsic liability minus margin; a long call raises NAV by its mark.
- *Negative:* no positions → bucket is zero and existing NAV hashes are unchanged.

---

## CDM-10 - Marketing plan has two unlinked authorities

**Severity:** Medium · **Stage:** 6

**Evidence.** `src/farmbench/tools/registry/info-economy.ts#record_marketing_plan` (lines 1150-1153) writes `infoNetwork.marketingPlan` (a `MarketingPlanRecord`) and `state.marketingPlan` (a `MarketingPlanState` via `src/farmbench/tools/registry/info-records.ts#toMarketingPlanState`, line 127). `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState` validates only the top-level copy (line 76) and its `assertInfoNetworkExtendedState` (lines 582-617) does not check the info copy. `get_marketing_plan` reads the info copy (info-economy.ts line 1178) while the observation slice reads the top-level copy (`src/farmbench/engine/observe-views.ts` line 1979).

**Why it matters.** Two sources of truth for one plan; a restore or tamper that changes one leaves the other stale, and the agent's read tool and observation disagree with no invariant failure.

**Fix.** Keep one authority (preferably the `infoNetwork` record, since it holds the full revision history) and derive the observation from it, or make `assertInfoNetworkExtendedState` assert that the two copies project to the same contents. Update `observe-views.ts` to read the authority.

**Regression scenarios.**
- *Positive:* record a plan, then patch the top-level copy to differ and run the invariant; expect a `TypeError` naming the plan.
- *Negative:* a matching pair (or a single authority) passes and `get_marketing_plan` agrees with `marketing.planStatus`.

---

## CDM-11 - Forecast calibration ignores the run's climate regime

**Severity:** Medium · **Stage:** 6

**Evidence.** `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` (line 466) resolves weather through `weatherForRunDay({ seed, climate, ... })` (lines 492-497), and the tool handlers pass no `climate` (`src/farmbench/tools/registry/info-economy.ts` lines 1315-1320, 1376-1381). The live weather path is `weatherForStateRead`, which applies the persisted regime (`src/farmbench/engine/weather.ts`). `forecastIntervalCoverageAllVariables` (line 628) has the same gap.

**Why it matters.** In any non-neutral climate year, MAE/RMSE/bias/Brier and interval coverage score the forecast against a different weather realization than the run experienced, so a good forecast can look bad or vice versa.

**Fix.** Thread the persisted climate state into the calibration calls (read `state.climate` or the run's regime resolver in `submit_forecast` and `get_forecast_calibration`, pass it to `forecastCalibrationReport`/`forecastIntervalCoverageAllVariables`), or resolve weather through `weatherForStateRead` inside the report.

**Regression scenarios.**
- *Positive:* in a drought-regime year, a forecast that matches the actual (regime-adjusted) weather scores near zero error; a neutral-climate computation would differ.
- *Negative:* neutral regime → identical metrics to today (hash-stable).

---

## CDM-12 - Force-majeure evidence is instantaneous, permanent and unscoped

**Severity:** Medium · **Stage:** 3

**Evidence.** `src/farmbench/tools/registry/compliance.ts#file_force_majeure` (lines 896-924) derives `zeroTicks = number of non-trafficable fields × 4` and hard-codes `windowTicks = 4`; caller ticks are echoed as ignored. `src/farmbench/engine/programs.ts#forceMajeureEligible` (line 43) only requires `zeroTicks > 0` and `reportFiled`. `fileForceMajeureRecord` (`marketing-contracts.ts` lines 239-301) persists `{filed, zeroTicks, windowTicks}`; nothing clears it. `claim_force_majeure` then relieves any open contract using it, and `settleDueForwardContracts` charges the shortfall-cancellation band (lines 1041-1100).

**Why it matters.** One non-trafficable field on one day is enough evidence, the record never expires, and the claim is not tied to the contract's delivery window. Once CDM-03 is fixed, an agent could escape a locked price for ~12.5 c/bu instead of the spot+15 buyback. The same record also satisfies the contract-appeal evidence gate.

**Fix.** In `file_force_majeure`, accumulate zero-trafficability ticks from persisted field state over the actual window (or derive from a persisted weather/disaster event) and store the evidence window dates; in `claim_force_majeure`, require the contract's delivery window to overlap the evidence window. Expire the record at the end of the crop year (or after the window). Keep the tick inputs caller-ignored.

**Regression scenarios.**
- *Positive:* a contract due inside a filed multi-day zero-trafficability window can be relieved; the reconciliation fee posts once.
- *Negative:* a contract due outside the window, or a filing from a single non-trafficable field on an unrelated day, cannot be relieved; the record expires at year end.

---

## CDM-13 - No physical-grain hedge constraint is enforced

**Severity:** Medium · **Stage:** 5

**Evidence.** `src/farmbench/tools/registry/advanced-systems.ts#openOptionTool` (line 965) and
`#settleOptionTool` (line 1262) contain no inventory, contract or position check; `openOptionPosition` (`src/farmbench/engine/options.ts` line 234) validates only catalog terms. A grep of `options.ts` finds no `hedge` reference. This re-derives the historical open lead V35-02 from current source.

**Why it matters.** The persona is defined as hedging physical grain, but the tool surface allows unlimited naked speculation, so the persona's discipline is not a mechanic - it is only prompt intent. That is acceptable if deliberately out of scope, but the prompt asks whether it is enforced; it is not.

**Fix.** Either document explicitly that hedging discipline is a persona/prompt choice with no engine gate (and keep V35-02 closed as by-design), or add a state-derived hedge gate: `open_option` quantity capped by unsold/unpriced inventory of the underlying crop plus open forward quantity, for positions that reduce exposure; require the hedge relationship to be recorded on the position and checked at settlement. Do not invent a cap without a published product decision.

**Regression scenarios.**
- *Positive (if gated):* a farmer holding 5,000 bu of corn can open a 5,000 bu corn put; a 10,000 bu put is refused with an enabling tool.
- *Negative:* speculative long options stay allowed if that is the product decision (documented); a short option beyond hedged quantity is refused.

---

## CDM-14 - `roll_forward_contract` requires `positionId` but reads `contractId`

**Severity:** Medium · **Stage:** 3

**Evidence.** `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` names
`roll_forward_contract: [['positionId','position']]` (line 577), and
`src/farmbench/tools/input-schema-fallbacks.ts` raw keys include `positionId`, `position`, `side`
(line 145 region). The handler reads `stringArg(input,'contractId')`
(`src/farmbench/tools/registry/advanced-systems.ts` lines 1438-1443). `contract_id` exists only as
a common key; `withRequiredArgs` (`registry.ts` line 738) therefore builds an `allOf` requiring a
key the handler never reads.

**Why it matters.** An agent that follows the schema's required alternative sends `positionId` and gets `UNKNOWN_CONTRACT` with an empty `contractId`. The required surface is a decoy.

**Fix.** In `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`, change the entry to
`[['contractId','contract_id']]`, and update the raw fallback keys for the tool to name
`contractId`/`contract_id` (and drop `side` if unused). Add a parity test that every required alternative is read by its handler.

**Regression scenarios.**
- *Positive:* an empty `roll_forward_contract` call fails with a named `/contractId` path; a call with `contract_id` rolls.
- *Negative:* `positionId` is rejected as an unsupported argument rather than silently accepted.

---

## CDM-15 - Contract fee bands are advertised but not charged

**Severity:** Low · **Stage:** 2

**Evidence.** `src/farmbench/engine/marketing-contracts.ts#contractFeeBandMenu` (line 57) publishes HTA lock, HTA roll, HTA shortfall, basis lock, min-price premium and min-price service. Only the min-price fee posts (`signForwardContract` lines 623-655). `htaLockFeeCentsPerBu` and `basisLockFeeCentsPerBu` have callers only in advice truth (`src/farmbench/engine/market-advice.ts` lines 259-267) and observation (`observe-views.ts` lines 1774-1784); neither `priceHtaContract` nor the basis path charges them. `src/farmbench/engine/calibrated-finance.ts#deferredPayStorageFeeCents` (line 109) has no caller.

**Why it matters.** The agent sees a fee menu that does not match the economics it experiences, and the HTA/basis lock is free. This is under-pricing, not a mint, but it undermines the "fee bands" claim.

**Fix.** Either charge the published lock fees on `price_hta` (HTA lock) and on basis signing (basis lock) with a ledger posting and a once key, or remove them from `contractFeeBandMenu` and the advice truth and document that only min-price fees are modelled. Bind `deferredPayStorageFeeCents` to deferred-pay signing or delete it.

**Regression scenarios.**
- *Positive:* pricing an HTA posts the published lock fee once and the contract receipt shows it.
- *Negative:* a second `price_hta` on the same contract is refused (already priced) and charges nothing.

---

## CDM-16 - Futures position ids can be reused; fee once-keys then suppress charges

**Severity:** Low · **Stage:** 5, 7

**Evidence.** `src/farmbench/tools/registry/markets.ts#buy_futures` builds
`FUT-<year>-<day>-<positions.length + 1>` (line 1230); `roll_futures`
(`advanced-systems.ts` line 1722) does the same. Positions are removed on close (`markets.ts` line
1362), expiry (`market-system.ts` lines 2088-2096) and liquidation (lines 1418-1421). No invariant
validates futures position ids (`assertMarket` checks contracts only). The exchange fee once keys
are `futures-exchange-fee:${id}:open|close|roll` (`markets.ts` line 1265, 1347;
`advanced-systems.ts` line 1718), so a reused id silently skips the second fee, and
`close_position`/`deposit_futures_margin` address the first matching id.

**Why it matters.** Ambiguous ids and uncollected exchange fees; small economically, but it is a
state-integrity gap the invariants do not see.

**Fix.** Allocate futures ids from a persisted high-water mark (the `allocateWorkOrderId` /
`nextSequenceAfter` pattern), and add a futures-position id-uniqueness check to the invariant hub
(or extend `assertMarket`).

**Regression scenarios.**
- *Positive:* open, close, open again on the same day; the second position gets a new id and pays its own exchange fee.
- *Negative:* a duplicate id injected into state fails the invariant.

---

## CDM-17 - Option settlement can strand margin

**Severity:** Low · **Stage:** 5

**Evidence.** `src/farmbench/engine/options.ts#optionSettlementCashFlowCents` (lines 514-539)
returns all zeros when `settlement.cashCents === 0`. For a short position, `settleOptionPosition`
sets `cashCents = intrinsic + premiumTotal`; when a short expires with intrinsic exactly
`−premiumTotal`, cash is zero, the early return reports `marginReleaseCents: 0`, yet the returned
position is marked `expired`/`exercised` with `marginCents: 0`. The posted margin is never returned.

**Why it matters.** A narrow but real loss of posted margin (and a ledger/margin mismatch for the
position) at the exact boundary.

**Fix.** In `optionSettlementCashFlowCents`, compute `marginReleaseCents` before the zero-cash
early return (release whenever `position.status === 'open'` and the settlement closed it), and
only skip the settlement cash leg when the delta is zero.

**Regression scenarios.**
- *Positive:* a short with intrinsic exactly equal to −premium settles with zero cash delta and a full margin release.
- *Negative:* a long expiry still reports zero margin release.

---

## CDM-18 - Read-tool schemas advertise arguments the handlers ignore

**Severity:** Low · **Stage:** 1

**Evidence.** `src/farmbench/tools/registry.ts#readToolArgKeys` (lines 346-389) keeps
`READ_ARG_ALLOWLIST` paging/filter keys for every read tool, but handlers such as
`get_market_prices` (`observe.ts` line 890), `get_options` (`advanced-systems.ts` line 219) and
`get_forecast_calibration` (`info-economy.ts` line 1364) take no arguments, and
`get_market_standing` (`market-channels.ts` line 442) ignores `buyerId`/`contract_id`.
`src/farmbench/tools/input-schema-fallbacks.ts#handlerArgSurfaceFor` (lines 680-698) treats the
generated raw key table as the recorded handler surface, so
`src/farmbench/runner/tool-validation.ts#unsupportedToolArgs` (line 134) accepts those keys; the
handler simply never reads them and never echoes them. Conversely `get_profit_levers` reads
`focus` but its schema does not advertise it.

**Why it matters.** An agent that follows the schema and sends a paging or buyer filter believes it
narrowed the read; it did not. Silent disregard is exactly what the ignored-argument policy says
must not happen, and the policy's evidence table is fooled by the raw table.

**Fix.** In `readToolArgKeys`, keep a paging/filter key only when the actual handler reads it, and
record handler-read keys in `TOOL_ARG_KEYS_BY_NAME` (not the generated raw table alone); or make the
handlers echo the arguments in `ignoredArgs`. Add `focus` to the profit-levers schema.

**Regression scenarios.**
- *Positive:* `get_market_standing` either accepts and applies `buyerId` or reports it in
  `ignoredArgs`; `get_profit_levers` accepts `focus`.
- *Negative:* an unknown key still fails with a named path.

