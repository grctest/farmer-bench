# Findings and fixes — lender-covenant and collateral farmer (v4)

Severity-ranked re-analysis with exact file/symbol evidence. Every v3 finding (LC-1..LC-16) was re-opened against current source; no v3 line number was trusted. V1/v2/v3 folders, `CHANGELOG.md` and `lat.md/agent-readiness.md` were consulted so applied fixes are credited. One seed-1 probe (`/tmp/opencode/probe-v4-lender.ts`) covered package filing, lender status and caller-arg rejection; Night windows, guarantee economics and NAV claims are **source-verified, runtime not re-probed**. No probe result is invented.

Severity: **Critical** blocks the core bankability loop; **High** blocks or misleads a competent agent; **Medium** advisory/dead or value-destroying; **Low** detail drift. Status: **FIXED** verified closed; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).

---

## LC-1 — Critical — FIXED — package vocabulary frozen the operating line

**v3:** `file_lender_package` filtered against four names (`cash_flow_projection`, `farm_plan`, `financial_statements`, `tax_returns`) while the engine required six; only one overlapped, so a complete package was impossible and day-275 rollover froze the line to current debt (zero when debt-free).

**Current evidence.** `src/farmbench/tools/registry/finance-credit.ts:353-359` now builds `known = new Set<string>(LENDER_PACKAGE_DOCUMENTS)` from the engine constant at `src/farmbench/engine/lender.ts:42-47`. Probe: filing all six engine names returned `{code:'OK', filedCount:6}` and all six appear in `get_lender_status.filedDocuments` with `package.complete:true`. The engine rollover (`lender.ts#operatingLineRollover:532-562`) rolls forward on a complete, breach-free package; `rolloverOperatingLine` (`:737-772`) freezes only when the decision fails. **Fix:** none; preserve with a regression that filing all six yields `package.complete === true` and a clean day-275 rollover leaves `operatingLineCents` unchanged.

**Residual (by design):** an *incomplete* package still freezes the line at `min(line, debt)` (`lender.ts:751-754`), and not filing skips the check (`:744`). The critical impossibility is closed; keep a regression so the engine document list and tool `known` set never diverge again.

## LC-2 — High — FIXED — provider schemas omitted handler arguments

**v3:** no `documents` for `file_lender_package`, no `collateralValueCents` for `pledge_collateral`.

**Current evidence.** `src/farmbench/tools/input-schema-fallbacks.ts:164-260` (`V3_HANDLER_ARG_KEYS`) now lists `documents`, `documentIds`, `collateralValueCents`, `collateral_value_cents`, `whatIf`, `filedDocuments`; it is spread into `COMMON_TOOL_ARG_KEYS` (`:268-269`) and merged into every fallback schema by `fallbackArgKeysFor` (`:393-399`). **Fix:** none; keep a schema-regeneration regression asserting these keys survive `exportToolSchemas()`.

## LC-3 — High — FIXED — lender status was a what-if calculator

**v3:** no-arg `get_lender_status` returned base 0, limit 0, all docs missing, `WATCH`/`B` regardless of state.

**Current evidence.** `src/farmbench/tools/registry/finance.ts#get_lender_status:984-1104` now derives defaults from state: `computeNav`, `covenantInputsFromState`, `lenderFiledDocuments`, `borrowingBaseFromState`, `state.clock.day`, `openCovenantBreaches`, `covenantResults`, and `creditRatingFromApplications`; caller overrides apply only when `whatIf === true` (`:1015-1048`) and the flag is echoed (`:1093`). Probe: no-arg call returned `whatIf:false`, `navCents:21134000`, `borrowingBaseCents:184800`, 7 `covenants`, real `covenantInputs`, `packageComplete:true`; a `whatIf:true, rating:'A'` call returned `rating:'A'` with a caller base — overrides correctly gated. **Fix:** none; keep a regression that no-arg status equals state-derived helpers and that overrides appear only under `whatIf`.

