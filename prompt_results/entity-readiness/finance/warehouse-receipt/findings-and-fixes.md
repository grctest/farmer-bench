# Findings and fixes — warehouse receipt

Counts: **0 Critical, 0 High, 2 Medium, 3 Low.** After the enhancement pass: **0 Critical, 1 High, 3 Medium, 4 Low.**
Evidence setup: seed 42, current ruleset, `standard diversified farm`, 365 days. Runtime not re-probed.

---

## WR-01 — Warehouse receipt is not restricted to stored grain (Medium, source-verified)

**Where:** `src/farmbench/engine/lender.ts#recordWarehouseReceipt` (`lender.ts:169-189`), reached from `src/farmbench/tools/registry/finance-credit.ts:1314`.

**What:** the only lot check is `state.inventory.find(id)`. A receipt can be filed on any inventory lot (processed goods, feed, hay, a zero-quantity lot) and that lot then enters `grainWithReceiptsCents` (`lender.ts:237-242`) and can be pledged for a 60% advance. The tool description says "stored grain lot", but no product/unit/quantity/storage check enforces it.

**Why it matters:** collateral eligibility is broader than the published instrument, so a non-grain or empty lot can inflate the borrowing base and the advance.

Re-verified: `lender.ts:169-189` still checks only lot existence (`state.inventory.find`), and `lender.ts:236-242` still feeds every receipted lot into `grainWithReceiptsCents` (source-verified).

**Exact fix:** in `recordWarehouseReceipt`, before the applications check, require `lot.quantity > 0`, `lot.unit === 'bu'`, a grain product (e.g. the catalog grain category or an explicit `GRAIN_PRODUCT_IDS` set) and a real storage structure; return a typed refusal (e.g. `INELIGIBLE_RECEIPT_LOT`) with `enablingTool` rather than throwing.

Fix assessment: **Needs improvement.** The quantity/unit/product checks match existing conventions (`market-system.ts:496` already treats `lot.unit === 'bu'` as the grain-lot discriminator), but requiring a `state.structures` entry would reject legitimately stored grain (elevator/off-farm/rented storage, and hauled lots whose `storageStructureId` is `'elevator'`) - gate on `lot.storageStructureId`/storage capacity instead, or drop that clause. Also prefer a returned `{code}` envelope over a throw so the handler does not depend on the `try/catch` at `finance-credit.ts:1313-1321`.

**Regression scenarios:**
- Positive: receipt + pledge a 100 bu corn lot → `OK`, `grainWithReceiptsCents = lot.valueCents`, advance = 60%.
- Negative: receipt a zero-quantity or processed-good lot → refused with `INELIGIBLE_RECEIPT_LOT`, no applications marker, borrowing base unchanged.

---

## WR-02 (Medium, corrected) — Pledged grain can be consumed outside the lien-guarded sale outlets

**Where (corrected):** `src/farmbench/engine/lender.ts#lienSaleGuard` (`lender.ts:815`) is now called from many outlets and paths (spot, elevator, forward, market system, specialty, manure haul, power export, machinery/auction, leases, structures, perennial blocks, diversification), not "only sale/settlement tools". The unguarded consumption seams remain: `src/farmbench/tools/registry/inputs.ts#mix_tmr` is now at `inputs.ts:606-1188` and consumes source lots inline at `inputs.ts:1086-1100`; `src/farmbench/engine/value-added-processing.ts:775` consumes via `consumeInventoryQuantity` (`storage-logistics.ts:864`); `forage.ts:728,760` (spoilage/combustion) and `flower-enterprise.ts:521` also remove inventory without a lien check.

**What:** a receipted and pledged grain/feed lot can be mixed into TMR or processed into finished goods. The lot is consumed, but the `collateral_pledge:<id>` marker and the collateral-value funds key remain. The lien is not a binding lock on the asset, only on the outlets that remember to call it. (NEW-02 records the sale outlets that do not call it at all.)

**Why it matters:** the borrower can destroy or transform pledged collateral without a release, leaving a lien on a vanished lot and borrowing headroom that no longer corresponds to an asset.

