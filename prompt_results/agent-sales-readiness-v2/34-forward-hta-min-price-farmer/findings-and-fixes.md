# Findings and fixes - 34 forward HTA min-price farmer

Severity-ranked, source-verified findings. **No runtime probe was run in this batch.** See [verification.md](verification.md).

Counts: **0 High, 5 Medium, 4 Low, 0 Critical.**

---

## Medium

### P34-01 - HTA and basis lock fees are published but never charged

- **Evidence class:** source-verified (live-caller chain plus scan).
- **Evidence:** `contractFeeBandMenu` lists `hta_lock` and `basis_lock` (`src/farmbench/engine/marketing-contracts.ts:57-90`); observation quotes them (`src/farmbench/engine/observe-views.ts:1330-1335`). `priceHtaContract` posts no ledger entry (`marketing-contracts.ts:725-828`) and the basis branch of `signForwardContract` posts none (`:592-599`). A reference scan finds `htaLockFeeCentsPerBu` and `basisLockFeeCentsPerBu` only in the menu, advice, observation and calibration definitions. Only min-price signing (`:623-655`), roll (`src/farmbench/tools/registry/advanced-systems.ts:1360-1405`), cancel (`:1690-1755`) and force-majeure relief (`marketing-contracts.ts:1029-1049`) actually post fees.
- **Why it matters:** the advertised fee bands overstate the cost of HTA/basis contracts and no ledger line records them.
- **Exact fix:** post the lock fees at `price_hta` and basis signing behind once keys, or remove those menu rows and their observation entries.
- **Positive regression:** pricing an HTA charges exactly one lock fee (or the menu omits it).
- **Negative regression:** a second `price_hta` on the same contract is still refused.

### P34-02 - Shortfall buyback payable is transient and its lien has no consumer

- **Evidence class:** source-verified (live-caller chain plus scan).
- **Evidence:** the penalty posts `marketing` debit / `accounts_payable` credit and immediately `accounts_payable` debit / `cash` credit (`marketing-contracts.ts:1328-1372`). The scheduled `contract_buyback_lien` (`:1408-1423`) is never read or settled anywhere in `src/` (single reference at the writer), and `lienSaleGuard` reads pledged collateral applications, not scheduled items (`src/farmbench/engine/lender.ts`).
- **Why it matters:** the notice claims the crop sales are liened, but no gate enforces it and no payable remains to plan around.
- **Exact fix:** either keep the payable outstanding and retire it through a settlement tool with an enforced lien, or remove the payable/lien lines and state the buyback is paid immediately.
- **Positive regression:** after a shortfall either an outstanding payable + enforced lien exists, or neither is recorded.
- **Negative regression:** the cash buyback still posts once.

### P34-03 - Moisture rejection is unbounded and can zero `deliveredQuantity`

- **Evidence class:** source-verified (live-caller chain plus arithmetic).
- **Evidence:** `moistureRejectedQuantity += lot.quantity` for every wet lot (`marketing-contracts.ts:1199-1206`); `excusedQuantity = min(contract.quantity, moistureRejectedQuantity)` (`:1299-1302`); when shortfall is zero, `deliveredQuantity` is overwritten to `contract.quantity - excusedQuantity` (`:1303-1310`). A wet 1,000-bu lot against a 10-bu contract excuses it entirely; a later dry delivery is paid but `deliveredQuantity` becomes 0 while the receipt gross is positive.
- **Why it matters:** `get_contract_settlement` and roll/cancel remaining-quantity reads (`advanced-systems.ts:1350-1353`, `:1676-1679`) see wrong delivered quantities.
- **Exact fix:** bound rejected quantity to the remaining contract quantity and derive `deliveredQuantity` from paid deliveries instead of overwriting it.
- **Positive regression:** a mixed wet/dry delivery records the paid quantity.
- **Negative regression:** a fully wet delivery is still excused without a default.

