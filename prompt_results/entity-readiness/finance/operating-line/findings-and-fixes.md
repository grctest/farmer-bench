# Findings and fixes — operating line

Persona: seed `1` · ruleset `realism_v1` · standard opening · 365-day horizon. Runtime **not re-probed**.
Severity scale: Critical / High / Medium / Low. Every finding below is **source-verified** against the current working tree unless stated otherwise. Prior reports were not used to establish status.

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 6 |
| Low | 9 |

---

## High

### OLC-01 — Equipment collateral is identified two ways, so a pledge can be sold and double-counted

- **Severity / evidence:** High, source-verified.
- **Where:** `src/farmbench/engine/lender.ts#resolveCollateralValueCents` (`:705-741`) matches a machine by `machineId === collateralId || equipmentId === collateralId`; `src/farmbench/tools/registry/finance-credit.ts#pledge_collateral` (`:781-892`) accepts any resolvable id and records `collateral_pledge:<id>` + `collateral_value:<id>`; `src/farmbench/tools/registry/machinery.ts#sell_machine` (`:1471-1502`) calls `lienSaleGuard(applications, machineId)` only. The opening fleet sets `machineId === equipmentId` (`scenario.ts` `:598-620`), but purchased machines carry a unique `machineId` and a catalog `equipmentId` (`registry/machinery.ts` `:1858-1860`).
- **Why it matters:** (a) pledging a machine by its `equipmentId` leaves the sale guard checking `machineId`, so the pledged machine can still be sold; (b) pledging both ids records two values for one asset, doubling the 60% borrowing headroom. This defeats the advertised "lender is co-payee on pledged proceeds" invariant without minting cash.
- **Exact fix:** make collateral identity canonical. In `resolveCollateralValueCents` return `{valueCents, canonicalId}` (the machine's `machineId`); have `pledge_collateral` persist only the canonical id and refuse aliases (`UNKNOWN_COLLATERAL` or a new `NON_CANONICAL_COLLATERAL_ID`); have the sale guard check every id that resolves to the sold machine (machineId and equipmentId).
- **Positive regression:** pledge a purchased machine by `equipmentId`; `sell_machine(machineId)` returns `SALE_REQUIRES_LIEN_RELEASE` until `pay_off_lien` + `release_lien`; `get_lender_status.pledgedCollateralIds` contains the canonical `machineId`.
- **Negative regression:** pledging by `machineId` still records one headroom entry (not two), and an unrelated machine is still sellable.

### OLC-02 — An ordinary draw silently records a covenant input that permanently freezes the line at day 275

- **Severity / evidence:** High, source-verified (materially misleading + no recovery path).
- **Where:** `src/farmbench/tools/registry/finance.ts#borrow_operating_line` (`:464-475`) returns `{amountCents, consentRequested, consentGranted, limitCents?}` and, when consent was not granted, applies `withCovenantMarker(borrowed, COVENANT_NEW_DEBT_MARKER)` (`:467`); `src/farmbench/engine/covenant-markers.ts#withCovenantMarker` (`:68-82`) writes `new_debt_without_consent:<year>`; `src/farmbench/engine/lender.ts#covenantInputsFromState` (`:1054-1058`) reads it; `#checkLenderCovenants` (`:1081-1097`) records `covenant_breach_open:<year>:no_new_debt` at day 275; `#rolloverOperatingLine` (`:1264-1299`) then refuses rollover and sets `operatingLineCents = min(line, debt)` with `line_frozen:<year>`. The only post-scenario writer of `operatingLineCents` is that freeze (`:1286`), so nothing can restore it.
- **Why it matters:** a routine early draw (before a package can be filed, since consent requires a complete package) silently costs the entire remaining line capacity for the rest of the run and every later year, even after a waiver, cure or full repayment. The draw result does not disclose the marker.
- **Exact fix:** (1) disclose the marker in the draw result (`covenantInput: 'no_new_debt'`, `enablingTool: 'get_lender_status'`); (2) when a consent is later granted, clear the year's `new_debt_without_consent` marker (same year-scoped removal the waiver path uses); (3) at rollover, if the line was frozen only for a curable reason, restore `operatingLineCents` to the tier cap once the package is complete, breaches are cleared, or a waiver is granted (e.g., a `restoreOperatingLine` helper in `lender.ts` that reads `line_frozen:<year>` and a `lender_line_tier:<year>` snapshot).
- **Positive regression:** draw 100,000¢ without consent, file the package, draw again with `consent:true` (granted), reach day 275 → no `no_new_debt` breach, line rolls forward; a waiver granted after a freeze restores the tier cap.
- **Negative regression:** a genuinely unconsented draw with no later consent still records the breach, blocks rollover and leaves a `OPERATING_LINE_FROZEN` notice; a repeated draw does not double-charge.

---

## Medium

### OLC-03 — The published line rate is not the charged line rate

- **Severity / evidence:** Medium, source-verified.
- **Where:** charged rate `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` (`:71-86`) = `prime + (spread + stepUp + packageSpread) × standingFactor`; readouts `src/farmbench/tools/registry/finance.ts#get_credit_status` (`:1424-1429`) publishes `rateBps` for `authoritativeProduct` (`equipment_term` or `government_direct`) and no line rate, and `#get_lender_status` (`:1712-1716`, `:1750-1754`) publishes `creditRateBps('operating_line', rating, 8)` which omits step-up, package spread and standing factor.
- **Why it matters:** an agent budgeting interest from `get_credit_status`/`get_lender_status` sees a rate that differs from what the Night actually charges.
- **Exact fix:** extract one `operatingLineRateBps(state, clock)` (in `credit.ts` or `lending-night.ts`) used by `interestAccrualNight` and by both readouts; publish `{rateBps, primePct, ratingSpreadPts, stepUpPts, packageSpreadPts, standingFactor}` inside `operatingLine`, and rename the unrelated `rateBps`.
- **Positive regression:** with rating B, a step-up of 1, package spread 1 and lender score 85, `get_credit_status.operatingLine.rateBps` equals the rate `accrueInterest` receives in the same Night.
- **Negative regression:** a caller-supplied `rateBps`/`primePct` is echoed in `ignoredArgs` and does not change the published line rate.

### OLC-04 — `repay_operating_line` reports `OK` when it pays nothing

- **Severity / evidence:** Medium, source-verified.
- **Where:** `src/farmbench/tools/registry/finance.ts#repay_operating_line` (`:489-525`) always returns `code: 'OK'` after `repayOperatingLine`; `src/farmbench/engine/finance.ts#repayOperatingLine` (`:329-334`) returns the input state unchanged when `payment <= 0` (zero debt or non-positive cash).
- **Why it matters:** an agent receives a success envelope with `paidCents: 0` and no reason, and cannot tell "already clear" from "no cash".
- **Exact fix:** in the handler, before calling the engine: if `state.finance.debtCents <= 0` return `NOTHING_TO_REPAY`; if `state.finance.cashCents <= 0` return `INSUFFICIENT_FUNDS` with `{requiredCents, shortfallCents, enablingTool: 'sell_spot'}` (borrowing cannot help a repayment). Keep `OK` with `paidCents < requestedCents` only when a partial payment actually posted, and add `clamped: true`.
- **Positive regression:** repay 1,000¢ with 1,500¢ cash and 900¢ debt posts 900¢, returns `OK` with `paidCents: 900`.
- **Negative regression:** repay with 0 cash leaves the ledger untouched and returns `INSUFFICIENT_FUNDS`; repay with 0 debt returns `NOTHING_TO_REPAY`.

### OLC-05 — Night-initiated draws bypass the new-debt covenant and the persisted package limit

- **Severity / evidence:** Medium, source-verified.
- **Where:** `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` (`:91-101`) and `src/farmbench/engine/finance.ts#serviceDueTermLoans` (`:671-681`) call `borrowOperatingLine` directly; the `new_debt_without_consent` marker and `lenderLineLimitCents` check exist only in `src/farmbench/tools/registry/finance.ts#borrow_operating_line` (`:386-415`, `:464-467`).
- **Why it matters:** the same economic event (more line debt) is covenant-marked only when the agent calls the tool; forcing cash negative or having a term loan mature borrows without the marker and beyond the filed package limit. The covenant therefore measures a caller path, not state.
- **Exact fix:** move the covenant input write and the package-limit check into `borrowOperatingLine` (or a shared wrapper) so every caller is treated once; if mandatory-payment draws are intentionally exempt, encode an explicit `reason` argument and document it in `lat.md/finance.md`.
- **Positive regression:** spending cash to −50,000¢ at the line (auto sweep) produces the same `no_new_debt` covenant input as an equivalent manual draw.
- **Negative regression:** a consented manual draw records consent and no breach; a term-loan servicing draw still posts and respects the package limit.

### OLC-06 — Line draws are not gated by rating or standing

- **Severity / evidence:** Medium, source-verified.
- **Where:** `src/farmbench/tools/registry/finance.ts#borrow_operating_line` (`:376-484`) never calls `creditProductAvailable` (`credit.ts` `:779-810`, which returns `NO_NEW_CREDIT` for rating D) or reads `creditRatingFromApplications` for gating (only for consent conditions, `:443`). `get_credit_status` deliberately maps D→C for pricing (`:1277`, `:1304`).
- **Why it matters:** after a covenant default (rating D) the farm can keep drawing and is priced at the C spread; the "no new credit" rule exists for every other product.
- **Exact fix:** at draw, consult the same `creditProductAvailable('operating_line', rating, …)` authority (and a `COVENANT_DEFAULT` check); return `NO_NEW_CREDIT`/`LINE_IN_DEFAULT` with `enablingTool: 'get_lender_status'` and a cure path. If drawing on an existing line is intentionally exempt, state it in the tool description and `lat.md/finance.md`.
- **Positive regression:** a farm with `covenant_default:<year>` cannot draw; after cure/waiver it can.
- **Negative regression:** an A/B-rated farm's draw is unchanged.

### OLC-07 — The calibrated commercial operating lender table is dead; the line charges above its band

- **Severity / evidence:** Medium, source-verified.
- **Where:** `CALIBRATED_LENDERS.commercialOperating = {minRatePct 7.75, maxRatePct 8.75, primeSpreadPct 1, termYears 1, blanketLien true}` (`src/farmbench/engine/calibrated-finance.ts` `:509-516`) has **no caller anywhere in `src/`** (grep). The line instead prices `DEFAULT_PRIME_PCT` 8.0 + `RATING_SPREAD_PCT` 2.5/4/6 (`credit.ts` `:81-85`, `:909`, `:357-375`) → 10.5–14%, and the 275-day term is a separate constant (`credit.ts` `:817-828`, `lender.ts` `:51`).
- **Why it matters:** the working-capital source is materially more expensive than its own calibrated lender table, and the table creates a second, divergent rate authority. The prompt's rule "a helper, constant … without a live caller is not an implemented loop" applies directly.
- **Exact fix:** choose one authority. Either wire `commercialOperating` into `creditRatePct`/`operatingLineRateBps` (band-limited, with the rating spread as a bounded adjustment), or delete the entry and document in `lat.md/finance.md` that `RATING_SPREAD_PCT` is the sole line-pricing table and why it exceeds the former band.
- **Positive regression:** at B rating and neutral standing, the line rate falls inside the published commercial operating band, and `get_lender_status.recorded.rateBps` equals it.
- **Negative regression:** an A rating is not cheaper than the band floor and a C rating is not cheaper than B; a caller-supplied rate changes nothing.

### OLC-08 — The `pay_off_lien` insufficiency hint cannot enable the payoff

- **Severity / evidence:** Medium, source-verified.
- **Where:** `src/farmbench/tools/registry/finance-credit.ts#pay_off_lien` (`:1042-1081`): `payoffCents = accountBalanceCents(ledger,'operating_loan')`; when `cash < payoffCents` it returns `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'`. But `borrowOperatingLine` increases `operating_loan` by exactly the borrowed amount (`src/farmbench/engine/finance.ts` `:291-311`), so `cash − payoffCents` is invariant under borrowing.
- **Why it matters:** following the advertised recovery path can never succeed; the agent loops until the round budget or failure lock.
- **Exact fix:** point the hint at a cash source that does not increase the secured principal (e.g., `sell_spot` or `harvest_field`), or compute the payoff as `max(0, operating_loan − drawable_principal)` and explain that new draws are not usable; better, allow `pay_off_lien` to accept a partial payment that reduces principal and records progress.
- **Positive regression:** with cash from a grain sale ≥ principal, `pay_off_lien` posts and `release_lien` succeeds.
- **Negative regression:** with zero cash the refusal names a non-circular enabling tool and posts nothing.

---

## Low

### OLC-09 — No invariant ties `finance.debtCents` to the operating-line ledger

- **Severity / evidence:** Low, source-verified.
- **Where:** `src/farmbench/engine/state/invariants.ts#assertLedger` (`:1232-1271`) enforces cash and term-loan parity only; `#assertFinance` (`:1274-1329`) does not check `debtCents` against `operating_loan + accrued_interest`. NAV reads `debtCents` directly (`scoring.ts` `:829-834`).
- **Exact fix:** in `assertLedger`, add `accountBalanceCents(ledger,'operating_loan') + accountBalanceCents(ledger,'accrued_interest') === state.finance.debtCents` with a named error.
- **Positive regression:** draw → accrue → repay leaves the counter equal to the ledger sum.
- **Negative regression:** a hand-built state with `debtCents` bumped without a posting fails the invariant sweep.

### OLC-10 — The `insurance_maintained` covenant is farm-level, not per-crop

- **Severity / evidence:** Low, source-verified.
- **Where:** `src/farmbench/engine/lender.ts#checkLenderCovenants` (`:1088`, `:1100`) calls `covenantInputsFromState(state, navCents)` without `cropId`; `src/farmbench/engine/insurance-engine.ts#cropPolicyActiveFor` (`:48`) then accepts any active policy.
- **Exact fix:** pass the covenant's target crop where one exists, or document the farm-level test explicitly in `lat.md/finance.md`.
- **Positive regression:** an active corn policy does not satisfy a covenant tied to a failed soybean sale.
- **Negative regression:** no policy at all still breaches `insurance_maintained`.

### OLC-11 — `line_due` and `covenant_check` deadlines appear only when term loans exist

- **Severity / evidence:** Low, source-verified.
- **Where:** `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines` (`:273-280`) wraps both `add` calls in `if ((state.finance.termLoans ?? []).length > 0)`. A farm with line debt but no term loans sees neither.
- **Exact fix:** gate on `state.finance.debtCents > 0 || (state.finance.termLoans?.length ?? 0) > 0` (or always emit them when the final year is current), and add the operating-line balance/rollover to `upcomingObligationItems` with `get_lender_status`/`repay_operating_line` enabling tools.
- **Positive regression:** a farm with a 1,000,000¢ line draw and no term loans sees `line_due` and `covenant_check` within the horizon.
- **Negative regression:** a farm with no debt sees neither.

### OLC-12 — `get_credit_status` names `request_credit` as the next tool although the line is refused there

- **Severity / evidence:** Low, source-verified.
- **Where:** `src/farmbench/tools/registry/finance.ts#get_credit_status` (`:1476`) returns `enablingTool: 'request_credit'`; `src/farmbench/tools/registry/finance-credit.ts#request_credit` (`:183-195`) refuses `operating_line`. `availableLineCents` (`:1450-1453`) also ignores the persisted package limit and pledged headroom.
- **Exact fix:** inside the `operatingLine` block publish `enablingTool: 'borrow_operating_line'` (and `repay_operating_line` when debt > 0), and compute available cents as `min(tier+headroom, persistedLimit+headroom) − debt`.
- **Positive regression:** the advertised line tool is callable and the advertised available cents equals what `borrow_operating_line` accepts at the margin.
- **Negative regression:** `request_credit`-only products keep their existing hint.

### OLC-13 — Prompt-cited pricing symbols do not price

- **Severity / evidence:** Low, source-verified (prompt/design citation, not a runtime defect).
- **Where:** `src/farmbench/engine/credit.ts#creditDecision` (`:385-484`) and `src/farmbench/engine/finance.ts#borrowOperatingLine` (`:274-312`) take no prime/standing input and compute no rate; the pricing authority is `finance/lending-night.ts#interestAccrualNight` (`:71-86`).
- **Exact fix:** correct the prompt/`lat.md` citation to `interestAccrualNight` + `creditRateSpreadPct` + `lenderStandingTermFactor`, and add a one-line `lat.md/finance.md` note that `creditDecision` is underwriting-only.
- **Positive regression:** `lat check` resolves every cited symbol and a reader finds the rate formula at the cited location.
- **Negative regression:** no behavior change.

### OLC-14 — Lender standing has no positive recovery path

- **Severity / evidence:** Low, source-verified.
- **Where:** `LENDER_REPUTATION_KEY` (`src/farmbench/engine/reputation.ts` `:74`) is written only by `recordDefaultReputation` via `recordLoanDefaultConsequences` (`credit.ts` `:667-677`); grep shows no positive adjustment.
- **Exact fix:** add a bounded positive event (e.g., on full operating-line repayment or a clean rollover) through the same `adjustReputation` authority, or document that lender standing is intentionally a one-way default record.
- **Positive regression:** a clean year with full repayment raises the score by a bounded amount.
- **Negative regression:** a default still applies exactly one −25/−30 hit and the score stays clamped 0..100.

### OLC-15 — Uncovered property tax runs cash negative instead of booking a payable

- **Severity / evidence:** Low, source-verified.
- **Where:** `src/farmbench/engine/property-tax.ts#applyPropertyTax` (`:119-148`) posts the full installment to cash and only records `paymentShortfallCents`; `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` (`:426-497`) instead posts covered cents to cash and the shortfall through `postUncoveredObligation` to `accounts_payable`.
- **Exact fix:** mirror the lease path: post `covered = paymentDue − shortfall` to cash and route the shortfall through `postUncoveredObligation(..., 'property_tax:<year>:<installment>', …, 'taxes')` so it stays a payable.
- **Positive regression:** with 10,000¢ cash and a 30,000¢ installment, cash pays 10,000 and 20,000 sits in accounts payable; the failure candidate is still recorded.
- **Negative regression:** with sufficient cash the full installment posts as today.

### OLC-16 — `file_lender_package` rejects a projection-artifact-only call

- **Severity / evidence:** Low, source-verified.
- **Where:** `REQUIRED_TOOL_ARGS.file_lender_package = [['documents','doc','documentIds']]` (`src/farmbench/tools/registry.ts` `:581`) is applied by `withDeclaredRequiredArgs` (`:795-839`), while the handler explicitly accepts `projectionArtifactId` alone (`registry/finance-credit.ts` `:622-627`).
- **Exact fix:** add `projectionArtifactId` to the required alternative group (or add it to the schema's `anyOf`).
- **Positive regression:** `file_lender_package({projectionArtifactId})` passes boundary validation and files the verified projection.
- **Negative regression:** an empty call still fails as `VALIDATION_ERROR`.

### OLC-17 — Cash-flow projection and alert ignore available line credit

- **Severity / evidence:** Low, source-verified.
- **Where:** `src/farmbench/tools/registry/finance.ts#project_cash_flow` (`:1237-1251`) computes `cash − payables`; `src/farmbench/engine/observe-views.ts` (`:5285-5321`) marks `critical` when payables exceed cash. Neither includes `operatingLineCents − debtCents`.
- **Exact fix:** publish `availableCreditCents` and a `projectedBalanceWithCreditCents` (or label the basis explicitly `cash_only` everywhere) so an agent can distinguish a true shortfall from a line-covered one.
- **Positive regression:** with 100¢ cash, 1,000¢ payables and 5,000¢ line headroom, the alert is not `critical` (or carries an explicit "covered by line" note).
- **Negative regression:** with no headroom the current critical alert is unchanged.

---

## Prompt-cited realities checked and not re-reported

| Prompt item | Current reality | Evidence |
|---|---|---|
| `DEFAULT_PRIME_PCT = 8.0` | Present | source-verified |
| `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500,000` | Present (emergency micro, not the line) | source-verified |
| `COVENANT_CHECK_DAY = 306`, thresholds 500,000 / 0.6 / 1.2 / 200,000 | Present and matching the docs | source-verified |
| `SALE_REQUIRES_LIEN_RELEASE` at sale outlets | Present and broadly wired | source-verified |
| Year-scoped `no_new_debt` marker | Fixed in the current tree (markers are `<marker>:<year>` and cleared by waiver/lien release) | source-verified |
| Fractional draw returns `VALIDATION_ERROR` | Fixed in the current tree (handler checks `Number.isSafeInteger`) | source-verified |
| Disbursement past the horizon returns `LEAD_TIME_EXCEEDS_HORIZON` before any guarantee fee | Present (`registry/finance-credit.ts` `:380-410`) | source-verified |
| `refinance_loan` one-refinance guard | Present (`registry/finance.ts`, per prompt note TL-06) | source-verified |