**Exact fix:** at the inventory-consumption seam (or at the start of `mix_tmr` and value-added batch creation), for every source lot call `lienSaleGuard(applications, lot.id)` and refuse with `SALE_REQUIRES_LIEN_RELEASE`/`enablingTool:'pay_off_lien'` unless a lien release exists.

Improved fix: put the check in one shared helper that both `consumeInventoryQuantity` callers and the inline `mix_tmr` reduction use (e.g. `consumeUnpledgedInventory(state, lotId, qty)`), rather than duplicating the guard per handler. This collides with NEW-02's fix: the same centralization should also cover `sellSpotLot`, otherwise two reports will each add their own guard. Regression scenarios additionally: pledged lot consumed by spoilage/combustion Night pass is refused (or the pledge is written down in the same step) so the funds key cannot outlive the lot.

**Regression scenarios:**
- Positive: unpledged feed lot → `mix_tmr` succeeds and consumes the lot.
- Negative: pledge the same lot, then `mix_tmr` → refused `SALE_REQUIRES_LIEN_RELEASE`, lot and pledge unchanged.

---

## WR-03 — `pledgedSaleAllowed` omits the enabling tool (Low, source-verified)

**Where:** `src/farmbench/engine/lender.ts#pledgedSaleAllowed` (`lender.ts:855-867`).

**What:** the bare predicate returns `{allowed:false, code, reason}` with no `enablingTool`. `lienSaleGuard` adds `'pay_off_lien'` (`lender.ts:824`), and the public engine exports `pledgedSaleAllowed` directly (`public/engine.ts:701`), so a direct caller gets no next-tool guidance.

**Why it matters:** agent friction and inconsistent rejection payloads between the wrapper and the exported helper.

Re-verified: `lender.ts:855-867` still returns `{allowed:false, code, reason}` with no `enablingTool`; `lienSaleGuard` adds it at `lender.ts:824`; `pledgedSaleAllowed` is exported at `public/engine.ts:701` and `public/engine-finance.ts:168` (source-verified).

**Exact fix:** add `enablingTool: 'pay_off_lien'` to the refusal in `pledgedSaleAllowed`, or stop exporting the bare predicate and export only `lienSaleGuard`.

Fix assessment: **Valid as written.** Prefer adding the field in `pledgedSaleAllowed` itself so every caller gets it; check `api-manifest.json` if the export is removed.

**Regression scenarios:**
- Positive: `lienSaleGuard(['collateral_pledge:L-1'],'L-1').enablingTool === 'pay_off_lien'`.
- Negative: unpledged id → `{allowed:true}` with no `code`/`enablingTool`.

---

## WR-04 — Stale caveat: receipt observation view (Low, source-verified)

**Where:** prompt note "WR-04 no receipt observation view"; current `src/farmbench/engine/observe.ts:2897-2910`.

**What:** `lenderObservation` publishes `pledgedLots` with `warehouseReceipt`, `payoffReady`, `lienReleased`, plus `receiptedGrainCents`, `advanceCents` and `payoffEnablingTool`. The caveat no longer matches source.

**Why it matters:** stale audit notes mislead future reviewers into re-reporting a closed gap.

Re-verified: `observe.ts:2897-2910` still publishes `warehouseReceipt`, `payoffReady`, `lienReleased`, `receiptedGrainCents`, `advanceCents` and `payoffEnablingTool` (source-verified).

**Exact fix:** update the implementation note to mark WR-04 resolved; no source change.

Fix assessment: **Valid as written.** This is documentation drift only (Low). Note `get_lender_status` still omits a `warehouseReceipt` flag per pledged id (`finance.ts:1375-1381`), but the receipt is a prerequisite to pledge a lot, so it stays informational.

**Regression scenarios:**
- Positive: observation for a pledged receipted lot includes `warehouseReceipt:true`.
- Negative: no pledge/breach/default → `observation.lender` is `undefined`.

---

## WR-05 — Receipt response reports book value that collateral may refuse (Low, source-verified)