### P34-04 - `sample`-grade lots bypass the contract price

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** settlement passes a state-derived price to `sellSpotLot` (`marketing-contracts.ts:1260-1278`), but `sellSpotLot` uses the elevator quote whenever `effectiveGradeForLot(lot) === 'sample'` (`src/farmbench/engine/markets.ts:1031-1038`). The contract stores the delivered quantity without recording the shortfall in price. `qualityAdjustedPriceCents` also uses the raw `lot.grade`, not the effective grade (`marketing-contracts.ts:1256-1259`).
- **Why it matters:** a locked contract is not locked for sample lots, and the receipt does not disclose the override.
- **Exact fix:** resolve the effective grade before pricing, and record the settled price and any override on the contract; or pass the contract price as `authoritativePriceCentsPerUnit` when the lock is meant to survive (documented anti-mint trade-off).
- **Positive regression:** the contract's `settlementCents` equals the cash posted for a sample lot.
- **Negative regression:** a caller price still cannot raise the payout.

### P34-05 - Buyer nonpayment is unreachable and a checked-in test expects an unwritten marker

- **Evidence class:** source-verified (scan plus test source).
- **Evidence:** the deferred-payment haircut reads `buyer_default:<contract>` (`marketing-contracts.ts:855-857`), but no production code writes that marker (reference scan across `src/`); `lat.md/marketing-channels.md` says buyer nonpayment is not yet reachable. `tests/unit/engine/p0-contracts-integrity.test.ts:139-170` expects a seller shortfall to write the marker, which the shortfall branch (`marketing-contracts.ts:1373-1448`) does not.
- **Why it matters:** the buyer-default haircut, blacklist and appeal path are dead, and the test/source pair disagree.
- **Exact fix:** either implement a buyer-nonpayment writer (and a way for it to occur) or remove the dead reads; reconcile the test expectation.
- **Positive regression:** if kept, a buyer default produces exactly one marker, one haircut and one appeal path.
- **Negative regression:** a seller shortfall does not blacklist the buyer.

---

## Low

### P34-06 - Forward premium covers only `forward` (and the min-price band)

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `FORWARD_PREMIUM_BPS` is applied in `forwardOfferPriceCents` (`marketing-contracts.ts:395-408`), used for `forward` and the min-price band centre (`:564-602`); `hta`, `basis` and `deferred_pay` sign at spot.
- **Why it matters:** if the premium is meant to be a forward-family term, three variants miss it.
- **Exact fix:** document the scope or apply it consistently.
- **Positive regression:** the documented variants price the documented premium.
- **Negative regression:** a caller price still cannot change the stored price.

### P34-07 - `get_contract_terms` throws when a contract crop has no spot quote

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** each row calls `forwardOfferPriceCents(spotCents)` (`src/farmbench/tools/registry/quotes.ts:737-744`), which throws for a non-positive spot (`marketing-contracts.ts:396-400`).
- **Why it matters:** one unquoted contract breaks the whole read tool.
- **Exact fix:** return `offerCents: null` when spot is not positive.
- **Positive regression:** the tool returns rows for an unquoted crop.
- **Negative regression:** a quoted crop still shows the offer.

### P34-08 - Receipt `grossCents` includes the penalty

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `grossCents: revenueCents + penaltyCents` while `netCents = revenueCents - penaltyCents` (`marketing-contracts.ts:1474-1484`).
- **Why it matters:** the "gross" line is neither gross revenue nor a cost; it cannot be reconciled from the other receipt lines without knowing the penalty.
- **Exact fix:** set `grossCents = revenueCents` and keep `penaltyCents` separate (the interface already has it).
- **Positive regression:** `gross - penalty = net` on the receipt.
- **Negative regression:** a no-shortfall receipt is unchanged.

### P34-09 - No 365-day evidence for the four variants

- **Evidence class:** source-verified (checked-in artifact plus test source).
- **Evidence:** `docs/reference/scripted-year-baseline.json` (seed 1, 365 days) has no forward/HTA/basis/min-price mechanic scenario; the unit tests covering them were not run in this batch, and one (`p0-contracts-integrity`) conflicts with source (P34-05).
- **Why it matters:** the prompt's full-season claim is not regression-protected.
- **Exact fix:** add the probe described in [stage-08-settlement-and-evidence.md](stage-08-settlement-and-evidence.md) as a reference scenario.
- **Positive regression:** the artifact records one contract per variant with its settled cash.
- **Negative regression:** existing reference scenarios stay unchanged.
