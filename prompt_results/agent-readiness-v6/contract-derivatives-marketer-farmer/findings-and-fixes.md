# Findings and fixes

Re-derived from current source on 2026-12-29 for `prompts/scenario-prompts/35-contract-derivatives-marketer-farmer.md`.

Evidence class: **`source-verified`** only. No runtime probe was run; the prior implementation notes are treated as historical hints, and the V35-02 "hedge constraints not enforced" note was independently re-confirmed at source.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, or money mint) → **High** → **Medium** → **Low**.

---

## F-01 — Critical — forward-contract moisture rejection overflows the invariant

**Where:** `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (the `moistureRejectedQuantity += lot.quantity` branch) and the contract invariant in `src/farmbench/engine/state/invariants.ts` (`reconciledQuantity = delivered + shrink + moistureRejected`).

**What happens:** For a contract with `maxMoisturePct`, any lot wetter than the cap adds the entire `lot.quantity` to `moistureRejectedQuantity` without capping to the contract's remaining quantity. `excusedQuantity` is capped for shortfall, but the stored `moistureRejectedQuantity` is not. Example: contract 100 bu, one 300 bu wet lot → `moistureRejectedQuantity=300`, `shortfallQuantity=0`, status `settled`, invariant requires `delivered + shrink + 300 == 100`, fails. Because `tick.ts` calls `assertStateInvariants`, the throw happens inside the tick (harness fault) or the dispatcher rejects with `INVARIANT_VIOLATION`.

**Fix:** In the branch, cap the rejection to the remaining contractual quantity, e.g.
`moistureRejectedQuantity += Math.min(availableQuantity, Math.max(0, contract.quantity - grossDeliveredQuantity - moistureRejectedQuantity));`
(or track a `remainingToAccount` counter and decrement it for rejected, delivered and shrunk quantity), so the reconciliation identity always holds.

**Regression scenarios**
- Positive: contract 100 bu with `maxMoisturePct` 15; wet lot 300 bu (20% moisture), no dry lot. Delivery settles, `moistureRejectedQuantity` is 100 (not 300), `shortfallQuantity=0`, invariant passes, one receipt.
- Negative: contract 100 bu; two wet lots 60 + 60 bu. Must not throw `INVARIANT_VIOLATION`; result must be a closed contract whose `delivered + shrink + moistureRejected == quantity`.

---

## F-02 — High — buyer-default / collection / appeal loop is unreachable

**Where:** `src/farmbench/engine/marketing-contracts.ts#buyerDefaultKey`, `#settleDueForwardContracts` (duePayments `buyerDefaults` branch), `#clearBuyerDefaultMarkers`; `src/farmbench/tools/registry/market-channels.ts` `appeal_contract_default`.

**What happens:** The whole buyer-default haircut (50%), blacklist write, standing hit, `BUYER_DEFAULT`/`BUYER_DEFAULT_WRITE_OFF` notices, delayed collection and `appeal_contract_default` recovery are gated on a `buyer_default:<contractId>` entry in `state.programsState.applications`. No registered tool writes that entry. `blacklistedBuyers` is only written by that same branch, so the appeal handler's precondition (buyer is blacklisted) is never satisfied by a buyer default. The buyer-default capability is dead code from the public surface.

**Fix:** Add the production trigger that stamps `buyerDefaultKey(contract.id)` at the deferred-payment due date when the buyer fails to pay (e.g. a seeded buyer-solvency check in `settleDueForwardContracts`, or an explicit workflow/tool that records buyer non-payment and writes the marker), and document the enabling path in `lat.md/marketing-channels.md`. Alternatively, remove the dead branch and its advertised appeal from the provider documentation until a trigger exists.

**Regression scenarios**
- Positive: deferred-pay contract due with a recorded buyer non-payment marker → 50% haircut posted (cash + marketing debit + receivables credit), buyer blacklisted, standing −25, `BUYER_DEFAULT` notice, appeal becomes admissible and a granted appeal clears the blacklist/marker/standing.
- Negative: deferred-pay contract due with no failure marker → full receivable paid, no blacklist write, `appeal_contract_default` returns `VALIDATION_ERROR` ("buyer is not blacklisted").

---

## F-03 — Medium — physical-grain hedge constraint is not enforced (V35-02 confirmed)

