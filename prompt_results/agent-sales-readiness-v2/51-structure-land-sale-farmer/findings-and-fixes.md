# Findings and fixes - structure/land sale

No Critical findings.

## LS-1 - Below-basis land sale posts no capital loss and strands basis
- **Severity:** High
- **Evidence class:** source-verified
- **Where:** `src/farmbench/tools/registry/leases.ts:1115-1152` (`sell_land`), with `bookBasisCents = Math.min(costBasisCents, salePriceCents)` (`:1121`) and gain-only posting (`:1142-1150`); helpers `parcel-transfers.ts:94-105`.
- **Why it matters:** when `salePrice < costBasis`, the handler credits `land` only `salePrice` and posts no loss. The remaining `costBasis - salePrice` stays on the land ledger although the parcel is gone from state. The balance sheet overstates land equity and the loss never reaches income. This is a ledger/state inconsistency on a legitimate sale path.
- **Exact fix:** credit `land` by the full `costBasisCents` and, when `salePrice < costBasis`, debit a capital-loss account by `costBasis - salePrice` (or credit land by `bookBasis` and debit loss by the shortfall) so debits equal credits and the land account is fully relieved.
- **Regression scenarios:** positive - sell a parcel below basis and assert the land ledger drops by the full basis and a loss entry is posted. Negative - sell above basis and assert the existing gain posting is unchanged.
- Re-verified: `leases.ts:1103-1152` - `bookBasisCents = Math.min(costBasisCents, salePriceCents)` (`:1121`), `land` credited that amount (`:1137-1141`), gain-only posting (`:1142-1150`), parcel removed (`:1161-1166`) (source-verified). Reachability: the quote is `max(marketValue, appreciated)` (`parcel-transfers.ts:36-60,138-147`) while basis prefers catalog purchase price + 2% closing (`:113-136`), so the loss branch fires whenever catalog basis exceeds the marked market value - catalog-dependent, not runtime-probed. Same root as RC10/HP-01 on the sale side (see NEW-01).

## [INVALIDATED] LS-2 - Structures NAV uses full-condition basis while sale realizes condition-scaled value
- **Severity:** Medium (invalidated)
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/scoring.ts#structureNavBasisCents` (`scoring.ts:277-283`, returns `fullResaleValueCents`) and `#collectRawSums` (`:584-590`) vs `tools/registry/structures.ts:122-129,195-206` and `machinery.ts#auctionSettlement` (`:1973-1992`).
- **Why it matters:** a structure at 50% condition is carried in NAV at full-condition value but sells for 50% of it minus 3% commission and 15,000c transport. Even at 100% condition the sale books a loss equal to commission+transport because `bookValueCents` equals the pre-fee gross. NAV therefore overstates what an agent can realize, and every structure sale is a guaranteed loss against book.
- **Exact fix:** value the structures bucket at the same condition-scaled, sale-consistent basis used by `structureResaleValueAtCondition`, or price the sale from `fullResaleValueCents` and apply condition in one place; make `bookValueCents` the carrying basis net of expected frictions.
- **Regression scenarios:** positive - for each structure, NAV contribution equals the sale gross at current condition. Negative - a 50%-condition structure must not show NAV above its sale proceeds.
- Invalidated: `environmentalQualityBreakdown` subtracts the full-condition-to-resale write-down (`structureWriteDownCents`, `scoring.ts:286-299`) for every structure (`:368-372`) and that bucket is added to NAV at par (`:645,700-722`), with holding haircuts all 1 (`:826-846`); holding NAV therefore contributes `fullResaleValueCents + (resaleValueCents - fullResaleValueCents) = resaleValueCents`, which is exactly the sale gross basis. The residual "guaranteed loss" is only the normal commission+transport friction shared with every auction outlet, not a NAV overstatement. Re-verified: `scoring.ts:277-299,320,371,584-590,645,700-722,798-820,826-846` (source-verified). The forced-liquidation basis does have a separate double-count - see NEW-02.

## LS-3 - (Premise) No dedicated structure sale tool
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `tools/registry/structures.ts:137` `sell_structure`; docs `tool-plumbing.md:109-121`.
- **Why it matters:** the prompt's premise is stale; there is a full engine-quoted sale path with in-use and lien gates.
- **Exact fix:** update the prompt/audit brief; no code change.
- **Regression scenarios:** positive - `sell_structure` appears in the registry. Negative - it is not duplicated in another group.
- Re-verified: `sell_structure` at `structures.ts:137`, phase `M/A/E` (`:140`), engine gross `structureSaleGrossCents` (`:122-129,195`) (source-verified). Premise remains stale; no code change.

## LS-4 - (Premise) Land sale blocked under a growing crop
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `leases.ts:216-221,1039-1066`.
- **Why it matters:** the block is narrower than stated: only non-failed, non-perennial stands block, and the rejection is explicit with recovery tools.
- **Exact fix:** update the prompt; no code change.
- **Regression scenarios:** positive - a live annual stand returns `CROP_STAND_BLOCKS_SALE`. Negative - a perennial or failed stand does not block.
- Re-verified: `standBlocksLandSale` at `leases.ts:216-221`, applied at `:1039-1044`, explicit rejection at `:1045-1065` (source-verified). Premise remains overstated, not fully true.

