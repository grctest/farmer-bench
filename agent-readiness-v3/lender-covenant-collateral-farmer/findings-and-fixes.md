# Findings and fixes — lender-covenant and collateral farmer (v3)

Severity-ranked re-analysis. `LC-n` ids are introduced by this audit: no `agent-readiness/` or `agent-readiness-v2/` folder exists for this scenario, so there are no prior per-scenario findings to carry forward. Status vocabulary is FIXED / still-open / NEW; every finding below was re-derived from current source and re-probed with seed `1` (probes `probe-lender-{discover,covenants,credit,wiring,lien,year}.ts`). LC-8 is marked still-open because it is the documented cross-persona profitability gap requiring external data or a product decision. No v1/v2 line number was trusted.

## Ranked summary

| Rank | ID | Severity | Status | Finding |
|---:|---|---|---|---|
| 1 | LC-1 | Critical | NEW | `file_lender_package` vocabulary ≠ engine; complete package impossible, day-275 rollover freezes line to current debt (0 if debt-free) |
| 2 | LC-2 | High | NEW | Provider schema omits `documents` (and `collateralValueCents`) for the finance tools that need them |
| 3 | LC-3 | High | NEW | `get_lender_status` is a what-if calculator, not a state read; no tests/thresholds/headroom |
| 4 | LC-4 | High | NEW | Eligible-collateral/borrowing-base helpers dead; land tenure/mortgages never feed collateral |
| 5 | LC-5 | High | NEW | Pledges report headroom but never raise the line; conflicting 60% vs 70% advance rates; caller-stated values |
| 6 | LC-6 | High | NEW | Guarantee pricing is calculator-only: no fee, no discount, no unlocked credit; FSA-guaranteed terms ignored |
| 7 | LC-7 | High | NEW | `government_direct` unreachable from real state; only caller `cashFlowProjectionFiled` approves |
| 8 | LC-8 | High (design) | still-open | No profitability floor or bankability reward; seed-1 covenant-keeper year loses ~$5.43M |
| 9 | LC-9 | Medium | NEW | `request_credit`/`get_credit_status` trust caller `rating`/`primePct` |
| 10 | LC-10 | Medium | NEW | Calibrated commercial-denial screen degenerate and advisory-only; `fsaFallbackProduct` dead |
| 11 | LC-11 | Medium | NEW | Covenant rate step-up written but never read; line interest hardcoded at 800 bps |
| 12 | LC-12 | Medium | NEW | Published per-product processing lags overridden to 3/7 days |
| 13 | LC-13 | Medium | NEW | Supplier hold bypassed by omitting caller-supplied `supplierId` |
| 14 | LC-14 | Medium | NEW | Re-filing a lender package silently drops previously filed documents |
| 15 | LC-15 | Medium | NEW | Observation blind to covenant/review/headroom deadlines; distress/covenant notices lack enabling tools |
| 16 | LC-16 | Low | NEW | No lien/collateral NAV bucket; pledged assets scored identically in both bases |

---

## LC-1 — Critical: NEW — filing the lender package destroys the operating line

**Intent:** `lat.md/finance.md#Lender covenants and collateral` says `lenderPackageStatus` checks required documents, and `operatingLineRollover` should roll the line forward for a complete, clean package (`src/farmbench/engine/lender.ts:494-524`).

**Current reality:** `file_lender_package` filters documents against `['cash_flow_projection','farm_plan','financial_statements','tax_returns']` (`src/farmbench/tools/registry/finance-credit.ts:338-349`), while the engine requires `LENDER_PACKAGE_DOCUMENTS = ['balance_sheet','cash_flow_projection','prior_year_tax_return','insurance_proof','lease_copies','crop_plan']` (`src/farmbench/engine/lender.ts:40-47`). Only one name overlaps. Probe: filing all six engine documents recorded only `lender_doc:cash_flow_projection` with five still missing; filing the four tool-known documents recorded three names the engine ignores. Because `rolloverOperatingLine` returns early when nothing is filed (`lender.ts:706`), not filing preserves the line while filing the documented package freezes it to `min(line, debt)` (`:713-722`). Probe at day 275: line 5,000,000c → 1,000,000c with debt 1,000,000c, and → 0 with debt 0. Full-year probe: line went 5,000,000c → 0 around day 275 with `line_frozen:0` and `OPERATING_LINE_FROZEN`.

