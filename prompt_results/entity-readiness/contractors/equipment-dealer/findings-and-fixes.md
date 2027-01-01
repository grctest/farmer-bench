# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/plan-prompt/contractors-22-equipment-dealer.md`. Method: source
verification; evidence class `source-verified` only — no runtime probe was
executed. Previously reported items already resolved in the current tree (the
missing `quote.ts` half of H-1; "advice only returns a message"; M-1, an
unwired `equipmentDealerQuote`) are not re-reported as open.

## EQD-01 — Medium — The dealer quote is advice-driven and is not the purchase/repair charge authority

**Where.** `src/farmbench/engine/quote.ts#equipmentDealerQuote`,
`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (`buy_machine`),
`src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`,
`src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`,
`src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`.

**Finding.** `equipmentDealerQuote` ignores caller prices (good) but derives
its own `equipmentId`/`newOrUsed` from `dealerEquipmentRecommendation` using
the catalog and a single seed, without reading `input.equipmentId` (and the
quote's recommendation seed is the run seed, so it does not vary by day through
this entry point). In `buy_machine` and all three auction tools the result is
attached as `dealerQuote`/`dealerMarketContext` only; the actual purchase price
comes from `equipment.purchase_price_cents`/`used_price_cents` plus option
adjustments, and the repair charge comes from `machineRepairQuote`. Worst of
all, a `buy_machine` response for machine A can carry a `dealerQuote.equipmentId`
naming machine B, so the "quote" is not a quote for the transaction in the same
response. `get_advice` and `repair_machine` never call `equipmentDealerQuote`.
The class names and the prompt's `equipmentDealerQuote` authority claim are
therefore not satisfied.

**Exact fix.** Split the responsibility in
`src/farmbench/engine/quote.ts#equipmentDealerQuote`: add an
`equipmentDealerPurchaseQuote(state, catalog, { equipmentId, used, options })`
that returns the price actually charged (catalog new/used price + option
adjustments), the repair quote for a given `machineId`/`conditionGain`, and the
financing terms derived by the single `dealerFinancingTerms` authority, ignoring
all caller price keys. Call it from `buy_machine` for the charge and from
`repair_machine` for the repair quote. Move the recommendation-only fields to a
separately named `dealerMarketContext`/`dealerRecommendation` so they cannot be
mistaken for the purchase quote. Have `get_advice` call the same purchase quote
if it needs pricing.

**Regression scenarios.**
- Positive: call `buy_machine` for `sprayer_pull_60ft` with caller prices; the
  response's quote `equipmentId` equals the purchased equipment id, its price
  equals the posted `purchasePriceCents`, and the caller price is echoed in
  `ignoredArgs`.
- Negative: pass a forged `priceCents`/`newPriceCents` and confirm the posted
  ledger debit and `purchaseCostCents` are unchanged and equal the catalog +
  options sum; confirm the quote for `sprayer_pull_60ft` never names another
  catalog machine.

## EQD-02 — Medium — The fidelity/noise multiplier is inverted in the dealer recommendation and the pick ignores farm needs

**Where.** `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`
(the `fidelityMultiplier` pass at the `dealerEquipmentRecommendation` call),
`src/farmbench/engine/equipment-advice.ts#dealerEquipmentRecommendation`.

**Finding.** In `get_advice`, `fidelityMultiplier` is a noise scale (lower is
better: it multiplies sensor/subscription noise and narrows the error band).
It is passed as `fidelity` into `dealerEquipmentRecommendation`, where
`quality = Math.min(1, accuracy * fidelity * (1 - bias))`. Better sensors,
subscriptions or knowledge flags therefore **reduce** recommendation
confidence and push the chosen catalog index toward mid-priced stock. In
addition, the recommendation is built only from the catalog stock sorted by
descending purchase price (`floor((1 - quality) * n / 2)`); it never looks at
the farm's fields, crops, existing fleet or machine capabilities, so it can
recommend an unusable or already-owned machine. The conflict preference for new
stock is `draw < bias * quality` — about 4% at the default quality — so the
seller conflict is real but weak.

