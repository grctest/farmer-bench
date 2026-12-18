# Stage 5 - Covenants

Trace document prerequisites, the borrowing base, collateral headroom, lien sale guards, review windows,
covenant tests and remedies, and operating-line rollover. Compare sale outlets and machine/lot disposals for
the same lien enforcement.

## Metadata

| Item | Value |
| --- | --- |
| `rulesetId` | `realism_v1` |
| Opening scenario | `standard` |
| Horizon | 365 days / 1,460 ticks |
| Seed | None - source-only audit |

## Tools and Night passes in this stage

| Item | Tool / action | Exported schema (key args) | Registration | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Lender package | `file_lender_package` | `documents`/`doc`/`documentIds` (required alternative), `projectionArtifactId`, `dry_run` | `finance-credit.ts` order 21.65, M/A/E | `finance-credit.ts` 599-733 | Writes year-stamped `lender_doc:` markers and `lender_line_limit/spread` funds | None directly; `interestAccrualNight` reads the spread, `borrow_operating_line` reads the limit | `programsState.applications`, `programsState.funds`; package status recomputed from markers | `get_lender_status.package/filedDocuments/persistedLineLimitCents` | No postings | `src/farmbench/tools/registry/finance-credit.ts#file_lender_package` | source-verified |
| Collateral pledge | `pledge_collateral` (`pledge`) + alias `record_collateral_pledge` | `collateralId`/`collateral_id`, `loanId` (echo only), `collateralValueCents` (echo) | `finance-credit.ts` orders 21.8 and 21.95, M/A/E | `finance-credit.ts` 781-893, 1409-1417 | Adds `collateral_pledge:<id>` and `collateral_value:<id>` funds; emits notice | `deriveCollateralFunds` used by `borrow_operating_line` and `get_lender_status` | Applications + funds; `get_lender_status.pledgedCollateral` | `COLLATERAL_PLEDGED` notice (no tool mapping needed) | No postings; NAV unchanged (prompt requirement) | `src/farmbench/engine/lender.ts#recordCollateralPledge` | source-verified |
| Lien release | `release_lien` + alias `record_lien_release` | `collateralId`/`collateral_id` | `finance-credit.ts` orders 21.9 and 21.97, M/A/E | `finance-credit.ts` 898-993, 1420-1428 | Requires pledge + payoff; writes `lien_release:<id>`; clears collateral-sale marker | None | Applications; `get_lender_status.releasedLienIds` | `LIEN_RELEASED` notice -> `get_lender_status` | No postings | `src/farmbench/engine/lender.ts#recordLienRelease` | source-verified |
| Lien payoff | `pay_off_lien` | `collateralId`/`collateral_id`, `debtCents`/`lineId` (unread) | `finance-credit.ts` order 21.92, M/A/E | `finance-credit.ts` 998-1123 | Posts operating principal debit / cash credit, stamps `lender_payoff:<id>`, lowers `debtCents` via `syncDebt` | None | `finance.debtCents`; ledger `operating_loan` | `INSUFFICIENT_FUNDS` -> `borrow_operating_line`; `PAYOFF_REQUIRED` -> `pay_off_lien` | Cash falls by the operating principal; operating liability falls by the same | `src/farmbench/engine/lender.ts#recordLienPayoff` | source-verified |
| Lender status | `get_lender_status` (`get_lender`) | Exported: paging keys only; handler reads a what-if vocabulary | `finance.ts` order 31, phase `*` | `finance.ts` 1500-1773 | None | n/a | None | All covenant results, package, rollover, collateral, enforcement | No postings | `src/farmbench/tools/registry/finance.ts#get_lender_status` | source-verified |
| Covenant check | Night pass | n/a | `covenantsNight` (`lending-night.ts` 149-195) | `checkLenderCovenants` (`lender.ts` 1076-1256) | Records breach markers at day 275; prices waivers, cure window and default from day 306 | Yes | Applications; `lender_spread_step_up_pts`; `LENDER_CURE_BY_PREFIX`; validated by `invariants-extra.ts` 1962-1970 | `COVENANT_WAIVER`/`COVENANT_DEFAULT` -> `get_lender_status` | Waiver fee debit professional fees / cash credit; spread step-up | `src/farmbench/engine/lender.ts#checkLenderCovenants` | source-verified |
| Rollover | Night pass | n/a | `rolloverOperatingLine` (`lender.ts` 1264-1299) | Freezes `operatingLineCents` at `min(line, debt)` when the package is incomplete or a breach is open | Yes | `line_frozen:<year>` marker | `OPERATING_LINE_FROZEN` -> `get_lender_status` | No posting; shrinks future borrowing capacity | `src/farmbench/engine/lender.ts#rolloverOperatingLine` | source-verified |

