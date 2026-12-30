# Findings and fixes

Re-derived from current source on 2026-12-29 for `prompts/plan-prompt/finance-07-collateral-lien.md`.
Evidence class: `source-verified` for all items below. No runtime probe was executed.

## Open findings

### LIEN-05 — High: term-loan refinance orphans the collateral-secured binding, making the lien unreleasable

- **Evidence:** `pledge_collateral` records `collateral_secured:<collateralId>:<loanId>` (`src/farmbench/engine/lender.ts#recordCollateralPledge`, lines ~680-702). `refinance_loan` (`src/farmbench/tools/registry/finance.ts:800`) replaces the loan with `<loanId>-refi-<n>` and never rewrites the marker. `pay_off_lien` (`src/farmbench/tools/registry/finance-credit.ts:1211-1340`) resolves the bound id, finds no `securedLoan`, checks `termLoanRepaidKey(<oldId>)`, and returns `PAYOFF_REQUIRED` with `enablingTool: 'repay_term_loan'`. Repaying the replacement loan sets `term_loan_repaid:<replacementId>`, never `<oldId>`. `repay_term_loan(<oldId>)` returns `UNKNOWN_LOAN`.
- **Effect:** a pledged asset whose term loan is refinanced can never obtain a payoff artifact or release. Its sale is blocked forever (`SALE_REQUIRES_LIEN_RELEASE`), which breaks the loan payoff → release → sell loop.
- **Fix:** add `rebindCollateralSecuredLoan(applications, oldLoanId, newLoanId)` in `src/farmbench/engine/lender.ts` and call it from the `refinance_loan` handler in `src/farmbench/tools/registry/finance.ts` when composing the replacement state. Alternatively make `collateralSecuredLoanId` resolve a `-refi-` chain; the explicit rewrite is safer. Also handle a replacement loan in `pay_off_lien` by following the refinance chain before returning `PAYOFF_REQUIRED`.
- **Positive regression:** pledge a lot against loan `L`; refinance `L` to `L-refi-1`; repay `L-refi-1`; `pay_off_lien` returns `OK`, `release_lien` returns `OK`, and the lot sale is no longer `SALE_REQUIRES_LIEN_RELEASE`.
- **Negative regression:** pledge against `L`; refinance to `L-refi-1` and do **not** repay it; `pay_off_lien`/`release_lien` must still refuse with `PAYOFF_REQUIRED` and the lot must remain blocked.

### LIEN-06 — Medium: lien release is permanent and the same asset cannot be re-pledged

- **Evidence:** `recordLienRelease` adds `lien_release:<id>` but never removes `collateral_pledge:<id>` (`lender.ts:862-885`). `recordCollateralPledge` early-returns while `isCollateralPledged` is true (`lender.ts:680-702`), and `hasLienRelease` remains true forever (`lender.ts:887`). `deriveCollateralFunds` skips released ids (`:841-860`), so a second pledge contributes no headroom while reporting `alreadyPledged: true`.
- **Effect:** in a second season the same asset cannot be re-encumbered. Its sale consent is also permanent, so a subsequent pledge never actually blocks a sale.
- **Fix:** define the pledge lifetime explicitly. In `recordCollateralPledge`, when an existing `lien_release:<id>` is present, clear `lien_release:<id>`, `lender_payoff:<id>` and the stale `collateral_secured:<id>:*` marker and write a fresh pledge; expose a single `rebindCollateral` helper. Add an invariant that a live `collateral_pledge` and `lien_release` pair cannot both authorise a sale unless the release was recorded for the current pledge cycle.
- **Positive regression:** pledge → pay off → release → pledge again: `get_lender_status` shows the asset pledged with headroom, and a sale attempt is refused until the new release.
- **Negative regression:** after release and without a new pledge, the asset sale is allowed and `collateral_value:<id>` is not counted in headroom.

### LIEN-07 — Medium: `no_collateral_sale_without_consent` covenant has no live writer

- **Evidence:** `COVENANT_COLLATERAL_SALE_MARKER` is defined (`src/farmbench/engine/covenant-markers.ts:31`), read by `covenantInputsFromState` (`lender.ts:1165`) and `borrow_operating_line` (`finance.ts:459`), and cleared by `recordLienRelease` (`lender.ts:877`), but the only `withCovenantMarker` writer in `src/` is `finance.ts:484` for `COVENANT_NEW_DEBT_MARKER`. The `no_collateral_sale_without_consent` covenant therefore always observes `false`.
- **Effect:** one of the seven published covenants can never breach; the readout advertises enforcement that does not exist.
- **Fix:** either wire a live writer (record `covenantMarkerKey(COVENANT_COLLATERAL_SALE_MARKER, year)` from the sale path when a collateral sale proceeds without a recorded consent or through a disposal bypass such as LIEN-12) or remove the covenant from `LENDER_COVENANTS`. Wiring is preferable as a defence-in-depth backstop; keep the clear-on-release path.
- **Positive regression:** force a sale/disposal of a pledged id without a consent marker; the next `covenantResults` reports `no_collateral_sale_without_consent` breached and day 306 prices a waiver.
- **Negative regression:** a clean seasonal sale with a recorded `lien_release` leaves the covenant clean.

