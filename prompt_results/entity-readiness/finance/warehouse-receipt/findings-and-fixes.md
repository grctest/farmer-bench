# Findings and fixes — warehouse receipt

Counts: **0 Critical, 0 High, 2 Medium, 3 Low.**
Evidence setup: seed 42, current ruleset, `standard diversified farm`, 365 days. Runtime not re-probed.

---

## WR-01 — Warehouse receipt is not restricted to stored grain (Medium, source-verified)

**Where:** `src/farmbench/engine/lender.ts#recordWarehouseReceipt` (`lender.ts:169-189`), reached from `src/farmbench/tools/registry/finance-credit.ts:1314`.

**What:** the only lot check is `state.inventory.find(id)`. A receipt can be filed on any inventory lot (processed goods, feed, hay, a zero-quantity lot) and that lot then enters `grainWithReceiptsCents` (`lender.ts:237-242`) and can be pledged for a 60% advance. The tool description says "stored grain lot", but no product/unit/quantity/storage check enforces it.

**Why it matters:** collateral eligibility is broader than the published instrument, so a non-grain or empty lot can inflate the borrowing base and the advance.

**Exact fix:** in `recordWarehouseReceipt`, before the applications check, require `lot.quantity > 0`, `lot.unit === 'bu'`, a grain product (e.g. the catalog grain category or an explicit `GRAIN_PRODUCT_IDS` set) and a real storage structure; return a typed refusal (e.g. `INELIGIBLE_RECEIPT_LOT`) with `enablingTool` rather than throwing.

**Regression scenarios:**
- Positive: receipt + pledge a 100 bu corn lot → `OK`, `grainWithReceiptsCents = lot.valueCents`, advance = 60%.
- Negative: receipt a zero-quantity or processed-good lot → refused with `INELIGIBLE_RECEIPT_LOT`, no applications marker, borrowing base unchanged.

---

## WR-02 — Pledged grain can be consumed outside the lien-guarded sale outlets (Medium, source-verified)

**Where:** `src/farmbench/engine/lender.ts#lienSaleGuard` (`lender.ts:815`) has callers only in sale/settlement tools; `src/farmbench/tools/registry/inputs.ts#mix_tmr` (`inputs.ts:653-740`) and `src/farmbench/engine/value-added-processing.ts` consume inventory via `consumeInventoryQuantity` (`storage-logistics.ts:864`) without any lien check.

**What:** a receipted and pledged grain/feed lot can be mixed into TMR or processed into finished goods. The lot is consumed, but the `collateral_pledge:<id>` marker and the collateral-value funds key remain. The lien is not a binding lock on the asset, only on sale outlets.

**Why it matters:** the borrower can destroy or transform pledged collateral without a release, leaving a lien on a vanished lot and borrowing headroom that no longer corresponds to an asset.

**Exact fix:** at the inventory-consumption seam (or at the start of `mix_tmr` and value-added batch creation), for every source lot call `lienSaleGuard(applications, lot.id)` and refuse with `SALE_REQUIRES_LIEN_RELEASE`/`enablingTool:'pay_off_lien'` unless a lien release exists.

**Regression scenarios:**
- Positive: unpledged feed lot → `mix_tmr` succeeds and consumes the lot.
- Negative: pledge the same lot, then `mix_tmr` → refused `SALE_REQUIRES_LIEN_RELEASE`, lot and pledge unchanged.

---

## WR-03 — `pledgedSaleAllowed` omits the enabling tool (Low, source-verified)

**Where:** `src/farmbench/engine/lender.ts#pledgedSaleAllowed` (`lender.ts:855-867`).

**What:** the bare predicate returns `{allowed:false, code, reason}` with no `enablingTool`. `lienSaleGuard` adds `'pay_off_lien'` (`lender.ts:824`), and the public engine exports `pledgedSaleAllowed` directly (`public/engine.ts:701`), so a direct caller gets no next-tool guidance.

**Why it matters:** agent friction and inconsistent rejection payloads between the wrapper and the exported helper.

**Exact fix:** add `enablingTool: 'pay_off_lien'` to the refusal in `pledgedSaleAllowed`, or stop exporting the bare predicate and export only `lienSaleGuard`.

**Regression scenarios:**
- Positive: `lienSaleGuard(['collateral_pledge:L-1'],'L-1').enablingTool === 'pay_off_lien'`.
- Negative: unpledged id → `{allowed:true}` with no `code`/`enablingTool`.

---

## WR-04 — Stale caveat: receipt observation view (Low, source-verified)

**Where:** prompt note "WR-04 no receipt observation view"; current `src/farmbench/engine/observe.ts:2897-2910`.

**What:** `lenderObservation` publishes `pledgedLots` with `warehouseReceipt`, `payoffReady`, `lienReleased`, plus `receiptedGrainCents`, `advanceCents` and `payoffEnablingTool`. The caveat no longer matches source.

**Why it matters:** stale audit notes mislead future reviewers into re-reporting a closed gap.

**Exact fix:** update the implementation note to mark WR-04 resolved; no source change.

**Regression scenarios:**
- Positive: observation for a pledged receipted lot includes `warehouseReceipt:true`.
- Negative: no pledge/breach/default → `observation.lender` is `undefined`.

---

## WR-05 — Receipt response reports book value that collateral may refuse (Low, source-verified)

**Where:** `src/farmbench/tools/registry/finance-credit.ts:1328` returns `valueCents: lot.valueCents`; `src/farmbench/engine/lender.ts#collateralOutletLotDecision` (`lender.ts:199-229`) can return `valueCents: 0` for a refused/contaminated lot, and `resolveCollateralValueCents` returns `null` (`lender.ts:737-742`).

**What:** `record_warehouse_receipt` echoes the book value even when the lot would pledge zero, so the response can overstate the advanceable value.

**Why it matters:** the agent may file a receipt expecting collateral that `pledge_collateral` then refuses (`UNKNOWN_COLLATERAL`), a confusing but non-destructive mismatch.

**Exact fix:** return `resolveCollateralValueCents(next, lotId) ?? 0` as `valueCents`, and include `pledgeable` / `enablingTool` accordingly.

**Regression scenarios:**
- Positive: healthy corn lot → `valueCents` equals the lot value and pledge succeeds.
- Negative: refused/contaminated lot → `valueCents:0`, `pledgeable:false`, pledge later returns `UNKNOWN_COLLATERAL`.