## Trace

1. **Review window.** `lenderReviewWindowOpen` is days 1-30 or day >= 275 (`lender.ts` 128-136). The
   observation publishes a `lender:review` deadline for day 30 naming `file_report` (LM-17).
2. **Package prerequisites.** `LENDER_PACKAGE_DOCUMENTS` is balance_sheet, cash_flow_projection,
   prior_year_tax_return, insurance_proof, lease_copies, crop_plan (`lender.ts` 69-77). Only
   `cash_flow_projection` is verified against a real accountant artifact; the rest are caller strings
   (LM-03).
3. **Borrowing base.** `borrowingBaseFromState` advances 60% on eligible collateral: receipted grain,
   identified livestock, prepaid inputs, insured growing crops and owned-land equity (`lender.ts` 237-341).
   Eligible-collateral value is not stored; it is recomputed each read.
4. **Headroom.** `pledgedCollateralHeadroomCents` gives 60% of pledged, unreleased collateral value
   (`credit.ts` 962-1011), added on top of the persisted line limit at draw time (LM-13 for the overlap with
   the base).
5. **Lien guards.** `lienSaleGuard`/`lienSaleStatusForLot` are shared by spot, elevator, direct, specialty,
   manure, machinery sale/auction, structure sale, lease/land sale, diversification and fish paths. The
   `pay_off_lien` -> `release_lien` order is enforced by the payoff marker (LM-09 for the outlets that skip it).
6. **Covenant tests.** Seven names are evaluated: min working capital 500,000c, max debt/NAV 0.6, min current
   ratio 1.2, capex cap 200,000c, no new debt without consent, insurance maintained, no collateral sale without
   consent (`LENDER_COVENANTS`, `COVENANT_THRESHOLDS`). Day 306 is the priced re-check; a breach posts a
   waiver fee (25,000c each), a +1 pt spread step-up and a cure-by day of 313. Past 313 uncured, the line
   records a covenant default (rating event + reputation; it deliberately does **not** set
   `defaultedLoanId`, so it is not a bankruptcy reason).
7. **Rollover.** At day 275, `checkLenderCovenants` first records this year's breaches, then
   `rolloverOperatingLine` decides. A complete package with no open breaches rolls; otherwise the line freezes
   at `min(line, debt)`.
8. **Repeatability.** A second year's package is year-scoped; the sequence counters are persisted.

## Findings

**LM-02 (High) - filing the package in the review window persists a zero line limit on the canonical opening state.**
`file_lender_package` computes
`operatingLineLimit(state.finance.operatingLineCents, borrowingBaseFromState(state), ...)` and persists the
result as `lender_line_limit:<year>:cents` (`finance-credit.ts` 695-713). At the opening state the borrowing
base is zero: no warehouse receipts, no `animalTag` on the opening layer herd, no prepaid inputs, no owned
land, no insured growing crop (`lender.ts` 237-311; `scenario.ts` structures/leased parcel). `operatingLineLimit`
returns `round(min(5,000,000, 0) * pct) = 0` (`lender.ts` 384-409). Afterwards `borrow_operating_line` refuses
every positive draw with `LOAN_LIMIT_EXCEEDED` unless collateral is pledged (`finance.ts` 388-415). Before
filing, the same farm can draw the full 5,000,000c tier. The documented review window is days 1-30, and on
the canonical opening state the base is zero, so the "correct" paperwork action silently disables the line. Fix: do not persist a
limit below the current tier when the base is zero (or size the package limit from `max(tier cap floor,
borrowing base)`), and recompute it when collateral changes. Regression: (positive) file a complete package on
day 10, then draw 100,000c; (negative) a package filed with an incomplete document set still records the 0.8
haircut rather than zero.

**LM-03 (High) - five of six lender-package documents are caller labels.**
`file_lender_package` filters `documents` to known names and records them as year-stamped markers
(`finance-credit.ts` 614-686). Only `cash_flow_projection` is resolved against a persisted accountant
deliverable (`resolveProjectionArtifact`, `consultation.ts` 1710-1732). An agent can claim `balance_sheet`,
`prior_year_tax_return` (which cannot exist in year 0), `insurance_proof`, `lease_copies` and `crop_plan` in one
call without producing any evidence, obtaining `packageComplete: true`, a lower package spread, full terms
when the borrowing base is positive, and lender consent for new debt. Fix: derive each document from state (balance-sheet tool output,
TAX_FILED marker, active policy, lease agreements, farm plan record) or require an evidence id like the
projection artifact. Regression: (positive) a package with only the projection artifact is incomplete;
(negative) a package whose five documents are backed by real records is complete.