**Fix:** import `LENDER_PACKAGE_DOCUMENTS` in `finance-credit.ts` and use it as the `known` set (`:338`). Add a regression that filing all six yields `lenderPackageStatus(...).complete === true`, `operatingLineRollover({day:275, packageStatus, openBreaches:0}).rollsForward === true`, and that the Night rollover leaves `operatingLineCents` unchanged.

## LC-2 — High: NEW — finance tool schemas omit the arguments the handlers need

**Current reality:** `exportToolSchemas()` builds provider schemas from hand-written `inputSchema` or generated fallback keys (`src/farmbench/tools/registry.ts:238-243`, `:370-390`, `:584-602`), and `validateToolArgs` is permissive for generated tools (`src/farmbench/runner/tool-validation.ts:39-46`). `file_lender_package` has no hand-written schema and no generated key entry, and `documents` is absent from the global key list (`src/farmbench/tools/input-schema-fallbacks.json`); `exportToolSchemas()` probe showed its properties are only `action`, common keys and `dry_run`. `pledge_collateral`'s generated keys include `collateralId` but not `collateralValueCents`/`collateral_value_cents`. Direct `invokeTool` accepted both in probes, but a schema-conforming native tool caller cannot express them.

**Fix:** hand-write closed `inputSchema` for `file_lender_package` (`documents: string[]` enum of `LENDER_PACKAGE_DOCUMENTS`) and `pledge_collateral` (`collateralValueCents` integer, minimum 1), or regenerate `input-schema-fallbacks.json` with those keys; verify through `exportToolSchemas()`.

## LC-3 — High: NEW — lender status is a calculator, not a state read

**Current reality:** the `get_lender_status` handler derives every field from caller arguments defaulting to 0/`B`/1 (`src/farmbench/tools/registry/finance.ts:1027-1091`): base from `receivablesCents`/`inventoryCents`/`haircutPct`, breach from `debtCents`/`ebitdaCents`/`maxRatio`, package from `filedDocuments`, limit/rollover from caller `day`/`openBreaches`, band/rating/guarantee from `lenderReadoutExtras`. Probe: no-arg call on cash 10,000,000c / line 5,000,000c / NAV 26,586,000c returned base 0, limit 0, all six docs missing, `WATCH`/`B`; it was unchanged after filing. Only `termLoans` and `defaultedLoanId` read state (`:1092-1099`).

**Fix:** seed defaults from `covenantInputsFromState(state, computeNav(state).total)`, `lenderFiledDocuments(...)`, ledger balances and `state.clock.day`; return per-test `covenantResults` and a state-derived collateral breakdown; keep overrides behind an explicit `whatIf` flag.

## LC-4 — High: NEW — collateral/borrowing-base helpers are dead; land never feeds collateral

**Current reality:** `eligibleCollateralCents` and `collateralAdvanceCents` are exported through `src/farmbench/public/engine.ts:377,480` but have no engine/tool caller (`src/farmbench/engine/lender.ts:126-147`); the only base computation on the tool surface is the legacy caller-argument `borrowingBaseCents` (`:150-162`). `covenantInputsFromState`/`covenantResults` are called only by `checkLenderCovenants` at Night. `LandParcelState.tenure`/`marketValueCents`/`mortgageBalanceCents` (`src/farmbench/engine/state/land-state.ts:14-25`) are absent from `EligibleCollateral` (`lender.ts:106-123`).

**Fix:** make the state-derived helpers the ones the tools call; add an owned-land-equity collateral bucket from parcels (value less mortgage) or remove the land-collateral claim from `lat.md/land-water.md#Parcels and ownership`.

## LC-5 — High: NEW — pledges do not unlock credit; two advance rates

**Current reality:** `pledge_collateral` reports `borrowingHeadroomCents` from `pledgedCollateralHeadroomCents` (`src/farmbench/tools/registry/finance-credit.ts:489-491`; `src/farmbench/engine/credit.ts:624-632`) but the line stayed 5,000,000c before/after a 2,000,000c pledge — `borrowOperatingLine` caps only on `operatingLineCents` (`src/farmbench/engine/finance.ts:37-42`). `ADVANCE_RATE_PCT = 0.7` (`lender.ts:25`) conflicts with `COLLATERAL_ADVANCE_PCT = 60` (`credit.ts:608`). Collateral values are caller-stated with no check against lot/parcel records (`finance-credit.ts:443-465`).