**Where:** `src/farmbench/tools/registry/finance-credit.ts:1328` returns `valueCents: lot.valueCents`; `src/farmbench/engine/lender.ts#collateralOutletLotDecision` (`lender.ts:199-229`) can return `valueCents: 0` for a refused/contaminated lot, and `resolveCollateralValueCents` returns `null` (`lender.ts:737-742`).

**What:** `record_warehouse_receipt` echoes the book value even when the lot would pledge zero, so the response can overstate the advanceable value.

**Why it matters:** the agent may file a receipt expecting collateral that `pledge_collateral` then refuses (`UNKNOWN_COLLATERAL`), a confusing but non-destructive mismatch.

Re-verified: `finance-credit.ts:1328` still echoes `lot.valueCents`; `collateralOutletLotDecision` is at `lender.ts:199-229` and `resolveCollateralValueCents` returns null for refused lots at `lender.ts:737-742` (source-verified).

**Exact fix:** return `resolveCollateralValueCents(next, lotId) ?? 0` as `valueCents`, and include `pledgeable` / `enablingTool` accordingly.

Fix assessment: **Valid as written.** `resolveCollateralValueCents` requires the receipt that `next` just persisted, so call it on `next`, not `state`.

**Regression scenarios:**
- Positive: healthy corn lot → `valueCents` equals the lot value and pledge succeeds.
- Negative: refused/contaminated lot → `valueCents:0`, `pledgeable:false`, pledge later returns `UNKNOWN_COLLATERAL`.

---

## New findings (enhancement pass)

## NEW-01 — Receipt/pledge markers keyed on non-year-unique lot ids bleed into the next season (Medium, source-verified)

**Where:** `src/farmbench/engine/crop-zones.ts:1131` builds `L-<fieldId>-<zoneId>-<cropId>[-cutN]` with no year or sequence; `src/farmbench/engine/lender.ts:161-166` (`hasWarehouseReceipt`) and `:237-242` (`grainWithReceiptsCents`) key on that id; `tools/registry/finance-credit.ts:811-828` persists `collateral_pledge:<id>` and `collateral_value:<id>` on the same id. No pass removes receipt/pledge/release/payoff markers (`lender.ts:985` filters only covenant-breach markers).

**What:** a zoned harvest lot sold in year 1 leaves `warehouse_receipt:`, `collateral_pledge:`, `lender_payoff:` and `lien_release:` entries in `programsState.applications` forever. When the same field/zone grows the same crop (or the same hay cut) in year 2, the new lot is created with the identical id and inherits them: it is born receipted (eligible collateral without filing), and either born pledged (sales blocked until a payoff/release) or born released (a "pledge" that the sale guard already consents to). `pledge_collateral` also reports `alreadyPledged: true` for it.

**Why it matters:** hidden cross-year state silently changes collateral eligibility and lien status for a lot that was never receipted or pledged; it can also let a stale payoff authorise a release without a new payment when the operating loan is zero (`finance-credit.ts:995-1012`).

**Exact fix:** make inventory lot ids year-unique at their creation sites (include `clock.yearIndex` or a sequence in `crop-zones.ts:1131`, mirroring `FRUIT-${fieldId}-${clock.yearIndex}` at `perennial-blocks.ts:883`), and prune lender markers for lots that no longer exist (e.g. a Night pass rebuilding applications from live inventory plus a year stamp), or key the receipt on `warehouse_receipt:<yearIndex>:<lotId>`.

**Regression scenarios:**
- Positive: harvest the same field/zone/crop in year 2 → the new lot has no receipt/pledge marker and `record_warehouse_receipt` starts clean.
- Negative: a receipt and pledge filed earlier in year 1 still gate the year-1 lot within the same year.

## NEW-02 — Several sale outlets settle pledged lots without the lien guard (High, source-verified)

**Where:** `src/farmbench/engine/markets.ts#sellSpotLot` (`markets.ts:851`) has no lien check, so every caller must remember one. These callers do not: `tools/registry/advanced-systems.ts:651` (`settle_negotiated_sale`), `tools/registry/community.ts:715` (co-op delivery), `engine/lease-engine.ts:1314` (crop-share delivery) and `tools/registry/market-channels.ts:1148` (direct-sale branch; the only guard in that file is at `:742` in the other branch).