**Where:** `src/farmbench/engine/options.ts#openOptionPosition`, `#settleOptionPosition`; handlers `open_option`/`settle_option`/`get_options` in `src/farmbench/tools/registry/advanced-systems.ts`.

**What happens:** No code path binds an option position (side/quantity/crop) to physical grain inventory, contracted deliverable quantity, or unhedged exposure. A persona instructed to use options only as a hedge can open an arbitrarily large naked position, and neither open nor settlement enforces the constraint.

**Fix:** Either (a) add a coverage gate in `open_option` and `settle_option` that derives eligible exposure from persisted state (unpriced inventory of the underlying crop plus open contract quantity) and rejects a short-call / long-put beyond it with a specific code, or (b) explicitly document that options are unrestricted instruments and stop representing them as constrained hedges. Add the eligible exposure to `get_options`.

**Regression scenarios**
- Positive: exposure of 10,000 bu corn; short call for 5,000 bu is allowed; short call for 12,000 bu is rejected with a hedge-coverage code naming the next enabling tool.
- Negative: zero physical/contracted exposure; any naked short option is rejected and no premium/margin postings occur.

---

## F-04 — Medium — Night option margin calls debit cash with no funding gate or cure

**Where:** `src/farmbench/engine/market-system.ts#postOptionMarginCalls`.

**What happens:** A short option below maintenance posts `margin` debit / `cash` credit irrespective of available cash, driving `finance.cashCents` negative. Unlike futures (`enforceFuturesMaintenance` → margin-call deadline → forced liquidation), there is no cure window, funding check or liquidation path. `optionMarginCallCents` also always uses `OPTION_MAINTENANCE_MARGIN_RATE` (20%) against 15–18% posted margin, so an adverse move can silently overdraw cash.

**Fix:** Mirror the futures maintenance pattern: record a margin-call deadline and enabling tool (`deposit_option_margin` or `deposit_futures_margin` reuse), and only post a cure or accrue to `accounts_payable` when cash is insufficient; force-close the short option after the cure window. At minimum gate the cash credit on available cash and emit a notice.

**Regression scenarios**
- Positive: short option below maintenance with cash ≥ due → margin call posted once, notice emitted, position margin updated.
- Negative: short option below maintenance with cash 0 → no negative cash; a margin-call deadline notice with enabling tool is recorded, and a cure deposit resumes the position.

---

## F-05 — Medium — rolling a `deferred_pay` contract can create an invalid payment/delivery ordering

**Where:** `src/farmbench/tools/registry/advanced-systems.ts` `roll_forward_contract`; invariant `deferredTermsInvalid` in `src/farmbench/engine/state/invariants.ts`.

**What happens:** The roll changes `deliveryDay`/`deliveryYearIndex` but leaves `paymentDay`/`paymentYearIndex` untouched. Rolling a deferred-pay contract to a day at/after its payment day (or into the next year) produces a contract that violates the invariant (`paymentYearIndex` must be > delivery year, or same year with paymentDay > deliveryDay). The dispatcher then returns an opaque `VALIDATION_ERROR / INVARIANT_VIOLATION` instead of an actionable contract error.

**Fix:** In `roll_forward_contract`, when `contract.type === 'deferred_pay'`, either refuse the roll with a specific code when the new delivery is not before payment time, or roll `paymentYearIndex`/`paymentDay` forward consistently with the new delivery date (e.g. shift by the same delta and re-validate).

**Regression scenarios**
- Positive: deferred-pay contract delivery day 90, payment day 150; roll delivery to day 120 (before payment) → accepted, invariant holds.
- Negative: roll delivery to day 200 → returns an explicit validation error (no state change, no `INVARIANT_VIOLATION`), or advances payment terms so the invariant holds.

---

## F-06 — Low — forecast limit and count-based ID drift

**Where:** `src/farmbench/engine/marketing-plan.ts#FORECAST_SUBMISSION_LIMIT` (400), doc `lat.md/marketing-channels.md` (says 500), `src/farmbench/tools/registry/info-economy.ts` `submit_forecast` (id `FC-<year>-<day>-<length+1>`).

**What happens:** Two drifts: the code retains 400 submissions while the doc says 500; and the id uses the array length, so with more than 400 submissions on one day the `length+1` value repeats after the slice, producing duplicate `state.forecasts` ids that `assertForecasts` rejects as `INVARIANT_VIOLATION`.