**Fix:** feed pledged value into the draw cap (or drop the headroom claim and document pledges as consent records); consolidate on one advance constant; derive the value from the referenced asset; update the stale `lienSaleGuard` comment (`lender.ts:444-448`).

## LC-6 — High: NEW — guarantees are a read-only calculator

**Current reality:** `guaranteePricingCents`/`GUARANTEE_FEE_BPS` are called only by `lenderReadoutExtras` (`src/farmbench/engine/lender.ts:755-807`, `:824-860`), reached only from `get_lender_status` on caller arguments (`finance.ts:1066-1068`, `:1089-1091`); a probe's 12,000c fee never left the response. A denied `government_direct` names `government_guaranteed` as a fallback (`src/farmbench/engine/credit.ts:196-217`), but that product is approved unconditionally at prime+rating spread (1,200 bps at B/8) with no fee or 90% FSA coverage from `CALIBRATED_LENDERS.fsaGuaranteed` (`src/farmbench/engine/calibrated-finance.ts:421-425`).

**Fix:** add a mutation tool that prices and posts the guarantee fee, records a guarantee marker, and stores the discounted rate; gate `government_guaranteed` on that marker; price it from the calibrated FSA-guaranteed terms.

## LC-7 — High: NEW — government-direct credit cannot be approved from real state

**Current reality:** `request_credit` requires `filed:cash_flow_projection:` and a filed farm plan for government direct (`src/farmbench/tools/registry/finance-credit.ts:150-159`). No tool writes those `filed:` keys: `COMPLIANCE_FILING_REQUIREMENTS` ids are acreage/insurance/prevented-planting/application/movement/property-tax/lease (`src/farmbench/engine/compliance-system.ts:53-117`) and `file_report` writes `filed:<requirement.id>:<day>` (`src/farmbench/tools/registry/compliance.ts:471-508`). Probe: denial + `record_farm_plan` + `file_lender_package` still returned `FILING_REQUIRED`; adding `cashFlowProjectionFiled:true, farmPlanFiled:true` approved at 538 bps / 45-day lag.

**Fix:** add a tool or extend `file_lender_package` to write the credit-prerequisite `filed:` markers, and have `request_credit` recognize a recorded farm plan / lender cash-flow projection.

## LC-8 — High (design): still-open — no profitability floor or bankability reward

**Evidence:** full-year seed-1 covenant-keeper probe ended NAV 21,153,013c from 26,586,000c (−5,432,987c), no bankruptcy, balanced ledger; the sibling no-op year ended 21,178,013c, a 25,000c difference equal to the single waiver fee. `docs/reference/scripted-year-baseline.json` seed 1 `profitCents: -5634594`. `scoring.ts` has no lien/collateral bucket (`src/farmbench/engine/scoring.ts:305-340`, `:419-453`). Recorded as a cross-persona open item in `lat.md/agent-readiness.md#Final remediation pass (current implemented state)`.

**Fix status:** still-open; needs external economic data and a product decision on a profitability floor / bankability reward. No local constant change is defensible.

## LC-9 — Medium: NEW — caller-controlled rating and prime

**Current reality:** `request_credit` takes `rating` from the caller with state as fallback and `primePct` straight from the caller (`src/farmbench/tools/registry/finance-credit.ts:130-149`); `get_credit_status` defaults to `government_direct`/`B`/0 (`src/farmbench/tools/registry/finance.ts:998-1016`). Probe: `rating:'A', primePct:0` → 250 bps / 3-day lag vs state-default B at prime 8 → 1,200 bps / 7-day lag, with state rating still `B`.

**Fix:** derive both from state (`creditRatingFromApplications`, published prime) and report overrides in `ignoredArgs`; add a regression that an overdraft-downgraded farm cannot self-certify A-rate credit.

## LC-10 — Medium: NEW — calibrated denial screen never denies