**Exact fix.** Introduce an explicit higher-is-better precision value in
`equipment-advice.ts` (e.g. `precision = clamp(1 - fidelityMultiplier, 0.15,
1)` or have `get_advice` pass `1 / fidelityMultiplier` with the existing clamp)
and use that in `quality`. Pass `input.farmNeeds` (crop capabilities, owned
equipment ids, available field window) or at minimum exclude owned
`equipmentId`s and require a useful capability; rank by a published utility
instead of purchase price. Make the new-vs-used bias use the published
conflict weight explicitly (e.g. `bias` as the new probability when the
dealer sells new) and document it. Update the `recommendation.confidence`
definition in the response.

**Regression scenarios.**
- Positive: call `get_advice` for `equipment_dealer`/`equipment` with no
  sensors, then with an installed sensor/subscription; the second
  recommendation's `confidence` must be greater-than-or-equal to the first and
  the chosen machine must satisfy the farm's needs (not an owned machine).
- Negative: with a low-fidelity/low-accuracy source, `confidence` falls and the
  recommendation cannot be a machine with an incompatible capability; the same
  raw noise still scales the published `errorBand` as before.

## EQD-03 — Low — Same-day idempotent replay is unreachable; the order key embeds the newly issued machine id

**Where.** `src/farmbench/tools/registry/machinery.ts#equipmentOrderKey`,
`#withEquipmentOrderMarker`, `buy_machine` replay block;
`src/farmbench/core/ids.ts#nextMachineId`.

**Finding.** `equipmentOrderKey` includes the newly issued `machineId`. After a
successful purchase, that machine is live and the stored marker references it,
so the next `nextMachineId(state)` returns the next sequence. A replayed call
therefore computes a different key, misses the replay marker, and is refused by
`duplicateEquipmentAcquisition` as `DUPLICATE_EQUIPMENT`. The safe refusal is a
good property, but the advertised "repeated identical orders ... are idempotent"
and the `idempotentReplay` response branch are unreachable in a natural call.
The entity test fabricates a marker containing the next id, masking the drift.

**Exact fix.** Remove `machineId` from `equipmentOrderKey` (state-derived intent
= year/day/equipmentId/used/financed/sorted options), or compute/lookup the
marker before `nextMachineId` is used for the key. Store the mapping
`<orderKey> -> issued machineId` in `programsState.applications` and look it up
by intent key. Alternatively, delete the branch and update the tool
description and ED-08 test to expect `DUPLICATE_EQUIPMENT`.

**Regression scenarios.**
- Positive: two identical same-day `buy_machine` calls return OK with
  `idempotentReplay: true` on the second, the same `machineId`, and unchanged
  cash/loan/machine count.
- Negative: a genuinely different intent (different options/used flag) on the
  same day is not replayed and creates a distinct machine (or is refused by the
  specific duplicate/machine policy).

## EQD-04 — Low — The quote advertises dealer financing that a D-rated farm cannot obtain

**Where.** `src/farmbench/engine/quote.ts#equipmentDealerQuote` (rating coercion
`quoteRating = rating === 'D' ? 'C' : rating`);
`src/farmbench/tools/registry/machinery.ts#dealerFinancingTerms`.

**Finding.** `equipmentDealerQuote` always returns a `financing` block, mapping
a D credit rating to a C quote (1,400 bps) instead of reporting
`NO_NEW_CREDIT`. `buy_machine(financed: true)` and `request_credit` refuse a
D-rated farm via `dealerFinancingTerms`/`creditProductAvailable`, so the
preview can mislead an agent into planning a purchase that cannot be financed.

**Exact fix.** Reuse `dealerFinancingTerms` (or `creditProductAvailable` +
`creditDecision`) inside `equipmentDealerQuote`: on a D rating or unavailable
product return `financing: null` plus `financingRefusal: { code: 'NO_NEW_CREDIT'
... }`; never coerce the rating. Keep the rate/term fields for an approvable
rating only.

**Regression scenarios.**
- Positive: a B-rated farm's quote financing rate equals
  `creditRateBps('dealer_financing', 'B', 8.0)` and term 1,095, matching the
  actual `buy_machine` financing block.
- Negative: a D-rated farm's quote returns `financing: null` /
  `NO_NEW_CREDIT`; a `buy_machine(financed: true)` on the same state returns
  `NO_NEW_CREDIT` with no state change.

## EQD-05 — Low — Cancellation/sale leaves a phantom tax-basis marker

**Where.** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`
(`cancel_machine_order`, `sell_machine`); `src/farmbench/engine/equipment-acquisition.ts#buyMachine`;
`src/farmbench/engine/tax.ts#recordPurchaseBasis`, `#recordedPurchaseBasisCents`.

