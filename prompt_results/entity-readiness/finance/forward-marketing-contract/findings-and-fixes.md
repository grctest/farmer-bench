# Findings and fixes

Re-derived from current source on 2026-12-29 for `prompts/plan-prompt/finance-06-forward-marketing-contract.md`.
Evidence class for every finding below: **`source-verified`**. No runtime probe was executed.

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash or money mint) · **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap) · **Medium** (partial mechanic, hidden state or material agent friction) · **Low** (localized schema/document/helper drift).

---

## FWD-05 — Critical — Force-majeure relieved contract becomes an invalid `settled` contract

**Where:** `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (the `relievedDue` loop), checked by `src/farmbench/engine/state/invariants.ts#assertMarket`.

**Reality:** A granted `claim_force_majeure` writes `status: 'relieved'` with every settlement field zeroed (`relievedForwardTerms`). On the delivery day the `relievedDue` loop posts the force-majeure reconciliation, then rewrites the contract as `{ ...candidate, status: 'settled', reconciliationCents }`. `deliveredQuantity`, `shortfallQuantity` and `settlementCents` remain 0 while `quantity > 0`. `assertMarket`'s `settled` rule requires `reconciledQuantity === contract.quantity`, so the end-of-tick `assertStateInvariants` throws `TypeError: forward contract … is invalid`.

**Exact fix:** Stop overwriting the excused status with `settled`. Options, in preference order:
1. In `settleDueForwardContracts`, keep `status: 'relieved'` and store the reconciliation in a dedicated field (e.g. `reliefReconciliationCents`) that the invariant ignores, so the closed excused branch stays valid and the once-key `FORCE-MAJEURE-RECON:<id>` prevents a second posting.
2. If a `settled` transition is required, set the contract to the invariant's closed `settled` shape: write `deliveredQuantity: 0, shortfallQuantity: 0, settlementCents: 0, grossDeliveredQuantity: 0, scaleShrinkQuantity: 0, moistureRejectedQuantity: 0, dryingFeeCents: 0, receivableCents: 0` **and** extend `assertMarket` with an explicit `relief-settled` branch (do not silently compare `reconciledQuantity` to `quantity`).

**Regression scenarios**
- Positive: granted relief on a 100-bu contract; advance to the delivery phase; settlement posts the reconciliation once; `assertStateInvariants` passes; a second pass posts nothing.
- Negative: reload the pre-fix post-state (`status: 'settled'`, delivered 0, quantity 100) and assert the invariant hub throws — a failing test that pins the defect.

---

## FWD-06 — Critical — Moisture-rejected quantity over-delivers / overshoots the contract

**Where:** `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (the `maxMoisturePct` branch and the final `remaining` / `moistureRejectedQuantity` arithmetic), checked by `src/farmbench/engine/state/invariants.ts#assertMarket`.

**Reality:** When a lot exceeds `contract.maxMoisturePct`, the loop does `moistureRejectedQuantity += lot.quantity; continue;` without reducing `remaining`. It also does not cap the rejected amount at `remaining` or `contract.quantity`. If the farm has a wet lot plus enough dry lots, the loop delivers the full `quantity` on top of the excused wet quantity: `reconciledQuantity = delivered + shrink + moistureRejected > quantity` (and `moistureRejectedQuantity > contract.quantity` when the wet lot is larger). The contract is then written `settled`, and `assertMarket` throws.

**Exact fix:** Track exoneration against the contract remainder in `settleDueForwardContracts`:
```
const excused = Math.min(remaining, lot.quantity);
moistureRejectedQuantity += excused;
remaining -= excused;
```
and compute the final shortfall as `max(0, contract.quantity − moistureRejectedQuantity − grossDeliveredQuantity)`. Keep `moistureRejectedQuantity ≤ contract.quantity` by construction.

**Regression scenarios**
- Positive: contract 150 bu (`maxMoisturePct: 18`), inventory = 100 bu at 20% moisture + 100 bu at 14%; settle; expect `moistureRejectedQuantity = 100`, `grossDeliveredQuantity = 50`, `shortfallQuantity = 0`, status `settled`, and `assertStateInvariants` passes.
- Negative: contract 100 bu, 100 bu wet lot + 100 bu dry lot; expect today's post-state to throw in `assertStateInvariants`; also contract 50 bu with a 100 bu wet lot must not record `moistureRejectedQuantity = 100`.