**What:** a receipted and pledged grain lot can be sold for cash through these paths without `lienSaleGuard` ever running. Cash is credited and the lot is consumed while `collateral_pledge:<id>` (and often `collateral_value:<id>`) remain.

**Why it matters:** the advertised "hard sale guard" is only enforced where each handler remembers it; this is an economically exploitable lien bypass (sell the pledged collateral and keep the cash), and it contradicts the stage-4 gate that every sale outlet enforces the same gates. It overlaps the lien-enforcement theme tracked across reports (synthesis `02-cross-report-conflicts.md` #9).

**Exact fix:** enforce the guard once in `sellSpotLot` (or a shared `settleLienedSale` wrapper) for every inventory sale: resolve `lot.id`, call `lienSaleGuard(applications, lot.id)`, and return/throw the typed `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool:'pay_off_lien'` before any post. Keep outlet-specific messages. If some outlet is intended to subordinate rather than block, record that as an explicit product decision rather than an omission.

**Regression scenarios:**
- Positive: an unpledged lot still sells through `settle_negotiated_sale`, co-op delivery, crop-share delivery and direct channels.
- Negative: a pledged-unreleased lot is refused at each of the four outlets with `enablingTool`, and the lot/pledge/funds are unchanged; a released lot sells normally.

## NEW-03 — Re-pledging a released collateral does not re-arm the lien but reports borrowable headroom (Low, source-verified)

**Where:** `tools/registry/finance-credit.ts:811-822` (pledge handler re-adds `collateral_value:<id>` and reports `borrowingHeadroomCents` without passing `applications`); `engine/lender.ts:640-651` (`recordCollateralPledge` returns unchanged when already pledged); `engine/credit.ts:835-862` (released ids are excluded from pledged value); `engine/finance.ts:281-289` + `engine/lender.ts:759` (the actual borrow path recomputes and skips released collateral).

**What:** after `pay_off_lien` + `release_lien`, calling `pledge_collateral` on the same id again returns `OK`/`alreadyPledged:true` with positive `borrowingHeadroomCents` and writes the funds key back, but the `lien_release:<id>` and `lender_payoff:<id>` markers stay, so the sale guard still treats the asset as released and `borrow_operating_line` recomputes zero headroom from it.

**Why it matters:** the agent is told a pledge succeeded and headroom exists when neither is true; the lien is never re-established for a second loan against the same asset.

**Exact fix:** refuse a re-pledge while a release marker exists (return `ALREADY_RELEASED` with `enablingTool:'record_warehouse_receipt'`/a new pledge cycle), or clear the stale payoff/release markers when a fresh pledge is recorded; pass `applications` into `pledgedCollateralHeadroomCents`/`pledgedCollateralValueCents` in the handler so the reported headroom matches the borrow path.

**Regression scenarios:**
- Positive: after release, a fresh pledge of the same id either re-arms the lien (sale guard blocks) or is refused with a clear code; reported headroom equals what `borrow_operating_line` will allow.
- Negative: a first-time pledge still reports the same headroom as before.

## Enhancement pass summary

| Finding | Disposition | Notes |
| --- | --- | --- |
| WR-01 | Confirmed | still only a lot-existence check; fix needs improvement (storage-structure clause) |
| WR-02 | Corrected | locations stale (`mix_tmr` moved to `inputs.ts:606-1188`, consumption `:1086-1100`); guard now has many callers but consumption seams remain unguarded |
| WR-03 | Confirmed | `pledgedSaleAllowed` still omits `enablingTool`; exported at `public/engine.ts:701` |
| WR-04 | Confirmed | observation view exists; documentation drift only |
| WR-05 | Confirmed | receipt response still echoes book value |
| NEW-01 | New | cross-year lot-id reuse bleeds receipt/pledge markers |
| NEW-02 | New | four sale outlets bypass the lien guard |
| NEW-03 | New | re-pledge after release does not re-arm the lien |

Totals: 4 confirmed, 1 corrected, 0 invalidated, 3 new. Severity now 0 Critical / 1 High / 3 Medium / 4 Low.