**Current reality:** `request_credit` sets `navCents = Math.max(0, cashCents)`, computes `workingCapitalRatio = cash/cash = 1`, `debtToAsset = debt/cash`, `dscr: 1.2` hardcoded (`finance-credit.ts:176-184`); `commercialDenialReason` is echoed only into `commercialScreen` (`:303`) and `creditDecision` ignores it, while `fsaFallbackProduct` (`calibrated-finance.ts:467-475`) has no callers.

**Fix:** compute the screen from real NAV/ledger cash flow, gate approval on it, record a `commercial_denial:` marker, and wire the FSA fallback.

## LC-11 — Medium: NEW — covenant rate step-up is dead; line rate hardcoded

**Current reality:** `checkLenderCovenants` writes `programsState.funds['lender_spread_step_up_pts']` (`src/farmbench/engine/lender.ts:638-641`) with no reader in `src/`; `interestAccrualNight` calls `accrueInterest(state, 800, 1, clock)` (`src/farmbench/engine/finance/lending-night.ts:52`). A breach costs a one-time waiver fee, never a higher ongoing rate.

**Fix:** compute the line rate from prime + rating spread + step-up and pass it to `accrueInterest`; add a regression that a waived breach raises later interest.

## LC-12 — Medium: NEW — per-product processing lags overridden

**Current reality:** `BASE_LAG_DAYS` publishes 21 days for `government_guaranteed`, 30 for `storage_facility`, 2 for `dealer_financing`, 1 for `supplier_credit` (`src/farmbench/engine/credit.ts:53-63`), but `creditDecision`'s final approval branch returns `rating === 'A' ? 3 : 7` for all of them (`:261-266`). Probe: government_guaranteed disbursed in 7 days.

**Fix:** return `creditProcessingLagDays(product, rating)` in the final branch, preserving the A-rating short lag only where documented.

## LC-13 — Medium: NEW — supplier hold bypass

**Current reality:** `record_returned_payment` writes `supplier_hold:<id>` (`finance-credit.ts:588-598`); `request_credit` checks `supplierHoldOnRecord(applications, supplierId || undefined)` (`finance-credit.ts:169-175`), and with no `supplierId` the helper matches only the bare `supplier_hold` key (`src/farmbench/engine/credit.ts:573-584`). Probe: supplier credit approved when `supplierId` omitted, denied when supplied.

**Fix:** match any `supplier_hold*` prefix when no supplier is named; require an explicit matching id to clear; add a regression.

## LC-14 — Medium: NEW — re-filing a package drops prior documents

**Current reality:** the rebuild at `finance-credit.ts:358-361` removes entries present in both the old list and the new submission. Probe: filing `cash_flow_projection`, then `[cash_flow_projection, farm_plan]`, left only `lender_doc:farm_plan`.

**Fix:** make filing strictly additive (`[...applications, ...keys.filter(k => !applications.includes(k))]`) and add a re-file regression.

## LC-15 — Medium: NEW — observation and notices are not lender-actionable

**Current reality:** `buildObservation.finance` has only cash/debt/line/NAV (`src/farmbench/engine/observe.ts:1166`); `namedDeadlines` has no lender review/rollover/covenant dates (`:1608-1771`); `noticeEnablingTool` has no cases for `COVENANT_WAIVER`, `COVENANT_DEFAULT`, `OPERATING_LINE_FROZEN`, `OVERDRAFT_DISTRESS`, `RETURNED_PAYMENT` or `LIEN_RELEASED` (`:1953-1967`); the opportunity slice is production-only (`:1148`).

**Fix:** add lender deadlines and a finance opportunity, and map covenant/distress notices to enabling tools.

## LC-16 — Low: NEW — scoring ignores liens and pledged assets

**Current reality:** `computeNav` and `forcedLiquidationNav` price asset buckets with generic haircuts only (`src/farmbench/engine/scoring.ts:305-340`, `:325-340`); there is no lien/collateral bucket, so pledged assets score identically in both bases (`scoreFarmRun`, `:419-453`). A clean covenant record earns no score advantage.

**Fix:** add an explicit lien/collateral treatment (e.g. a liability for pledged proceeds or a bankability NAV adjustment) if the design intends scoring to reward covenant discipline; otherwise document that scoring is intentionally lien-agnostic.