## LS-5 - Structure sale book value can drift from condition
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `structures.ts:201-206` uses `structure.resaleValueCents` for book value while gross uses `structureResaleValueAtCondition`.
- **Why it matters:** if `resaleValueCents` is ever stale relative to `condition`, the gain/loss is mispriced. Both currently derive from the same basis via `applyStructureConditionWrite` (`machinery.ts:521-533`), so this is a latent, not live, defect.
- **Exact fix:** derive book value from the same `structureResaleValueAtCondition` basis.
- **Regression scenarios:** positive - book value equals the gross for a structure. Negative - a deliberately stale `resaleValueCents` must not change the reported loss.
- Re-verified: `structures.ts:201-206` uses `structure.resaleValueCents` for book while gross comes from `structureResaleValueAtCondition` (`:122-129,195`); `applyStructureConditionWrite` keeps them in sync (`machinery.ts:521-533`) (source-verified). Latent only.

## New findings (enhancement pass)

## NEW-01 - Selling a mortgaged parcel keeps the term-loan debt and pockets the full proceeds
- **Severity:** High
- **Evidence class:** source-verified
- **Where:** financed purchase credits `term_loan` and stamps the parcel mortgage (`tools/registry/leases.ts:860-905`); `sell_land` removes the parcel and posts all net cash to `cash` without touching `term_loan` or the mortgage (`leases.ts:1122-1166`); NAV subtracts parcel mortgages as obligations (`scoring.ts:1281-1284`); the ledger invariant requires `term_loan` to equal term-loan balances (`state/invariants.ts:1158-1166`).
- **Why it matters:** after a financed purchase, selling the parcel makes the mortgage liability disappear from NAV (`scoring.ts:1281-1284`) while the `term_loan` ledger balance and the debt remain, and the agent receives the full sale proceeds. NAV improves by the mortgage amount plus the sale, and the debt is never retired. This is the sale-side leg of the canonical HP-01/RC10 land-finance defect (already Critical in entity-readiness/land/home-place-40), so fix it with that owner rather than independently.
- **Exact fix:** on `sell_land`, settle `parcel.mortgageBalanceCents` from proceeds first (debit `term_loan`/credit `cash` or reduce the loan object), refuse or net the sale if proceeds cannot cover it, and clear the recorded basis; register the financed purchase as a real `termLoans` entry at buy time.
- **Regression scenarios:** positive - sell a parcel with a 400,000c mortgage: cash rises by net proceeds minus 400,000, `term_loan` falls by 400,000, and NAV is unchanged by the mortgage removal. Negative - an unmortgaged sale posts exactly the current entries.

## NEW-02 - Structure condition write-down is inconsistent with the structures bucket
- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `scoring.ts:277-299` (`structureNavBasisCents` vs `structureWriteDownCents`), `:320,371` (write-down collected), `:645,700-722` (added to NAV at par), `:798-820` (forced `structures: 0.5`), `:826-846` (holding haircuts all 1).
- **Why it matters:** two inconsistencies in the same helper pair. (a) When `fullResaleValueCents` is absent, `structureNavBasisCents` already falls back to `resaleValueCents` (`:282`), yet `structureWriteDownCents` still subtracts `resale x (100 - condition)/100` (`:294-298`): full 100, condition 50, resale 50 -> holding contribution 50 - 25 = 25 instead of 50. (b) In the forced basis the structures bucket is `0.5 x full` while the write-down is added at par: full 100, resale 50 -> 50 - 50 = 0 instead of `0.5 x 50 = 25`; resale 40 -> -10 instead of 20. Worn structures can therefore make forced NAV negative.
- **Exact fix:** return `resale - full` only when the full basis is stamped (else 0), and apply the write-down inside the same haircut as the structures bucket or price the forced bucket directly from `resaleValueCents`.
- **Regression scenarios:** positive - holding structures contribution equals `resaleValueCents` for both stamped and unstamped records. Negative - forced contribution equals `FORCED_LIQUIDATION_HAIRCUTS.structures x resaleValueCents` and is never negative.

## Enhancement pass summary
- LS-1: Confirmed (High) - below-basis sale strands land basis; reachability is catalog-dependent.
- LS-2: Invalidated - holding NAV already nets the condition write-down through `environmentalQuality`; only normal sale friction remains.
- LS-3: Confirmed (Low) - premise stale, tool exists.
- LS-4: Confirmed (Low) - premise overstated; block is narrower and explicit.
- LS-5: Confirmed (Low) - latent book/condition drift.
- New: NEW-01 (High, canonical HP-01/RC10 sale leg), NEW-02 (Medium, structure write-down vs bucket basis).
- Fix review: LS-1 valid as written; LS-2 no longer applies (invalidated; if net-of-friction carrying is desired, it is a product choice, not a bug); LS-3/LS-4 no code change; LS-5 valid; NEW-01 must be fixed by the HP-01/RC10 owner, not independently; NEW-02 as stated.
- Counts: 4 confirmed / 0 corrected / 1 invalidated / 2 new.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-LAND-DEBT` - Financed land registers/retires a TermLoanState; sale nets payoff. Source: `tools/registry/leases.ts; engine/lender.ts; engine/scoring.ts; engine/state/invariants.ts`. Test: `tests/unit/engine/enh-land-finance.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