**Finding.** `buyMachine` writes `programsState.funds[taxBasisKey(machineId)] =
costCents`. The cancellation and sale handlers remove the machine but never
delete that marker. `recordedPurchaseBasisCents` then counts the basis of a
machine that no longer exists, inflating eligible spend/depreciation.
It is not cash minting but it corrupts tax accounting and persists across the
year boundary.

**Exact fix.** Add a shared `clearPurchaseBasis(state, machineId)` in
`tax.ts` and call it from `cancel_machine_order` (after the reversal) and from
`sell_machine`/`settle_machine_auction` when the machine leaves the fleet. Keep
the marker for a machine that remains owned.

**Regression scenarios.**
- Positive: buy a machine, cancel (or sell) it; the `tax_basis:<id>` key is
  absent and `recordedPurchaseBasisCents` returns the pre-purchase value.
- Negative: an owned machine retains its basis and depreciation still uses it;
  cancel does not touch another machine's basis.

## EQD-06 — Low — The recommendation cannot be read back from observation or an active read id

**Where.** `src/farmbench/engine/observe.ts#buildObservation` (the
`info.adviceReads` projection), `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`
(the `staleRead` short-circuit).

**Finding.** The `info.adviceReads` projection includes only the read's value,
band, dates and confidence; it omits the persisted `recommendation`. In
`get_advice`, `staleRead` only returns an expired read; passing an active
`adviceReadId` falls through to a normal (possibly duplicate-blocked or
re-charged) read. After context trimming an agent has no read-back path to the
`recommendationId` it must pass to `buy_machine`, even though it is persisted.

**Exact fix.** Add `recommendation` to the `adviceReads` projection in
`buildObservation`; in `get_advice`, when `readRef` names an active read,
return that read (including `recommendation`) without charging or creating a
new read. Add an invariant-validated shape for `recommendation` (equipmentId,
newOrUsed ∈ {new,used}, finite confidence).

**Regression scenarios.**
- Positive: after `get_advice(topic=equipment)`, `buildObservation().info.adviceReads`
  contains the recommendation; a second `get_advice` with only the active
  `adviceReadId` returns the same recommendation with no extra owner-hours or
  charge.
- Negative: an expired read still returns `STALE_ADVICE`; an unknown read id
  still returns a specific refusal rather than silently charging.

## EQD-07 — Low — "By tier" lead times are a prompt/doc summary, not encoded as a tier table

**Where.** `src/farmbench/catalog/data/equipment.json`,
`src/farmbench/engine/machinery.ts#equipmentLeadTimeDays`,
`#FALLBACK_LEAD_TIME_DAYS`.

**Finding.** Catalog rows carry per-item `lead_time_days` from 0 to 42 (T1
includes 0/7/14; T2 7/21/28/35; T3 21/35/42). The fallback helper only knows
`specialist`/`T3 = 28`, `T2 = 14`, everything else 0. The prompt's
"7/14/21/28/35/42 days by tier" is not a literal tier lookup, so an agent
reasoning "tier 6 = 42 days" is not modeled.

**Exact fix.** Either document the actual per-item lead-time map (preferred, no
code change) or add an explicit `LEAD_TIME_DAYS_BY_TIER` table used by the
fallback and aligned with the catalog. Add a catalog test that every tier has
the published lead time.

**Regression scenarios.**
- Positive: `get_machinery_status` published `leadTimeDays` equals the catalog
  row value for every machine; a representative T3/42-day item delivers on the
  exact expected ordinal.
- Negative: an unknown tier falls back to the documented default 0 and is not
  silently given a 42-day wait.

## EQD-08 — Low (economic) — Used listings carry a large immediate NAV write-down

**Where.** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`
(the used `resaleValueCents` computation);
`src/farmbench/engine/machinery.ts#realisticResaleValueCents`,
`#USED_MACHINE_CONDITION`, `#USED_MACHINE_ENGINE_HOURS`; `appraisalResaleCents`.

**Finding.** Used listings cost 52.5% of new but are stamped at condition 58
and 2,000 hours; the appraisal then applies 58% condition, 40% hours wear, 10%
(2-year) age and a 25% haircut, landing at ~21.75% of new (391,500c for an
1,800,000c 8-row planter at a 945,000c used price). A purchase therefore loses
about 60% of the cash paid on day one. This is intentional anti-flip physics and
cannot mint cash, but it makes used equipment economically unattractive and is
worth calibrating against the catalog's used-price anchor.