### LIEN-08 — Medium: cure-by deadline and open breach list are hidden after the day-306 check

- **Evidence:** `lender.ts:1308` persists `LENDER_CURE_BY_PREFIX:<year>:313` and only the one-off `COVENANT_WAIVER` notice carries the date (`:1326`). `get_lender_status` (`finance.ts:1572-1860`) publishes `covenants`, `covenantBreached`, `enforcementActive` and `nextCovenantCheckDay: 306` but no cure day and no comment list. `upcomingNamedDeadlines` (`finance.ts:257`) and `namedDeadlines` (`observe-alerts.ts:1298`) add no `lender:cure` deadline.
- **Effect:** an agent that misses the notice cannot discover the day-313 default deadline; violation of the "next deadline must be visible" gate.
- **Fix:** compute `cureByDay` in `get_lender_status` from `LENDER_CURE_BY_PREFIX` for the current year, publish `cureByDay`, `openBreachCovenants`, `waiverFeeCents` and `defaultImminent`; add a `lender:cure` item to `namedDeadlines` and `upcomingNamedDeadlines` while the cure marker is live.
- **Positive regression:** breach at day 306; `get_lender_status` returns `cureByDay: 313` and `openBreachCovenants` lists the covenant; `get_upcoming_obligations` includes `lender:cure`.
- **Negative regression:** clean year returns `cureByDay: null` and no `lender:cure` deadline.

### LIEN-09 — Low: warehouse receipt is free and accepts any inventory lot

- **Evidence:** `recordWarehouseReceipt` (`lender.ts:181-206`) checks only that the lot exists; it does not restrict to stored grain and charges no fee. `eligibleCollateralFromState` labels the sum `grainWithReceiptsCents` (`:258`) and includes every receipted lot via `collateralOutletLotDecision`.
- **Effect:** processed goods, eggs and fish can pass the "stored grain" receipt gate and pad the borrowing base; the gate is a free formality.
- **Fix:** restrict `recordWarehouseReceipt` to a published stored-grain/commodity product set (e.g. via the crop product definition or a grain-unit check) and/or price a receipt filing; update the label `grainWithReceiptsCents` to reflect allowed products.
- **Positive regression:** a grain lot with a receipt is eligible; a finished-good/egg/fish lot is refused (`INELIGIBLE_COLLATERAL`).
- **Negative regression:** a receipted grain lot still counts once and a stored lot without a receipt remains ineligible.

### LIEN-10 — Low: non-finite covenant `observed` values reach the tool payload

- **Evidence:** `covenantResults` (`lender.ts:509-566`) sets `observed: Number.POSITIVE_INFINITY` for `min_current_ratio` when `currentLiabilitiesCents <= 0` and for `max_debt_to_nav` when `navCents <= 0`. `get_lender_status` returns `covenants: results` at `finance.ts:1749`. JSON serialisation converts Infinity to `null`; `canonicalHash` throws on non-finite numbers (`src/farmbench/core/canonical.ts:140`).
- **Effect:** a normal opening state can produce a non-JSON-safe `observed` value and an audit-hash hazard.
- **Fix:** in `covenantResults`, represent an unbounded ratio as `null` plus an explicit `unbounded: true` flag (or a bounded sentinel) before the result leaves the engine; keep the breached boolean as the authority.
- **Positive regression:** opening state with zero liabilities returns `observed: null`, `unbounded: true`, `breached: false`; the payload serialises and hashes.
- **Negative regression:** a finite ratio retains its numeric `observed` and threshold comparison.

### LIEN-11 — Low: `pledge_collateral` echoes an ignored invalid `loanId` in success data