---

## FWD-07 — High — Buyer non-payment / deferred-pay default branch is unreachable

**Where:** `src/farmbench/engine/marketing-contracts.ts#buyerDefaultKey` and the `buyerDefaults` branch of `settleDueForwardContracts` (`duePayments`); `src/farmbench/engine/reputation.ts#recordDefaultReputation`; `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default`.

**Reality:** The only reader of `buyer_default:<contractId>` is the deferred-pay collection branch. No tool or engine writer produces that key anywhere in `src/` (grep shows the definition, the marker clear, and read sites only). Consequently the following advertised capabilities cannot occur in normal play: 50% `BUYER_DEFAULT_HAIRCUT_PCT`, buyer blacklisting, `counterpartyStanding` -25, `recordDefaultReputation` (buyer side), collection scheduling, and the `appeal_contract_default` tool (which requires `blacklistedBuyers` to contain the buyer). The docs already note that no public workflow writes the marker; the capability is still advertised by the fee constants and tools.

**Exact fix:** Add a real public writer, e.g. a Night pass or tool that fails a deferred-pay receivable after its `paymentDay` (with a grace window) if the buyer has not paid — writing `buyer_default:<contractId>` and then running the existing `duePayments` logic. Alternatively, remove the dead branch/constants/tools from the public surface and mark them clearly unpublished.

**Regression scenarios**
- Positive: deferred-pay contract delivers on day 220, payment day 250 passes with no payment; a public action records the buyer default; on the next evening the 50% haircut posts, the buyer is blacklisted, standing drops 25, `recordDefaultReputation` records defaults +1, and `appeal_contract_default` can then grant and restore standing.
- Negative: a marker-less deferred-pay payment due settles the full receivable (no haircut, no blacklist); `appeal_contract_default` for a non-blacklisted buyer must reject with `VALIDATION_ERROR`.

---

## FWD-08 — Medium — `contract_appeal` deadline is a dead end for seller shortfalls

**Where:** `src/farmbench/tools/registry/finance.ts` (deadline builder `contract_appeal:${notice.id}` → `appeal_contract_default`); `src/farmbench/engine/marketing-contracts.ts` (`CONTRACT_DEFAULT` producer); `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default`.

**Reality:** The only producer of a `CONTRACT_DEFAULT` notice is the seller-shortfall branch, which does not add the buyer to `blacklistedBuyers`. The deadline builder nevertheless emits an actionable `contract_appeal` entry pointing at `appeal_contract_default`, whose first check is `blacklistedBuyers.includes(buyer)` → always `VALIDATION_ERROR: buyer is not blacklisted`. This is misleading agent friction.

**Exact fix:** In `finance.ts`, emit `contract_appeal` only when `state.extendedSystems.marketSalePaths.blacklistedBuyers` contains the contract's buyer (or omit it for seller-shortfall defaults); or point the notice at `get_contract_terms`. Keep the appeal deadline for genuinely blacklisted buyers.

**Regression scenarios**
- Positive: a seller shortfall produces `CONTRACT_DEFAULT`, no `contract_appeal` deadline; the delivery wall still lists the contract/penalty.
- Negative: a buyer-default blacklist still produces the `contract_appeal` deadline, and calling `appeal_contract_default` is accepted.

---

## FWD-09 — Medium — Forward delivery bypasses the shared `lotSettlementGuard`

**Where:** `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (lot loop); `src/farmbench/tools/settlement-guard.ts#lotSettlementGuard`; `src/farmbench/engine/livestock-sale-gate.ts#lotFoodSafetyBlock`; `src/farmbench/engine/consultation.ts#contractReviewBlock`; `src/farmbench/engine/diversified-enterprises.ts#byproductSaleGate`.

**Reality:** `settleDueForwardContracts` checks `lienSaleGuard` and (inside `sellSpotLot`) `gradedLotSettlementBlock`, but not the rest of the shared gate. A lot with `lot.quarantined === true` or a non-safe `feedSafetyAssay` can be delivered to a forward buyer and paid, although `sell_spot`/`sell_direct`/`settle_elevator` refuse the same lot via `lotSettlementGuard`. A blocked contract-review consultation also does not stop automatic settlement.