## LC-4 — High — FIXED — collateral helpers dead; land never fed collateral

**Current evidence.** `src/farmbench/engine/lender.ts#eligibleCollateralFromState:130-155` builds the collateral picture from ledger inventory/prepaid balances **and owned-land equity** from `state.land.parcels` (`:141-147`, `tenure==='owned'`, `marketValueCents - mortgageBalanceCents`); the `EligibleCollateral` interface carries `ownedLandEquityCents` (`:125-126`). `borrowingBaseFromState` (`:158-160`) uses it and is called by `get_lender_status` (`finance.ts:996`) and both `request_credit` branches (`finance-credit.ts:251,313`). **Fix:** none; keep a regression that an owned, unmortgaged parcel increases the reported borrowing base.

## LC-5 — High — FIXED — pledges did not unlock credit; two advance rates

**Current evidence.** `src/farmbench/engine/finance.ts#borrowOperatingLine:237-243` now caps draws at `operatingLineCents + pledgedCollateralHeadroomCents(funds)`, so a recorded pledge raises the usable line. `pledge_collateral` derives `collateralValueCents` from the referenced machine/structure/lot resale value when no caller value is given (`finance-credit.ts:481-492`), and reports derived headroom (`:525-528`). One advance rate now: `src/farmbench/engine/lender.ts:27` defines `ADVANCE_RATE_PCT = COLLATERAL_ADVANCE_PCT / 100` with `COLLATERAL_ADVANCE_PCT = 60` (`src/farmbench/engine/credit.ts:635`). **Fix:** none; keep a regression that a pledge increases the max draw and that no second literal advance rate is reintroduced.

## LC-6 — High — still-open — guarantees remain a read-only calculator

**Current evidence.** `GUARANTEE_FEE_BPS = 150`, `GUARANTEE_RATE_DISCOUNT_BPS = 200` and `guaranteePricingCents` (`src/farmbench/engine/lender.ts:794-837`) are reached only from `lenderReadoutExtras` (`:891`) via `get_lender_status`; no tool in `src/farmbench/tools/` prices/posts a guarantee fee, records a guarantee marker, or stores a discounted rate. `government_guaranteed` is approved unconditionally at prime + rating spread (`src/farmbench/engine/credit.ts#creditRatePct:152-170`, 1,200 bps at B/8) with no 150 bps fee and no FSA coverage gate from `CALIBRATED_LENDERS.fsaGuaranteed`.

**Exact fix.** Add a mutation tool that prices and posts the guarantee fee, records a guarantee marker in `programsState.applications`, and stores the discounted rate; gate `government_guaranteed` on that marker and price from `CALIBRATED_LENDERS.fsaGuaranteed`. Source-verified, runtime not re-probed.

## LC-7 — High — FIXED — government-direct credit unreachable from state

**Current evidence.** `src/farmbench/tools/registry/finance-credit.ts:134-158` now derives `cashFlowProjectionFiled` from `filed:cash_flow_projection:` / `lender_doc:cash_flow_projection` markers and `farmPlanFiled` from `state.extendedSystems.farmPlan.plans` or filed markers; caller-supplied `cashFlowProjectionFiled`/`farmPlanFiled` go to `ignoredArgs` (`:140-145`). `creditDecision` gates on these real prerequisites (`src/farmbench/engine/credit.ts:197-218`). **Fix:** none; keep a regression that filing the cash-flow projection plus a farm plan, with a denial on record, approves `government_direct` without caller flags.

## LC-8 — High (design) — PARTIAL — published flags verified; seed 1 unprofitable; no bankability reward

**Current evidence.** `docs/reference/scripted-year-baseline.json:19-44` seeds 1/2/3 `profitCents` = −478,835 / +945,707 / +1,469,650 with `profitable` flags false/true/true. `scripts/check-reference-year.ts:13` still defines `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`, but it now only sets the threshold for the published flag; `:40-54` fails closed **both ways** when a published flag disagrees with recomputed profit. Seed 1 remains unprofitable (2/3 profitable) and no persona-specific profitability band exists. Bankability-specific scoring reward is still absent — carried under LC-16. **Fix:** none local; keep the bidirectional flag check and do not claim all seeds clear a floor.