**Exact fix.** Reconcile the catalog used price with the appraisal basis (e.g.
use a used-market listing basis that is not re-appraised through the full 58%
condition + 2,000-hour + haircut stack, or state the intentional mark in the
dealer quote and UI). No change to the anti-flip guarantee is needed; do not
allow buy-then-sell to recover the price.

**Regression scenarios.**
- Positive: the quoted used price and the model's publishing of the immediate
  NAV mark agree within the published band for several catalog rows.
- Negative: a buy-then-immediate-sell cycle still returns strictly less cash
  than paid (no flip mint).

## Not found / no findings

- No missing cited symbol or file; all 15 prompt anchors and the additional
  wired symbols resolve with live callers (see `verification.md`).
- No duplicate registry entry, placeholder shadow, alias collapse, caller-price
  acceptance, standing discount, money mint, or free delivery path.
- No critical or high findings in this pass.

## Notes

- Prior report contents in this directory were overwritten by this run.
- No `prior/` or `probes/` subdirectory existed to preserve.
- No runtime fixed-seed dispatcher run was performed; all claims above are
  `source-verified` unless marked otherwise.

## Implementation status

Implemented on 2026-12-31 against the current tree. Every finding below is
**Implemented and verified**; no finding is blocked.

### EQD-01 — Medium — Implemented and verified

- Status: **Implemented and verified**.
- Files/symbols changed:
  `src/farmbench/engine/quote.ts#equipmentDealerPurchaseQuote` (new charge
  authority: catalog new/used price + `factoryOptionsAdjustments`, repair quote
  from `dealerRepairQuoteCents`, financing from `dealerFinancingTerms`, ignores
  caller price keys); `src/farmbench/engine/credit.ts#dealerFinancingTerms`
  (moved from the registry so the engine quote can share it);
  `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`
  (`buy_machine` charges from the purchase quote; response `dealerQuote` is the
  purchase quote and `dealerMarketContext` is the advice-driven context);
  `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`
  (`repair_machine` returns the matching `dealerQuote`).
- Test evidence:
  `tests/unit/entity-readiness/contractors-equipment-dealer-regressions.test.ts`
  "EQD-01 dealer purchase quote is the charge authority" positive and negative
  tests (quote `equipmentId`, posted debit and repair quote parity).
- Behavior change: `buy_machine.dealerQuote` now always names the machine
  actually purchased and carries the exact charged total; the advice-driven
  recommendation lives in `dealerMarketContext`.

### EQD-02 — Medium — Implemented and verified

- Status: **Implemented and verified**.
- Files/symbols changed:
  `src/farmbench/engine/equipment-advice.ts#dealerEquipmentRecommendation`,
  `#equipmentAdvicePrecisionFromNoise`, `#dealerFarmNeedsFor`;
  `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`
  (`get_advice` converts the noise multiplier to higher-is-better precision,
  excludes owned machines and requires a useful capability);
  `src/farmbench/engine/quote.ts#equipmentDealerQuote` (same precision and
  farm-needs seam); `src/farmbench/engine/info-state.ts
  #EquipmentAdviceRecommendation` (optional `matchedCapabilities`).
- Test evidence:
  `tests/unit/entity-readiness/contractors-equipment-dealer-regressions.test.ts`
  "EQD-02 recommendation precision and farm needs" (subscription raises
  confidence, chosen machine is unowned and capability-matched; incompatible
  capability never chosen). Existing ED-02 test updated to `precision`.
- Behavior change: confidence is `accuracy × precision × (1 - bias)`;
  `newOrUsed` is drawn new with probability equal to the published seller
  conflict `bias`; stock ranks by capability match then price.

### EQD-03 — Low — Implemented and verified

- Status: **Implemented and verified**.
- Files/symbols changed:
  `src/farmbench/tools/registry/machinery.ts#equipmentOrderKey` (drops the
  issued machine id from the intent key so a natural same-day repeat recomputes
  the marker key).
- Test evidence:
  `tests/unit/entity-readiness/contractors-equipment-dealer.test.ts` ED-08
  "a repeated identical purchase intent is naturally idempotent across calls"
  (two natural `buy_machine` calls, second returns `idempotentReplay: true`,
  same machine id, unchanged cash); the fabricated-marker test was replaced.