**Fix:** Use a monotonic persisted/scan sequence for forecast ids (same `nextMonotonicSequence` pattern used for `OPT-`/`FWD-`), and align the doc constant with `FORECAST_SUBMISSION_LIMIT` (or change the constant to 500).

**Regression scenarios**
- Positive: submit 401 forecasts on one day → all ids unique, newest 400 retained, invariant passes.
- Negative: re-run the same submission sequence → no duplicate id and no invariant rejection.

---

## F-07 — Low — deferred-pay storage fee band has no caller

**Where:** `src/farmbench/engine/calibrated-finance.ts#deferredPayStorageFeeCents`; `src/farmbench/engine/marketing-contracts.ts#signForwardContract` / `#settleDueForwardContracts`.

**What happens:** `CONTRACT_FEE_BANDS.deferredPayStorage` (5 c/bu/month) and its helper are published, but no signing or settlement path charges it. A deferred-pay contract carries no storage revenue/cost.

**Fix:** Call `deferredPayStorageFeeCents` at deferred-pay signing (or settlement) with the persisted payment lag and Jan-1 rule, posting the fee; or remove the band/helper and stop advertising it.

**Regression scenarios**
- Positive: deferred-pay contract payment before Jan 1 with a 2-month lag charges 10 c/bu; payment after Jan 1 charges 0.
- Negative: an omitted/zero quantity or zero lag yields no posting; no double charge on settlement.

---

## F-08 — Low — option `contract_size` is not enforced

**Where:** `src/farmbench/catalog/data/options/contracts.json`; `src/farmbench/engine/options.ts#openOptionPosition` / `optionMarginCents` / `optionPremiumCentsPerUnit`.

**What happens:** Contracts publish `contract_size: 5000`, but `open_option` accepts any positive integer quantity as per-bushel exposure and never enforces lot multiples or a lot size. Agents cannot tell from the success payload whether quantity means contracts or bushels.

**Fix:** Validate `quantity % contract.contract_size === 0` (or define quantity as contracts and multiply internally), and echo the resolved bushel quantity in the open/settle payloads.

**Regression scenarios**
- Positive: quantity 5000 (one lot) accepted; underlying exposure reported as 5,000 bu.
- Negative: quantity 1 rejected with `VALIDATION_ERROR` naming `contract_size`.

---

## F-09 — Low — `sign_marketing_contract` silently ignores a schema-advertised price field

**Where:** `src/farmbench/tools/registry/markets.ts` `sign_marketing_contract`; exported schema (inherits `priceCentsPerBu` from the common key set).

**What happens:** The handler rejects `price`/`priceCents` but not `priceCentsPerBu`; a caller passing the advertised `priceCentsPerBu` gets an engine-priced contract with no `ignoredArgs` disclosure.

**Fix:** Treat `priceCentsPerBu` as an ignored price input (echo it in `ignoredArgs`) or reject it at the boundary, matching the existing `price`/`priceCents` guard.

**Regression scenarios**
- Positive: call with `priceCentsPerBu: 999` → engine-priced contract, `ignoredArgs` includes `priceCentsPerBu`.
- Negative: call with no price → same engine price, no spurious `ignoredArgs`.

---

## F-10 — Low — `get_profit_levers` exposes no options hedge lever

**Where:** `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`; `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`.

**What happens:** The lever menu lists `contract_sale` (`sign_marketing_contract`) and `hedge_futures` (`buy_futures`) but no options instrument, so the persona's options hedge is not discoverable through the advertised profit discovery read.

**Fix:** Add an `options_hedge` opportunity entry pointing at `open_option` with availability tied to catalog options and positive market price.

**Regression scenarios**
- Positive: `get_profit_levers` with an options catalog and open market includes the options lever with its enabling tool.
- Negative: no options catalog → the lever is absent, not advertised as available.

---

## Notes on resolved items

- The task note "V35-01: repeated-settlement money-mint closed; margin deposits settle once" is consistent with the current source: futures/option settlement helpers are expiry/status-gated and margin movement is a balanced cash↔margin transfer (`settleExpiredFutures`, `futuresSettlementEntries`, `optionSettlementCashFlowCents`). Re-confirmed as **source-verified**, not runtime-probed.