## LC-9 — Medium — FIXED — caller-controlled rating and prime

**Current evidence.** `finance-credit.ts:135-145` derives `ratingRaw` from `creditRatingFromApplications(applications)` and `primePct = DEFAULT_PRIME_PCT`; caller `rating`, `primePct` are pushed to `ignoredArgs`. Probe: `request_credit {rating:'A', primePct:0}` returned `ignoredArgs:['rating','primePct']` and `rateBps:1200` (state B/8). `get_lender_status` caller rating is likewise confined to `whatIf` (`finance.ts:1037-1044`). **Fix:** none; keep a regression that a downgraded farm cannot self-certify A-rate credit.

## LC-10 — Medium — mostly FIXED — denial screen advisory-only

**Fixed:** `finance-credit.ts:175-191` now computes `navCents`, `currentLiabilitiesCents`, `debtToAsset`, `workingCapitalRatio` and `dscr` from real state and calls `commercialDenialReason` and `fsaFallbackProduct` (`src/farmbench/engine/calibrated-finance.ts:480-484`); both are reported in the response (`:246-249`, `:318`). **Open:** `creditDecision` (`:206-220`) is not passed the screen as an approval gate — `commercialDenialOnRecord` is a separate marker — so the screen never denies or reprices a request. **Exact fix.** Gate approval on `screen === null` (or map a screened denial to a `commercial_denial:` marker that `creditDecision` consumes) and wire the FSA fallback product into the denial response's underwriting path.

## LC-11 — Medium — FIXED — covenant spread step-up was dead

**Current evidence.** `src/farmbench/engine/finance/lending-night.ts:58-69` reads `programsState.funds['lender_spread_step_up_pts']` (`:61-62`) and computes `lineRateBps` from `DEFAULT_PRIME_PCT + creditRateSpreadPct(rating) + stepUpPts` before `accrueInterest` (`:63-69`); the writer is `src/farmbench/engine/lender.ts:674-679`. **Fix:** none; keep a regression that a waived breach raises subsequent line interest.

## LC-12 — Medium — FIXED — per-product processing lags overridden

**Current evidence.** `src/farmbench/engine/credit.ts#creditProcessingLagDays:128-141` publishes per-product lags; `creditDecision` uses it in every branch including the final approval (`:219-224`, `:227-269`), with the documented A-rating 3-day short lag preserved at `:266-269`. **Fix:** none; keep a regression that `government_guaranteed` at rating B disburses after its 21-day lag, not 7.

## LC-13 — Medium — FIXED — supplier hold bypass

**Current evidence.** `src/farmbench/engine/credit.ts#supplierHoldOnRecord:598-609` now matches any `supplier_hold:` prefix when no supplier is named (`:603-605`) and the exact supplier key when one is; `request_credit` passes `supplierId || undefined` (`finance-credit.ts:168-174`). **Fix:** none; keep a regression that omitting `supplierId` still blocks supplier credit when a hold is on record.

## LC-14 — Medium — FIXED — re-filing dropped prior documents

**Current evidence.** `finance-credit.ts:368-371` now builds `nextApplications` additively: `[...applications, ...keys.filter(key => !applications.includes(key))]`. Probe: filing all six once recorded `filedCount:6`. **Fix:** none; keep a re-file regression that prior documents persist.

## LC-15 — Medium — still-open — observation blind to lender events