- Behavior change: the advertised idempotent replay branch is now reachable.

### EQD-04 — Low — Implemented and verified

- Status: **Implemented and verified**.
- Files/symbols changed:
  `src/farmbench/engine/quote.ts#equipmentDealerPurchaseQuote` uses
  `dealerFinancingTerms` and reports `financing: null` plus
  `financingRefusal: { code, productId, reason }` on a refusal; an explicit
  rating is never coerced. `src/farmbench/tools/registry/machinery.ts` re-exports
  the moved authority.
- Test evidence:
  `contractors-equipment-dealer-regressions.test.ts` EQD-04 (B-rated quote rate
  and term match `creditRateBps`/`CREDIT_PRODUCT_TERM_DAYS`; D-rated quote has
  null financing and `NO_NEW_CREDIT` in both purchase and market-context
  quotes).
- Behavior change: a D-rated farm preview now agrees with underwriting.

### EQD-05 — Low — Implemented and verified

- Status: **Implemented and verified**.
- Files/symbols changed: `src/farmbench/engine/tax.ts#clearPurchaseBasis` (new);
  `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`
  (`cancel_machine_order`, `sell_machine`); `src/farmbench/tools/registry/machinery-auction.ts`
  (`settle_machine_auction`).
- Test evidence: EQD-05 regression tests (cancel removes `tax_basis:<id>` and
  restores `recordedPurchaseBasisCents`; selling one machine leaves another's
  basis intact).
- Behavior change: cancelled/sold machines no longer leave a phantom basis
  marker.

### EQD-06 — Low — Implemented and verified

- Status: **Implemented and verified**.
- Files/symbols changed:
  `src/farmbench/engine/observe.ts#buildObservation` (projects
  `adviceReads[].recommendation`);
  `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (active
  `adviceReadId` returns the retained read including recommendation with no
  charge; unknown id returns `UNKNOWN_ID`; tool description updated);
  `src/farmbench/engine/state/invariants-sensing-marketing-water.ts
  #assertInfoNetworkExtendedState` validates the recommendation shape.
- Test evidence: EQD-06 regression tests (observation projection, free active
  read-back with unchanged owner hours and ledger, unknown id refusal). Existing
  stale-read test still passes.
- Behavior change: agents can recover the recommendation after context trimming.

### EQD-07 — Low — Implemented and verified

- Status: **Implemented and verified**.
- Files/symbols changed: `lat.md/machinery-labor.md` (documents the per-row
  lead-time map T1 0/7/14/28, T2 7/21/28/35, T3 21/35/42 and the 28/28/14/0
  fallback); `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays` behavior
  unchanged.
- Test evidence: EQD-07 regression tests (every status row equals its catalog
  `lead_time_days`; a 42-day item arrives on the exact ordinal; an unknown tier
  falls back to 0). `bunx lat check` ran with no diagnostics referencing the
  changed `lat.md/machinery-labor.md`.
- Behavior change: documentation only; runtime lead times remain per catalog
  row.

### EQD-08 — Low (economic) — Implemented and verified

- Status: **Implemented and verified**.
- Files/symbols changed:
  `src/farmbench/engine/quote.ts#usedEquipmentNavMark` (disclosed immediate NAV
  mark on used purchase quotes);
  `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`
  (`get_machinery_status` publishes `usedNavMark` per used catalog row).
- Test evidence: EQD-08 regression tests (the quote's `usedNavMark` equals the
  `resaleValueCents` stamped by `buy_machine` and the status row; a
  buy-then-immediate-sell cycle returns strictly less cash than paid).
- Behavior change: disclosure only; anti-flip valuation is unchanged.

### Verification commands

- `bun test tests/dealer-quote.test.ts` — 5 pass / 0 fail.
- `bun test tests/unit/entity-readiness/contractors-equipment-dealer.test.ts`
  — 23 pass / 0 fail.
- `bun test tests/unit/entity-readiness/contractors-equipment-dealer-regressions.test.ts`
  — 15 pass / 0 fail.
- `bunx biome check <touched files>` — exit 0 (9 pre-existing warnings).
- `bunx lat check` — ran; 285 pre-existing repo-wide diagnostics, none
  referencing the changed files.
- Scoped `tsc --noEmit` with a temporary 14-file tsconfig timed out at 120s
  (environment-limited; not run as a whole-repo type check).