**Exact fix:** Apply the same authorities inside the forward lot loop before `sellSpotLot` (call `lotFoodSafetyBlock`/`byproductSaleGate`/`contractReviewBlock` directly, or extract an engine-side helper shared with `lotSettlementGuard`). Treat a blocked lot like a lien-blocked lot: skip it, count the shortfall, and surface the enabling tool on the notice.

**Regression scenarios**
- Positive: a quarantined corn lot is not delivered and the resulting shortfall notice names the recovery tool; a clean lot still delivers.
- Negative: `sell_spot` and forward delivery must agree on the refusal code for the same quarantined lot.

---

## FWD-10 — Medium — Authoritative deadline wall points contract delivery at `schedule_delivery`

**Where:** `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (`contract:delivery:<id>` → `enablingTool: 'schedule_delivery'`); compare `src/farmbench/tools/registry/finance.ts` (`contract_delivery:<id>` → `get_contract_terms`).

**Reality:** `schedule_delivery` books elevator receiving capacity for hauling; it never settles or inspects a forward contract. An agent following the wall's enabling tool cannot satisfy the contract deadline (settlement is automatic at the delivery slot).

**Exact fix:** Use `enablingTool: 'get_contract_terms'` for `contract_delivery` in `namedDeadlines` (matching the finance deadline list), or omit the tool hint.

**Regression scenarios**
- Positive: the observation deadline row for an open contract carries `enablingTool: 'get_contract_terms'`.
- Negative: the tool name resolves through `validateRegisteredToolReference`.

---

## FWD-11 — Low — `price_hta` admits `signal_ref` but reads only `signalRef`

**Where:** `src/farmbench/tools/input-schema-fallbacks.ts#MARKETING_CONTRACT_HANDLER_ARG_KEYS` (adds `signalRef`, `signal_ref`); `src/farmbench/tools/registry/markets.ts` `price_hta` handler.

**Reality:** The handler calls `stringArgAny(input, 'signalRef')` only; `signal_ref` (not in `TOOL_ARG_ALIASES`) is silently dropped. A provider that sends the advertised snake_case alias gets an un-signalled, unpriced HTA settlement.

**Exact fix:** `stringArgAny(input, 'signalRef', 'signal_ref')` in the `price_hta` handler (or add `signal_ref → signalRef` to `TOOL_ARG_ALIASES`).

**Regression scenarios**
- Positive: `price_hta` with `signal_ref` applies the same bounded lock as `signalRef` and echoes the applied value.
- Negative: stale/wrong-crop `signal_ref` still fails before state changes.

---

## FWD-12 — Low — `sign_marketing_contract` advertises `crop_id` but reads only `crop`

**Where:** `src/farmbench/tools/input-schema-fallbacks.json#tools.sign_marketing_contract` (includes `crop`, `crop_id`); `src/farmbench/tools/registry/markets.ts` `sign_marketing_contract` handler (`stringArg(input, 'crop')`).

**Reality:** `normalizeToolArgKeys` maps `crop_id → cropId` (not `crop`), and the handler reads only `crop`. A caller using the schema-advertised `crop_id` receives `VALIDATION_ERROR: crop has no contract price profile`.

**Exact fix:** `stringArgAny(input, 'crop', 'cropId', 'crop_id')` in `sign_marketing_contract` (matching other sale tools).

**Regression scenarios**
- Positive: `sign_marketing_contract` with `crop_id: 'corn'` opens the contract at the engine price.
- Negative: an unknown crop id returns `VALIDATION_ERROR` before any contract is stored.

---

## FWD-13 — Low — Published deferred-pay storage band has no caller

**Where:** `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS.deferredPayStorage`, `#deferredPayStorageFeeCents`.

**Reality:** `deferredPayStorageFeeCents` has zero callers; a deferred-pay contract charges no storage/service fee at signing or collection, despite the published band. (`contractFeeBandMenu` also omits it.)

**Exact fix:** Either call `deferredPayStorageFeeCents` when pricing/deferred-collecting a `deferred_pay` contract and include it in `forwardSettlementReceipt`, or remove the band/helper from the published contract-fee surface.