- **Evidence:** `finance-credit.ts:974-1079`. When `loanId` does not name an existing term loan, `securedLoanId` is `''`, `ignoredArgs` includes `loanId`, yet the success data still spreads `...(loanId.length > 0 ? { loanId } : {})`.
- **Effect:** a caller may believe the pledge is bound to that loan; binding is absent.
- **Fix:** return `appliedLoanId: securedLoanId || null` instead of the raw `loanId`, and keep `loanId` only in `ignoredArgs` when it was not applied.
- **Positive regression:** invalid `loanId` → `ignoredArgs` contains it, data has `appliedLoanId: null`; valid loan → `appliedLoanId: <id>`.
- **Negative regression:** a valid binding still persists `collateral_secured` and blocks release until payoff.

### LIEN-12 — Low: contaminated egg disposal bypasses the lien guard

- **Evidence:** `disposeContaminatedEggs` (`src/farmbench/engine/food-safety.ts:846-910`) removes the lot without `lienSaleStatusForLot`. `record_warehouse_receipt` currently accepts an eggs lot (LIEN-09), so a pledged egg lot can be destroyed.
- **Fix:** add a `lienSaleStatusForLot(state, lotId)` check at the top of `disposeContaminatedEggs` and return `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool`.
- **Positive regression:** pledged contaminated egg lot → refusal with the lien code; `pay_off_lien` → `release_lien` → disposal succeeds.
- **Negative regression:** unpledged contaminated egg lot still disposes at the posted cost.

### LIEN-13 — Low: refused/contaminated lot returns generic `UNKNOWN_COLLATERAL`

- **Evidence:** `pledge_collateral` (`finance-credit.ts:1018`) returns `UNKNOWN_COLLATERAL` when `resolveCollateralValueCents` is null, which includes a lot refused by `collateralOutletLotDecision` (`lender.ts:208`) as well as a non-existent id.
- **Effect:** the reason blames a missing asset instead of the specific disposal/hold code.
- **Fix:** call `collateralOutletLotDecision` in the handler for stored lots and surface its disposal `code` as `INELIGIBLE_COLLATERAL` with the enabling tool, reserving `UNKNOWN_COLLATERAL` for ids that do not resolve at all.
- **Positive regression:** food-safety-held lot → `INELIGIBLE_COLLATERAL` with the disposal code; unknown id → `UNKNOWN_COLLATERAL`.
- **Negative regression:** a clean lot pledges normally.

### LIEN-14 — Low: collateral markers carry no date

- **Evidence:** `recordCollateralPledge` and `recordLienRelease` persist only prefixed ids (`lender.ts:680-702`, `:862-885`); `get_lender_status` and `lenderObservation` expose no pledge or release date.
- **Fix:** add a year-and-day marker (e.g. `collateral_pledged_at:<id>:<year>:<day>` and `lien_released_at:<id>:<year>:<day>`), teach the invariant validator about the format, and include the dates in `pledgedCollateral` and `lenderObservation`.
- **Positive regression:** after a pledge the readout returns `pledgedAt: {yearIndex, day}`; after release it returns `releasedAt`.
- **Negative regression:** an unpledged asset has no dated marker.

### LIEN-15 — Low: `COVENANT_BREACH` alert code has no producer

- **Evidence:** `observe-alerts.ts:5643` maps `COVENANT_BREACH` to `get_lender_status`, but no `code: 'COVENANT_BREACH'` notice is emitted anywhere in `src/farmbench/engine` (only `COVENANT_WAIVER` and `COVENANT_DEFAULT` at `lender.ts:1325`, `:1363`).
- **Fix:** either emit a `COVENANT_BREACH` notice when a new breach is recorded in `checkLenderCovenants` (or at the day-275 pre-check), or remove the dead mapping from the alert table.
- **Positive regression:** a new breach produces a `COVENANT_BREACH` notice with `enablingTool: get_lender_status` at most once per year/covenant.
- **Negative regression:** a clean year produces no breach notice.

## Prior-audit items re-checked (not open)

- **LIEN-01 — resolved.** `pledge_collateral`, `release_lien`, `pay_off_lien`, `record_collateral_pledge`, `record_lien_release` provider schemas admit `collateral_id`/`collateralId`, `loan_id`/`loanId` (static `TOOL_REGISTRY` introspection; `validateToolArgs` runs on `aliasExpandedSchema`).
- **LIEN-02 — resolved.** `get_lender_status` top-level `rateBps` under `whatIf` uses `persistedRating`, not the caller rating (`finance.ts:1832-1838`); caller-influenced values are confined to `hypothetical`.
- **LIEN-03 — informational.** Sale-outlet enumeration is recorded in [stage-3](stage-3-pricing-and-settlement-math.md); no new mint path was found.
- **LIEN-04 — resolved.** `input-schema-fallbacks.json` now carries per-tool key lists for `record_collateral_pledge` and `record_lien_release` including `loanId`/`loan_id` and `collateralId`/`collateral_id`.