**Current evidence.** `buildObservation.finance` (`src/farmbench/engine/observe.ts:1210-1220`) has only cash/debt/line/NAV. `namedDeadlines` (`src/farmbench/engine/observe-alerts.ts:309-408`) covers contracts, insurance, certifications, leases and compliance but no covenant/review/rollover date. `noticeEnablingTool` (`observe-alerts.ts:1034-1048`) maps only `AUTOMATION_EXECUTED`, `OVERDUE_ORDER`/`CROP_SETTLEMENT_FAILED`, `MACHINE_BREAKDOWN`, `ELEVATOR_REJECTED`; there is no `COVENANT_WAIVER`, `COVENANT_DEFAULT`, `OPERATING_LINE_FROZEN`, `OVERDRAFT_DISTRESS` or `LIEN_RELEASED` case. **Exact fix.** Add day-30/275/306 lender deadlines with `enablingTool: get_lender_status`/`file_lender_package`, a low-relevance finance opportunity, and notice→tool mappings. Source-verified, runtime not re-probed.

## LC-16 — Low — still-open — scoring ignores liens and collateral

**Current evidence.** `src/farmbench/engine/scoring.ts` contains no lien/pledge/covenant bucket (the only "collateral" mention is futures margin at `:55`); pledged assets are valued identically in the holding and forced bases and a clean covenant record earns no score advantage. **Exact fix.** Add an explicit lien/collateral treatment (pledged-proceeds liability or a bankability NAV adjustment) if scoring is intended to reward covenant discipline; otherwise document that scoring is intentionally lien-agnostic.

## v3 findings now closed by applied fixes

- **LC-1** — engine `LENDER_PACKAGE_DOCUMENTS` used as the tool's known set (`finance-credit.ts:353`; probe `filedCount:6`).
- **LC-2** — handler arg keys merged into every fallback schema (`input-schema-fallbacks.ts:164-260,268-269,393-399`).
- **LC-3** — state-derived `get_lender_status` with `whatIf` gating (`finance.ts:984-1093`; probe).
- **LC-4** — `eligibleCollateralFromState`/`borrowingBaseFromState` wired to tools, land equity added (`lender.ts:130-160`).
- **LC-5** — pledge headroom feeds `borrowOperatingLine`, single 60% advance rate, asset-derived values (`finance.ts:237-243`; `finance-credit.ts:481-492`; `lender.ts:27`).
- **LC-7** — state-derived government-direct prerequisites, caller flags ignored (`finance-credit.ts:134-158`).
- **LC-9** — state-derived rating/prime, `ignoredArgs` reported (`finance-credit.ts:135-145`; probe).
- **LC-11** — spread step-up read by Night interest (`lending-night.ts:61-69`).
- **LC-12** — per-product lags used in `creditDecision` (`credit.ts:128-141,219-269`).
- **LC-13** — supplier-hold prefix matching (`credit.ts:598-609`).
- **LC-14** — additive package re-filing (`finance-credit.ts:368-371`).

Not closed: LC-6, LC-15, LC-16; LC-10 partially (state-derived and reported, not gating); LC-8 PARTIAL — published flags now verified bidirectionally against recomputed profit, but seed 1 remains unprofitable and no persona-specific band exists.

## Follow-up re-scan against post-v4 landed changes

Re-scanned the still-open findings against the later landed change set (lien guards on sales, automation/power, labor, information, work orders, lots/storage observation, spatial, fuel/letters/scoring, core primitives) against current source. **No additional still-open finding was demonstrably closed:** LC-6 has no guarantee-mutation tool (`guaranteePricingCents` remains readout-only in `lender.ts`); LC-10 still reports `commercialDenialReason`/`fsaFallbackProduct` without gating approval (`finance-credit.ts:182-191,206-220`); LC-15 has no lender deadlines or enabling tools in `observe-alerts.ts`; LC-16 still has no lien/collateral bucket in `scoring.ts`. New caveat: LC-8 is now PARTIAL — published flags are verified bidirectionally against recomputed profit, but seed 1 remains unprofitable and no bankability-specific band exists.

## Recommended fix order

1. LC-6 (guarantee mutation + FSA terms) — the last headline lender lever still inert.
2. LC-15 (lender deadlines/observability) then LC-10 residual (gate the denial screen).
3. LC-16 (scoring lien treatment) — product decision; preserve all FIXED paths with regressions.