**LM-05 (High) - `get_lender_status` what-if is unreachable from the public schema, and its readout mixes bases when invoked directly.**
The handler reads `whatIf` and twelve override keys (`finance.ts` 1505-1612), but the entry is a generated
read-tool schema and `readToolArgKeys` (`registry.ts` 345-389) drops every one of them: the committed schema
(`docs/reference/tools/finance-12.json`) has only paging keys and `dry_run`. `validateToolArgs` therefore
rejects `whatIf` as an additional property. The existing unit test (`tests/unit/engine/enh-slice-03.test.ts`
136-181) calls `tool.invoke` directly, which is why it passes. When called directly, the response labels
`basis: hypothetical` but still returns recorded `covenants` and `covenantInputs`, while `covenantBreached`,
`borrowingBaseCents`, `lineLimit` and `rollover` are hypothetical - a mixed-basis object (the historical
V34-02 lead, re-derived). Fix: add `whatIf` and the override vocabulary to the exported read allowlist (or a
dedicated `inputSchema`), return hypothetical covenant rows under `hypothetical`, and echo ignored keys in
what-if mode as well. Regression: (positive) a dispatcher call with `whatIf: true` returns a complete
hypothetical section; (negative) a non-what-if call with `debtCents` still echoes it in `ignoredArgs`.

**LM-09 (Medium) - several outlets skip the lien sale guard.**
`lienSaleGuard`/`lienSaleStatusForLot` are enforced in spot, elevator, direct/specialty channels, manure,
machinery sale and auction, structure sale, leases, diversification and fish paths. They are not enforced
in `sell_product` (`tools/livestock/registry-livestock-sales.ts` 476+), `donate`
(`tools/registry/community.ts`), or finished-good/graded-lot disposal
(`value-added-processing.ts#disposeExpiredFinishedGood`, `postharvest.ts#disposeExpiredGradedLot`). Because
`record_warehouse_receipt` accepts any inventory lot (`lender.ts` 178-198) and `pledge_collateral` resolves any
lot (`lender.ts` 706-741), a pledged lot can be sold, donated or disposed without a release. `lat.md`
`finance.md#Lender covenants and collateral` claims livestock-product and donation paths ask the query; current
source does not. Fix: route every lot-consuming outlet through `lienSaleStatusForLot`, and restrict warehouse
receipts to stored grain. Regression: (positive) selling a pledged lot without a release returns
`SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien`; (negative) an unpledged lot sells normally.

**LM-22 (Low) - `pledge_collateral` advertises livestock but cannot pledge it.**
The description says "Pledge grain, equipment or livestock collateral", but `resolveCollateralValueCents`
searches only machines, structures and inventory lots (`lender.ts` 706-741). A herd id returns
`UNKNOWN_COLLATERAL`. Fix: resolve herd value (or change the description to grain/equipment/lots). Regression:
(positive) pledging a herd id either records a pledge or the description no longer offers it; (negative) an
unknown id still returns `UNKNOWN_COLLATERAL`.

**LM-19 (Low) - the collateral-sale covenant marker has no writer.**
`COVENANT_COLLATERAL_SALE_MARKER` is read by `covenantInputsFromState` (`lender.ts` 1062-1065), cleared by
`recordLienRelease` (807-815), and consulted by borrowing consent (`finance.ts` 444-448), but no tool writes it:
`sell_structure` and the machine auction refuse pledged sales without calling `withCovenantMarker`
(`structures.ts` 230-244, `machinery-auction.ts` 192-207), despite `lat.md` `tool-plumbing.md` saying the
refusal writes it. The `no_collateral_sale_without_consent` covenant is therefore unenforceable. Fix: either
stamp the marker on a refused pledged sale (as documented) or remove the dead covenant input. Regression:
(positive) a refused pledged structure sale stamps the marker that `get_lender_status` then reports as a
breach; (negative) an unpledged sale stamps nothing.

**V34-01/V34-02 (historical).** The prompt's notes record the credit-status override gate as substantially
fixed (current source gates overrides behind `whatIf`, `finance.ts` 1342-1375) and the lender what-if shape as
still open (LM-05). These were re-derived from current source, not accepted from the note.