**Regression scenarios**
- Positive (if wired): a deferred-pay contract whose payment lands after Jan 1 shows the published fee in the receipt and ledger.
- Negative: `contractFeeBandMenu` and `forwardSettlementReceipt` never advertise a fee the engine does not charge.

---

## FWD-14 — Low — Observation contracts slice never appears after signing

**Where:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (condition on `state.extendedSystems?.marketSalePaths?.contracts`); `src/farmbench/engine/marketing-contracts.ts#signForwardContract` (does not increment the counter).

**Reality:** No code increments `marketSalePaths.contracts`, so the compact `slices.contracts` (fee bands, defaults, blacklist) is absent until a default/blacklist/appeal evidence exists. The open contract itself is only discoverable via the deadline wall (within 60 days) or an explicit `get_contract_terms` call.

**Exact fix:** Increment `marketSalePaths.contracts` in `signForwardContract` (and/or emit an open-contract row in `buildSalesObservationSlices` from `state.market.contracts`).

**Regression scenarios**
- Positive: after signing, `buildObservation` includes the contracts slice with published fee bands and the open contract count.
- Negative: an empty contract book keeps the slice absent.

---

## FWD-15 — Low — `get_contract_terms` row enabling tool ignores status

**Where:** `src/farmbench/tools/registry/quotes.ts#getContractTerms` (`enablingTool: 'roll_forward_contract'` always).

**Reality:** Settled/defaulted/relieved/cancelled contracts still advertise `roll_forward_contract`, which returns `PRECONDITION_FAILED`. A pending-payment contract would need `get_contract_settlement` / nothing.

**Exact fix:** Set the row `enablingTool` by status: `open → 'roll_forward_contract'`, `pending_payment → 'get_contract_settlement'`, closed/excused → omit.

**Regression scenarios**
- Positive: closed contract rows omit the roll hint; open rows keep it.
- Negative: no row advertises a tool that will reject it.

---

## FWD-16 — Low (informational) — Prompt's settlement-symbol attribution is stale

**Where:** prompt section 4 cites `src/farmbench/engine/market-sale-paths.ts#contractSettlementCents` and `#CONTRACT_FALLBACK_FACTOR` for forward delivery/default math.

**Reality:** `contractSettlementCents` is the specialty-contract payout helper (re-exported from `specialty-contracts.ts`, only internal caller `settle_specialty_contract`). `CONTRACT_FALLBACK_FACTOR = 0.8` is the no-open-contract harvest settlement factor (`timing-curves.ts#contractSettlementMode`, consumed by harvest/zone settlement). Neither prices forward delivery or default; the real authorities are `marketing-contracts.ts#settleDueForwardContracts`, `#contractCancelOutcome`, `#contractRollOutcome`, `FORWARD_PREMIUM_BPS`, `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT`, `MIN_PRICE_FEE_BPS`, and `calibrated-finance.ts#CONTRACT_FEE_BANDS` / `#FORWARD_TERM_BANDS`.

**Exact fix:** Correct the prompt's symbol attribution (documentation only; no source change).

**Regression scenarios**
- Positive: a forward settlement test asserts the real constants, not `contractSettlementCents`/`CONTRACT_FALLBACK_FACTOR`.
- Negative: a specialty-contract test continues to assert `contractSettlementCents`.

---

## Historical caveats (not open)

| ID | Status | Evidence |
|---|---|---|
| FWD-01 | **Not present** — `get_contract_terms` prices each row from `marketPrice(market, contract.cropId)` which routes through `marketCrop` | `quotes.ts#getContractTerms`, `markets.ts#marketPrice` |
| FWD-02 | **Not present** — `get_contract_terms` / `get_force_majeure` / `claim_force_majeure` read `state.forceMajeure`; caller booleans are `ignoredArgs` | `quotes.ts`, `compliance.ts`, `advanced-systems.ts` |
| FWD-03 | **Not present** — `namedDeadlines` uses `contract.deliveryYearIndex`, visible in the deadline wall | `observe-alerts.ts#namedDeadlines` |
| FWD-04 | **Informational** — see FWD-16 | above |
