# 05 — Covenants and collateral

## Scope

`file_lender_package`, `pledge_collateral`, `release_lien` (`M/A/E`), and `get_lender_status` (`*`): document prerequisites, borrowing base, collateral headroom, lien-sale guards, review windows, covenant tests/remedies, and operating-line rollover; parity of sale outlets and machine/lot disposals.

> Evidence provenance — audit date 2026-12-29; runtime **not re-probed**. Committed artifact: seed `1`/`2`/`3`, rulesetId `realism_v1`, opening scenario `farm-year-1y`, horizon 365 days. All claims below are `source-verified`.

## Stage verdict

**Partially functional (source-verified).** The document package is evidence-backed, collateral headroom is state-derived, the lien guard is shared by every sale outlet, and covenant/rollover logic is live. One covenant input is dead (LM-06) and the what-if readout shape is inconsistent (LM-04).

## Evidence matrix

| Gate | Item | Source | Evidence |
|---|---|---|---|
| Exposed | `file_lender_package` | `finance-credit.ts` order 21.65, phase `M/A/E`, `schemaWithExtraArgs` (`projectionArtifactId`) | source-verified |
| Exposed | `pledge_collateral` | `finance-credit.ts` order 21.8, phase `M/A/E` | source-verified |
| Exposed | `release_lien` | `finance-credit.ts` order 21.9, phase `M/A/E` | source-verified |
| Exposed | `get_lender_status` | `finance.ts` order 31, phase `*`, `whatIf` / `filedDocuments` extra args | source-verified |
| Exposed | supporting tools | `pay_off_lien` (21.92), `record_warehouse_receipt` (21.93), `record_collateral_pledge`/`record_lien_release` aliases forwarding to the canonical handlers; all phase `M/A/E` | source-verified |
| Reachable | all | no availability predicate; warehouse-receipt requirement on stored grain is surfaced via `INELIGIBLE_COLLATERAL` + `enablingTool:'record_warehouse_receipt'` | source-verified |
| Executed | package evidence | `lenderDocumentEvidence` resolves `balance_sheet` (ledger), `prior_year_tax_return` (`tax_filed:<year-1>:`, impossible in year 0 → `file_tax_return`), `insurance_proof` (policies), `lease_copies` (agreements), `crop_plan` (this-year plans), and `cash_flow_projection` only from a verified accountant artifact (`resolveProjectionArtifact`); unresolved docs go to `missingEvidence` with an enabling tool | source-verified |
| Executed | collateral | `resolveCollateralValueCents` requires a real machine/structure/lot (stored grain also needs `hasWarehouseReceipt`), rejects refused/contaminated lots via `collateralOutletLotDecision`; `pledge_collateral` records `collateral_pledge:<id>` + value in `funds` and a `COLLATERAL_PLEDGED` notice; `advancePct` 60 (`COLLATERAL_ADVANCE_PCT`); `release_lien` requires a posted payoff and calls `recordLienRelease` (clears the collateral-sale marker) | source-verified |
| Executed | covenants | `LENDER_COVENANTS` (7), `COVENANT_THRESHOLDS`, `covenantResults`, `covenantInputsFromState`; checked on `COVENANT_CHECK_DAY` (306) and recorded at `OPERATING_LINE_DUE_DAY` (275); `covenantRemedy` = waiver fee 25,000¢ per breach, +1 pt spread, cure by 313; default after the cure day uncured (`COVENANT_DEFAULT`) | source-verified |
| Effective | borrowing base | `eligibleCollateralFromState` prices receipted grain, ID'd livestock, prepaid inputs, insured growing crop acres (against harvested/planted crop), owned-land equity (market − mortgage); pledged assets excluded from the base once and counted only as headroom (`pledgedCollateralValueCents` skips released liens; `pledgedCollateralHeadroomCents` = 60%) | source-verified |
| Effective | rollover | `rolloverOperatingLine` at day 275 requires a package filed inside an open review window (1–30 or ≥275) and zero open breaches; else freezes the line at `min(line, debt)` and stores `operating_line_pre_freeze:<year>`, restored on a later clean rollover | source-verified |
| Observable | status | `get_lender_status` returns `covenants`, `covenantInputs`, `package`, `filedDocuments`, `lineLimit`, `persistedLineLimitCents`, `rollover`, `standingBand`, `pledgedCollateral` (value/release/payoff), `enforcementActive`, `nextCovenantCheckDay`, `nextDue` | source-verified |
| Parity | sale outlets | `lienSaleGuard` / `lienSaleStatusForLot` / `fishLienSaleGuard` consulted by spot (`markets.ts`, `markets-tool-sell-spot.ts`), elevator, direct (`market-channels.ts`), specialty/donation/`settlement-guard.ts`, machinery sale & auction (`machinery.ts`, `machinery-auction.ts`), structures (`structures.ts`), leases (`leases.ts`), diversification/power export, marketing-contract delivery, postharvest & value-added processing, logistics, food-safety residue lab, animal-enterprises (fish). Unpledged lots never blocked; pledged lots refund `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool` `pay_off_lien`→`release_lien` | source-verified |

