# Findings and fixes — calf / piglet product

Verdict **READY-WITH-GAPS**: both young-stock products exist and settle, but herd selection and the species map are fragile.

## F1 [Medium] Silent head-removal zeroing

- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts:1355-1380`.
- **Why:** if no herd of the mapped species has enough head, `headRemoved` is set to 0 and the sale proceeds as a product-only sale, so the agent believes animals were removed when none were.
- **Fix:** refuse with `INSUFFICIENT_INVENTORY` when a positive head was requested but cannot be removed.
- **Evidence:** source-verified.

## F2 [Medium] First-matching-herd selection

- **Where:** `registry-livestock-sales.ts:1365-1375`.
- **Why:** with multiple herds of one species, the first with enough head is used; the agent cannot name the herd (unlike `send_to_processing`).
- **Fix:** accept `herdId` and validate it.
- **Evidence:** source-verified.

## F3 [Low] Hard-coded species switch

- **Where:** `registry-livestock-sales.ts#speciesForLivestockProduct` (`:128-155`),
  `#speciesIdsForLivestockProduct` (`:157-170`).
- **Why:** the map is code, not catalog data; a new catalog product is refused until code changes (safe, but a trap).
- **Fix:** derive from the catalog or assert coverage at load.
- **Evidence:** source-verified.

## F4 [Low] Grade multiplier is a readout for honey

- **Where:** `registry-livestock-sales.ts:230`, `:1560`; `market-sale-paths.ts#gradeMultiplier`
  (`:744-748`).
- **Why:** the honey grade multiplier is reported while the price haircut happens inside
  `settledLotPriceCents`; the two can look inconsistent.
- **Fix:** expose the applied grade discount in the sale result.
- **Evidence:** source-verified.

## F5 [Low] No young-stock grade band or alias resolution

- **Where:** generic `settledLotPriceCents` path.
- **Why:** calf and piglet lots use the generic grade table and exact product ids only.
- **Fix:** add species-specific bands and catalog aliases.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `beef-calf` and `piglet` are both catalog rows, and the species map resolves
  piglet→swine, beef-calf→beef_cow_calf; unknown ids are refused, never misrouted to beef-calf.
- **source-verified** Caller price arguments are rejected before mutation (`PRODUCT_PRICE_ARGS`).
- **source-verified** The sale posts cash or a pickup receivable, credits inventory, books gain/loss
  and records processor standing.
- **source-verified** Head removal (when it happens) draws from the matching species herd and writes a
  sale movement.
