# Stage 3 — Pricing and settlement math

## Scope

Verify that the instrument is priced and settled from persisted state with integer cents, bounded inputs and the published constants, not from a caller label; that `lienSaleGuard` returns `SALE_REQUIRES_LIEN_RELEASE` at every sale-outlet call site; and that the prompt-cited aliases are registered and schema-parity.

## Complete trace

| Layer | Implementation | Evidence |
|---|---|---|
| Pledge valuation | `pledge_collateral` ignores caller value keys and calls `resolveCollateralValueCents` (`lender.ts:774`): machine/structure resale value, or lot value through `collateralOutletLotDecision` (`:208`) after the receipt check. Values are rounded whole cents. | `source-verified` |
| Borrowing math | `eligibleCollateralFromState` (`lender.ts:258`) → `eligibleCollateralCents` (`:346`) → `collateralAdvanceCents` (`:366`, 60% via `COLLATERAL_ADVANCE_PCT`) → `borrowingBaseFromState` (`:341`). `pledgedCollateralHeadroomCents` (`credit.ts:1009`) caps the extra headroom at the same 60%; `borrow_operating_line` (`finance.ts:402`) and the Night draw (`lending-night.ts:125`) add headroom to the capped limit. | `source-verified` |
| Draw / payoff settlement | Draw posts debit `cash` / credit `operating_loan` (`finance.ts:311`). `pay_off_lien` (`finance-credit.ts:1211`) pays the ledger's `operating_loan` balance (`accountBalanceCents(state.ledger, 'operating_loan')`) with debit `operating_loan` / credit `cash`, or repays a bound term loan through `repayTermLoan`; it then records `lender_payoff:<id>`. `release_lien` requires `hasLienPayoff` and records `lien_release:<id>`. No caller price enters either posting. | `source-verified` |
| Lien guard | `lienSaleGuard` (`lender.ts:912`) → `lienSaleDecision` (`:924`) → `pledgedSaleAllowed` (`:1013`); blocked state returns `SALE_REQUIRES_LIEN_RELEASE` and `enablingTool` `pay_off_lien` or `release_lien`. `lienSaleStatusForLot` (`:961`) shares the same decision so the badge and the refusal cannot disagree. | `source-verified` |
| Alias tools | `record_collateral_pledge` (`finance-credit.ts:1723`) and `record_lien_release` (`:1735`) use `creditAliasInvoke` (`:105`) to forward to `pledge_collateral` / `release_lien`. Exactly one registration each. | `source-verified` |
| Provider schemas | Static `TOOL_REGISTRY` introspection: `pledge_collateral`, `release_lien`, `pay_off_lien`, `record_collateral_pledge`, `record_lien_release` admit `collateral_id`, `loan_id`; `get_lender_status` admits `whatIf`, `filedDocuments`, `rating`, `guaranteePct`, `guaranteedAmountCents`, `baseRateBps` (plus the three RMA deadline labels are present in the JSON schema for finance tools); `request_credit` admits `rating`, `primePct`, `guaranteePct`, `downPaymentPct`, `salesClosingDay`, `acreageReportDay`, `premiumDueDay`; `borrow_operating_line` admits `consent`. `validateToolArgs` runs on `aliasExpandedSchema`, so both camel and snake spellings validate. | `source-verified` |
| `whatIf` readout | `get_lender_status` returns `basis: 'hypothetical'` and a separate `recorded` block; top-level `rateBps` uses `persistedRating` and `operatingLineRateBps`, not the caller rating. Caller `guaranteePct`/`baseRateBps` only affect `guarantee` / `hypothetical.rateBps` in what-if mode. | `source-verified` |

## Sale-outlet call sites (34 guard calls, 21 files)

`rg "lienSaleGuard\(|lienSaleStatusForLot\(|fishLienSaleGuard\(" src/farmbench --glob '!*.test.ts'`, excluding the three definitions and the internal call inside `fishLienSaleGuard`:

| File | Lines | Outlet / consumer |
|---|---|---|
| `tools/registry/markets-tool-sell-spot.ts` | 228 | `sell_spot` |
| `tools/registry/markets.ts` | 224, 1208, 1466 | product/forage sale helper, `sell_forage`, `sell_product` |
| `tools/registry/markets-specialty.ts` | 968 | specialty-contract delivery |
| `tools/registry/market-channels.ts` | 747, 800, 857, 1108 | direct/elevator channel and forced-refusal disposal |
| `tools/registry/logistics.ts` | 1564 | `schedule_delivery` |
| `tools/registry/structures.ts` | 258 | `sell_structure` |
| `tools/registry/machinery.ts` | 1541, 1547 | `sell_machine` |
| `tools/registry/machinery-auction.ts` | 164, 331, 647 | list / settle / relist auction |
| `tools/registry/manure.ts` | 91 | `sell_bulk_lot` |
| `tools/registry/leases.ts` | 1222 | `sell_land` |
| `tools/registry/diversification.ts` | 92, 115 | power-export lien block |
| `tools/registry/crop-animal-expansion.ts` | 696 | `sell_fish` (`fishLienSaleGuard`) |
| `tools/registry/food-safety-residue-lab.ts` | 556 | residue-failed lot disposal |
| `tools/settlement-guard.ts` | 100 | shared `lotSettlementGuard` used by community/livestock/markets/logistics |
| `engine/value-added-processing.ts` | 988, 1421 | processing intake / expired finished-good disposal |
| `engine/postharvest.ts` | 542, 843 | postharvest line intake / graded disposal |
| `engine/marketing-contracts.ts` | 1330 | forward-contract delivery (via `sellSpotLot`) |
| `engine/market-system.ts` | 1742 | Night limit-order settlement |
| `engine/perennial-blocks.ts` | 1181, 1352 | perennial-fruit sale |
| `engine/diversified-enterprises.ts` | 1104, 1655 | energy settlement / retirement |
| `engine/animal-enterprises.ts` | 1653 | fish sale engine |

The shared helper in `tools/registry/markets.ts` is `sellSpotLot`'s guard; it also covers `settle_negotiated_sale` (`advanced-systems.ts:813`) because that calls `sellSpotLot`. The prompt's historical "17 sale call sites" is now 34 calls across 21 files.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Values and settlement from persisted state | Pass | `source-verified` |
| Integer cents / bounded inputs | Pass — values rounded, calls validated | `source-verified` |
| Caller value keys ignored and echoed | Pass | `source-verified` |
| `lienSaleGuard` returns `SALE_REQUIRES_LIEN_RELEASE` at every sale outlet | Pass — 34 call sites enumerated | `source-verified` |
| Aliases registered and forwarding | Pass | `source-verified` |
| Provider schema admits `loanId`/`loan_id` etc. | Pass (LIEN-01 resolved, LIEN-04 resolved) | `source-verified` |
| `whatIf` top-level `rateBps` not caller-influenced | Pass (LIEN-02 resolved) | `source-verified` |
| Second registration / shadow tool | None found | `source-verified` |

## Prior-audit caveats re-checked

- **LIEN-01** — canonical schemas admit the handler-read aliases (validated by static schema introspection). Do not re-report.
- **LIEN-02** — top-level `rateBps` under `whatIf` is `creditRateBps(..., persistedRating, ...)`, not the caller's rating; the caller-influenced value lives only in `hypothetical.rateBps`.
- **LIEN-04** — the JSON fallback table now has per-tool entries for `record_collateral_pledge` and `record_lien_release` (`collateralId`/`collateral_id`, `loanId`/`loan_id`); no missing-alias parity finding remains.