## Complete trace

1. **`file_lender_package`** (`finance-credit.ts` 21.65). `documents` / `doc` / `documentIds` are compared against `LENDER_PACKAGE_DOCUMENTS`; each is mapped through `lenderDocumentEvidence` (state evidence, never a caller label). `cash_flow_projection` requires a verified accountant artifact and is refused (`MISSING_DOCUMENT`, `enablingTool:'manage_consultation'`) otherwise. Year-stamped `lender_doc:<year>:<doc>` markers are persisted; `lenderPackageStatus` and `lenderStandingBand` recompute `operatingLineLimit`, stored in `funds` (`lender_line_limit:<year>:cents`, `lender_line_spread:<year>:pts`) plus `lender_filed_day:<year>`. Filing outside the review window persists the incomplete-package haircut (0.8 limit, +1 spread) instead of the full terms.
2. **`pledge_collateral`** (21.8). Requires `collateralId`; rejects stored grain without a warehouse receipt; `resolveCollateralValueCents` must return a positive real value else `UNKNOWN_COLLATERAL`; records the pledge, updates `funds` value and `credit_request_seq`, emits `COLLATERAL_PLEDGED`. `collateralValueCents` is ignored/echoed. `alreadyPledged` is idempotent; `loanId` binds only when the term loan actually exists.
3. **`release_lien`** (21.9) / **`pay_off_lien`** (21.92). `release_lien` refuses unpledged (`NOT_PLEDGED`), a secured loan with a balance (`PAYOFF_REQUIRED`, `pay_off_lien`), and missing payoff (`PAYOFF_REQUIRED`, `pay_off_lien`). `pay_off_lien` pays the operating-line principal for unbound pledges (or the bound term loan via `repayTermLoan`), posts the ledger debit/cash credit, sets `debtCents` to the residual (`syncDebt`) so the ledger invariant holds, and records a `lender_payoff:<id>` artifact; `release_lien` then records `lien_release:<id>` and clears the covenant collateral-sale marker. `hasLienRelease`/`isCollateralPledged`/`pledgedCollateralValueCents` all read the same application markers.
4. **Covenant Night** (`checkLenderCovenants` in `lender.ts`, called by `covenantsNight`). Only runs when the farm has lender exposure (`debt>0` or a filed package). At day 275 it records this year's breach markers (so rollover sees them); at day 306 it evaluates the seven covenants, applies `covenantRemedy` (waiver fee, spread step-up, cure-by 313), clears them if cured, and after 313 with an uncured breach it records `COVENANT_DEFAULT` and a rating/standing hit — recorded but not a "term-loan default". A clean year at day 306 with `debtCents == 0` restores one rating step for C/D (`profitable_season`).
5. **Dead marker.** `COVENANT_COLLATERAL_SALE_MARKER` is read by `covenantInputsFromState`, `release_lien`'s consent conditions and invariant bounds, but **no production code writes it**: `withCovenantMarker` is only called for `COVENANT_NEW_DEBT_MARKER` (LM-06). `lat.md/tool-plumbing.md` (structure sale path) says the refusal writes it; the current `structures.ts` refusal does not.
6. **Lien-sale parity.** Every lot-consuming outlet routes into `lotSettlementGuard` (`settlement-guard.ts`, order quarantine → graded hold → byproduct → lien → consent) or calls `lienSaleStatusForLot`/`lienSaleGuard`/`fishLienSaleGuard` directly; machine and structure disposal routes call `lienSaleGuard`; power export checks `power_export` plus every converted site; contract delivery checks each candidate lot. A pledged asset is blocked until a payoff + release is recorded; an unpledged lot is never blocked.

## Findings surfaced

- **LM-06 (Low)** — `COVENANT_COLLATERAL_SALE_MARKER` is dead, so `no_collateral_sale_without_consent` can never breach.
- **LM-04 (Medium, V34-02)** — `get_lender_status` what-if shape differs from `get_credit_status`.

