# Findings and fixes - collateral and lien release

Re-ranked from current source. LIEN-01 is resolved. LIEN-02 is partially resolved (top-level
`rateBps` is persisted; the guarantee what-if rate remains caller-influenced). LIEN-03 was
informational. LIEN-04 is re-checked below.

Counts: Critical 0, High 1, Medium 3, Low 2.

---

## LIEN-05 - High - Pledged lots can be sold or consumed through unguarded outlets

**Where:** the sale primitive `src/farmbench/engine/markets.ts#sellSpotLot` does not consult
the lien guard; the guard is enforced per caller. Callers with no guard:
`src/farmbench/tools/registry/community.ts` `deliver_to_coop` (~726),
`trade_with_neighbour` (~1096) and `donate` (inventory decrement ~1470); 
`src/farmbench/tools/registry/advanced-systems.ts` `settle_negotiated_sale` (~732);
`src/farmbench/engine/lease-engine.ts` crop-share settlement (~1333).

**Why it matters:** a pledged asset is the lender's co-payee collateral. These outlets remove
or sell the same inventory without `lienSaleGuard`/`lienSaleStatusForLot`, so the pledge
marker is silently bypassed and the collateral is realized without a payoff/release. That is
a major collateral-compliance gap and economically exploitable (sell collateral, keep the
proceeds, never pay the lender). `lat.md/finance.md` claims donation asks the query; the
current `donate` handler does not.

**Fix:** centralize the gate in `sellSpotLot` (refuse pledged-unreleased lots unless an
explicit internal flag is set for non-agent disposals), or add the guard to each named
caller before any cash/inventory mutation. Keep `fishLienSaleGuard`'s derived-id behaviour as
the model for animal/product paths.

**Positive regression:** a pledged grain lot with no release is refused at
`deliver_to_coop`, `trade_with_neighbour`, `settle_negotiated_sale` and `donate` with
`SALE_REQUIRES_LIEN_RELEASE` and the next enabling tool; inventory and cash are unchanged.
**Negative regression:** an unpledged lot and a released pledged lot sell normally through
the same outlets; a released lot is not refused.

---

## LIEN-06 - Medium - A blocked sale can permanently mark a collateral-sale covenant breach

**Where:** `withCovenantMarker(state, COVENANT_COLLATERAL_SALE_MARKER)` on the lien refusal in
`tools/registry/markets.ts` (~752), `markets-specialty.ts` (~960), `machinery.ts` (~1512),
`structures.ts` (~221), `leases.ts` (~1083), `logistics.ts` (~1495). Other guarded outlets do
not write it.

**Why it matters:** the marker `collateral_sold_without_consent` feeds the
`no_collateral_sale_without_consent` covenant (`lender.ts#covenantInputsFromState`), but it is
written when the sale is **blocked**, i.e. when nothing was sold. Six outlets do it and the
rest do not, so the same blocked action has different covenant consequences depending on the
outlet, and an actual unguarded sale (LIEN-05) leaves no marker. The marker is never cleared.

**Fix:** do not mark a breach on a refused sale. If an attempt should be recorded, use a
separate, dated `collateral_sale_attempt:<year>:<day>:<id>` marker with an explicit covenant
rule, applied consistently at every outlet and cleared on release. Ensure an actual sale
without consent sets the breach marker.

**Positive regression:** a blocked sale leaves the covenant clean at every outlet.
**Negative regression:** a sale through an unguarded path (after the fix) or a sale of
released collateral with consent does not mark a breach; a true unauthorized sale does.

---

## LIEN-07 - Medium - Pledge does not persist which loan it secures; payoff always targets the operating line

**Where:** `tools/registry/finance-credit.ts` `pledge_collateral` reads `loanId` but only
echoes it in the `COLLATERAL_PLEDGED` notice; the marker is
`collateral_pledge:<collateralId>` (`lender.ts#recordCollateralPledge`). `pay_off_lien` pays
`accountBalanceCents(state.ledger,'operating_loan')` and marks the collateral regardless of
the loan.

**Why it matters:** collateral can be pledged against a term loan (or merely with a loan id
supplied), yet a release is authorised by paying the operating line only. Conversely, paying a term loan does not
mark any collateral payoff. The binding between collateral and secured debt is lost, so
release is not actually payoff-gated for the debt it secures.

**Fix:** persist the secured loan id (e.g. `collateral_pledge:<loanId>:<collateralId>` or a
`collateral_lien:<collateralId>` funds/record with `loanId` and amount), and have
`pay_off_lien` pay that loan's balance (operating line or term loan) before writing the
payoff marker. Backward-compatible read of the legacy marker.

**Positive regression:** collateral pledged against a term loan cannot be released until that
term loan's balance is paid, and the payoff posts against it.
**Negative regression:** a legacy pledge with no loan id still releases after the operating
line is paid; releasing one collateral does not mark another.

---

## LIEN-08 - Medium - Warehouse receipts can be filed for unstored inventory

**Where:** `src/farmbench/engine/lender.ts#recordWarehouseReceipt` checks only that the lot id
exists; `#resolveCollateralValueCents` then accepts the lot purely on the receipt.

**Why it matters:** the tool and docs say "stored grain lot", but a lot with no
`storageStructureId` (e.g. freshly harvested, in transit) can receive a receipt and become
eligible collateral. That inflates the borrowing base against unstored, unverifiable grain.

**Fix:** require `lot.storageStructureId` to be a real storage structure (and optionally a
positive stored quantity) before recording the receipt; return a specific refusal with the
`store_grain`-style enabling tool otherwise.

**Positive regression:** a stored lot gets a receipt and pledges; an unstored lot is refused
with a specific code and no marker.
**Negative regression:** a lot already receipted stays idempotent; a stored lot that later
loses its storage assignment does not silently keep counting (derive eligibility at read).

---

## LIEN-09 - Low - `whatIf` guarantee rate is caller-influenced in a top-level object

**Where:** `src/farmbench/tools/registry/finance.ts#get_lender_status` (`whatIf` branch:
`baseRateBps = numberArg(input,'baseRateBps',0)`; `extras.guarantee` is spread top-level).

**Why it matters:** the readout is read-only and labelled `basis: 'hypothetical'`, but the
`guarantee.effectiveRateBps` object sits outside the `hypothetical` block, so a caller-supplied
`baseRateBps` appears as if it were a recorded lender term. Top-level `rateBps` itself is now
persisted (LIEN-02 partially resolved).

**Fix:** put the guarantee pricing inside `hypothetical` when `whatIf`, and ignore
`baseRateBps` outside `whatIf` (already done).

**Positive regression:** without `whatIf`, `guarantee` is absent or uses a persisted base rate.
**Negative regression:** with `whatIf` and a caller `baseRateBps`, the value appears only under
`hypothetical` and never as a recorded term.

---

## LIEN-10 - Low - Alias schema drift: `record_lien_release` lacks `loanId`

**Where:** the generated common vocabulary includes `loanId` for `record_collateral_pledge`
and `pay_off_lien` but not for `record_lien_release` (JSON fallback table); the release
handler does not read `loanId`.

**Why it matters:** the two prompt-cited aliases should be symmetric. Today it is harmless
because the release handler ignores `loanId`, but a provider sending it to the alias gets a
schema rejection while the canonical tool accepts it.

**Fix:** add `loanId`/`loan_id` to the release alias schema (and read it if LIEN-07 persists
the loan binding), or document the asymmetry.

**Positive regression:** `record_lien_release` accepts `loanId` like its sibling alias.
**Negative regression:** no other key set changes; the canonical `release_lien` behaviour is
unchanged.
