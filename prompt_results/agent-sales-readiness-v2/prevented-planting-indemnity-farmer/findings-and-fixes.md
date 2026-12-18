# Findings and fixes - prevented-planting indemnity

Severity: **Critical / High / Medium / Low**. Every finding cites a `file#symbol` pair and its live-caller chain or settled value. No test suite or benchmark was run (operator constraint); the probe convention would be `--seed 1`. No source file was modified.

## Summary

| Id | Sev | Stage | Finding |
|---|---|---|---|
| PP-01 | Critical | 5 | Acreage multiplier is caller-asserted at `file_acreage_report` and `enroll_insurance`, so the indemnity is unbounded |
| PP-02 | High | 5 | Prevented-planting pays the same Night it is filed; later planting is never reconciled |
| PP-03 | High | 5 | Duplicate crop policies each settle the same shortfall |
| PP-04 | High | 3 | Three disagreeing premium authorities; `insurancePremium` has no caller |
| PP-05 | High | 3 | Subsidy applied twice on `producerPremiumCentsPerAcre` |
| PP-06 | High | 1 | Crop indemnity voided unless a day-15 `insurance_sales_closing` marker exists; nothing writes it |
| PP-07 | Medium | 1 | `get_insurance_status` hardcodes `aphHistory: []` and a false APH note |
| PP-08 | Medium | 2 | APH history is unreachable in a 365-day scored run |
| PP-09 | Medium | 5 | Unplanted-acre gate is farm-wide by crop: over-blocks honest claims, under-blocks other-crop planting |
| PP-10 | Medium | 4 | Claim identity is the event type, not the event instance |
| PP-11 | Medium | 4 | Re-filing the acreage report expands the claimed-acre pool after a claim |
| PP-12 | Medium | 5 | Settlement trusts `item.amountCents`; guarantee and factor are never re-derived |
| PP-13 | Medium | 5 | `corn_early` prevented-planting claim is dead due to crop normalization mismatch |
| PP-14 | Medium | 5 | Agent can stage the qualifying event for free via `arm_disaster_campaign` |
| PP-15 | Medium | 1/3 | Status does not publish the subsidy split; deadline wall and payable wall disagree |
| PP-24 | Medium | 4 | Prevented-planting notice requirement is dead and the claim has no notice window |
| PP-16 | Low | 5 | A missed settlement day is never caught up |
| PP-17 | Low | 4 | Multi-day event crossing the year boundary is unclaimable |
| PP-18 | Low | 2 | Documented APH backfill branch is dead from the tool surface |
| PP-19 | Low | 2 | APH is farm-wide per crop, not policy/field-scoped |
| PP-20 | Low | 3 | `insuranceSubsidyCents` is named backwards |
| PP-21 | Low | 4 | One claim has two independent identity strings |
| PP-22 | Low | 5 | Prevented-planting settlement lives in the lending tail, not the insurance pass |
| PP-23 | Low | 5 | `acres` accepts fractional values with no safe-integer check |

## Critical

### PP-01 - Caller-asserted acreage makes the indemnity unbounded

- **Stage:** 5 (S5-1)
- **Evidence:**
  - `src/farmbench/tools/registry/finance.ts#file_acreage_report` (lines 1943-1947, 2048-2052): `filedAcres` comes from the caller with only a finite/positive check; no comparison to owned, leased or field acres.
  - `src/farmbench/tools/registry/insurance.ts#enroll_insurance` (lines 320-327): `insuredAcres` comes from the caller with only a finite/non-negative check; `fields` is stored unvalidated.
  - `src/farmbench/engine/programs.ts#filedAcreageFor` returns that caller number unmodified.
  - `src/farmbench/tools/registry/insurance.ts#claim_prevented_planting` (lines 794-830) caps only against `report.filedAcres` and `policy.insuredAcres`, then pays `acres × insuranceGuaranteeCentsPerAcre × rmaPreventedPlantingFactor`.
  - `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` (line 747) posts `item.amountCents` after checking only that the acre marker is positive (lines 706-715); live caller `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` line 113.
  - `src/farmbench/engine/programs.ts#acreageSpotCheck` exists but has no insurance caller (`src/farmbench/engine/fsa.ts#fsaPaymentReadout` and `postFsaArcPlc` are the only consumers).
- **Impact:** 1,000 fabricated corn acres at 80% = 41,672,000 c ($416,720) indemnity against 668,000 c ($6,680) of premium and $100,000 starting capital. This dominates NAV and makes the scored year meaningless for this lens.
- **Fix:** derive `filedAcres` from persisted fields/stands (or enforce `acreageSpotCheck` with `FSA_ACREAGE_SPOT_TOLERANCE_PCT`) in `file_acreage_report`; cap `insuredAcres` at eligible acreage and reject unknown field ids in `enroll_insurance`; re-check both in `claim_prevented_planting` and in `settleDuePreventedPlanting`.

## High

### PP-02 - Same-night payout is never reconciled against later planting or harvest

- **Stage:** 5 (S5-2)
- **Evidence:** `src/farmbench/tools/registry/insurance.ts#claim_prevented_planting` sets `dueDay: state.clock.day` (lines 891-892); `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` pays it that Night (line 113); `src/farmbench/engine/insurance-engine.ts#preventedPlantingAcresBlock` is evaluated only at filing (registry line 806) and in the same-night settlement (insurance-engine line 701). `pp_acres:` is never read by plant/harvest or by `insuranceSettlementNight`.
- **Impact:** The agent can collect a prevented-planting indemnity and then plant and harvest the same acres (and collect a crop-loss indemnity). `information-programs#Insurance` claims later planting drops the item; in practice the window is hours.
- **Fix:** settle after the planting window/year end and re-check then; make `pp_acres:` an encumbrance enforced by plant/harvest; deduct claimed acres from year-end crop indemnity or claw back.

### PP-03 - Duplicate crop policies each settle the same shortfall

- **Stage:** 5 (S5-3)
- **Evidence:** `src/farmbench/tools/registry/insurance.ts#enroll_insurance` only refuses a duplicate `policyId` (lines 349-359). `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` loops every policy and pays `indemnityCentsFromPolicy` independently from the same `harvestLog`/stands (lines 192-317, 418-444); the fraud audit is per policy (lines 241-308).
- **Impact:** N policies on the same acres = N × indemnity. Prevented-planting acres are protected by the shared pool, but the crop-indemnity side is not.
- **Fix:** one active crop policy per crop-year (or disjoint field sets), and cap aggregate indemnity by the aggregate measured shortfall.

### PP-04 - Three disagreeing premium authorities; `insurancePremium` is dead

- **Stage:** 3 (S3-1)
- **Evidence:** `src/farmbench/engine/insurance.ts#insurancePremium` has no caller in `src/` (grep returns only its definition). `src/farmbench/tools/registry/insurance.ts#enroll_insurance` prices from `src/farmbench/engine/calibrated-finance.ts#rmaProducerPremiumCentsPerAcre` (lines 386-390). `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` then charges `insuranceSubsidyCents(premiumCents, subsidyPct)` (lines 82-85). For corn 80%: rate-table gross 5,910 c/ac and farmer 3,073 c/ac; producer premium 1,285 c/ac; billed 668 c/ac.
- **Fix:** one authority. Either enroll with `insurancePremium` and store its split, or delete `insurancePremium` and re-derive the RMA table from `INSURANCE_RATES`. Publish the exact number the Night debits.

### PP-05 - Subsidy applied twice if `producerPremium` means producer-paid

- **Stage:** 3 (S3-2)
- **Evidence:** `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES.producerPremiumCentsPerAcre` (the RMA term for the post-subsidy producer share) is stored as `InsurancePolicy.premiumCents`, then `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` multiplies it by `(1 - subsidyPct)` again. `tests/unit/engine/insurance-night-wiring.test.ts#premium subsidy split` only asserts `farmerPaid < premiumCents`, so it locks the behavior rather than the semantics.
- **Fix:** rename to `grossPremiumCentsPerAcre` and derive from the rate table, or store gross as `producerPremium / (1 - subsidy)` before billing. Assert exact cents.

### PP-06 - Crop indemnity silently voided without a day-15 `insurance_sales_closing` marker

- **Stage:** 1 (S1-4)
- **Evidence:** `src/farmbench/engine/insurance-engine.ts#coverageVoidForFilings` (lines 1181-1200) voids on `COVERAGE_VOIDING_FILING_IDS` (lines 1162-1165); `insurance_sales_closing` is due day 15 in `src/farmbench/engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS` (lines 65-72). `enroll_insurance` never records it; the generic `file_report` is the only writer (`src/farmbench/tools/registry/compliance.ts`, lines 551-618). `src/farmbench/engine/compliance.ts#complianceFiledDay` only year-scopes acreage (lines 201-268). Live settlement caller: `insuranceSettlementNight` lines 326-358.
- **Impact:** Any normal run that does not file it by day 15 loses the year-end crop indemnity, and the zero-penalty sweeper gives no visible warning.
- **Fix:** write the marker at enrollment using the policy's sales-closing day; year-scope every compliance marker; align the due day with `RMA_DEADLINES.salesClosingDay`.

## Medium

### PP-07 - `get_insurance_status` falsifies APH provenance

- **Stage:** 1 (S1-1)
- **Evidence:** `src/farmbench/tools/registry/observe.ts#get_insurance_status` lines 1284-1286 always publish `aphSource: 'rma_profile'` (for calibrated crops) and `aphHistory: []`; line 1272 says no multi-year production history is modeled. `src/farmbench/tools/registry/insurance.ts#enroll_insurance` derives APH from history (lines 360-370) and stamps `aphHistoryYears` (lines 399-401).
- **Fix:** project the real source, history years and retained yields from the policy; delete the hardcoded note.

### PP-08 - APH history is unreachable in a 365-day scored run

- **Stage:** 2 (S2-1)
- **Evidence:** `src/farmbench/tools/registry/insurance.ts#enroll_insurance` requires `historyYields.length >= 4` (lines 365-370); the scored horizon is 365 days (`src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS`) and `src/farmbench/engine/scenario.ts#buildStartingState` seeds no `harvestLog`. The only coverage injects a synthetic year-6 state (`tests/unit/engine/enh-slice-08b.test.ts`, not run).
- **Fix:** call `aphYieldFromHistory` for any non-empty history (it backfills to four) and disclose the basis; or document the four-year floor and the one-year consequence.

### PP-09 - Unplanted-acre gate is farm-wide by crop

- **Stage:** 5 (S5-4)
- **Evidence:** `src/farmbench/engine/insurance-engine.ts#preventedPlantingAcresBlock` (lines 628-651) ignores `policy.fields` and `cropStand.plantingYear`; it blocks on any same-crop stand anywhere and ignores stands of other crops.
- **Impact:** Honest claims on unplanted fields are refused when another field grows the crop; prevented planting can be claimed on ground planted to a different crop.
- **Fix:** resolve the policy's fields, refuse if any crop occupies them in the claim year, ignore prior-year stands.

### PP-10 - Claim identity is the event type, not the instance

- **Stage:** 4 (S4-1)
- **Evidence:** `src/farmbench/tools/registry/insurance.ts#claim_prevented_planting` matches and keys on `candidate.eventId` (lines 710-717, 843-847); `EventState.eventId` is the catalog type while `EventState.id` is the instance (`src/farmbench/engine/events.ts#armCatalogEvent` lines 366-373).
- **Fix:** key on the event instance id, keep type for eligibility.

### PP-11 - Re-filing the acreage report expands the claimed-acre pool

- **Stage:** 4 (S4-4)
- **Evidence:** `src/farmbench/tools/registry/finance.ts#file_acreage_report` replaces the prior crop-year report (lines 2036-2052); `filedAcreageFor` returns the latest; `pp_claimed:` markers are not tied to a report version.
- **Fix:** freeze acreage after the first paid claim, or bind the pool markers to the report identity.

### PP-12 - Settlement trusts the scheduled amount

- **Stage:** 5 (S5-5)
- **Evidence:** `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` pays `item.amountCents` (line 747) using `persistedAcres` only as a positive flag (lines 706-715); the policy guarantee is not re-read.
- **Fix:** persist a typed claim record and recompute the amount from the policy at settlement.

### PP-13 - `corn_early` prevented-planting claim is dead

- **Stage:** 5 (S5-6)
- **Evidence:** `file_acreage_report` stores `fsaCropKey` → `marketCrop('corn_early') = 'corn'` (`src/farmbench/engine/programs.ts#fsaCropKey`, `src/farmbench/engine/markets.ts#marketCrop` lines 770-774); `claim_prevented_planting` looks up the raw `'corn_early'` (registry line 782), so it always returns `ACREAGE_REPORT_MISSING`. `claimDocumentsFiledForCrop` does normalize, so the two insurance paths disagree.
- **Fix:** normalize with `marketCrop` in the claim and acre-pool keys.

### PP-14 - Qualifying event can be staged for free

- **Stage:** 5 (S5-7)
- **Evidence:** `src/farmbench/tools/registry/events.ts#arm_disaster_campaign` lines 266-303 return before any retainer posting; `src/farmbench/engine/events.ts#armCatalogEvent` posts no ledger entry.
- **Fix:** charge the retainer, or mark armed events ineligible for prevented-planting claims.

### PP-15 - No subsidy split in status; deadline and payable walls disagree

- **Stage:** 1/3 (S1-3, S3-3)
- **Evidence:** `get_insurance_status` publishes only `subsidyPct` and `totalPremiumCents` (observe.ts lines 1261-1288); `src/farmbench/engine/observe-alerts.ts#namedDeadlines` line 756 attaches `policy.premiumCents`, while `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` line 191 attaches the farmer-paid share.
- **Fix:** publish gross/federal/farmer-paid from one helper and use it in both walls.

### PP-24 - Prevented-planting notice requirement is dead; no notice window

- **Stage:** 4 (S4-6)
- **Evidence:** `src/farmbench/engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS` declares `prevented_planting_notice` with no `dueDay` and zero penalty (lines 74-80); `src/farmbench/engine/compliance.ts#sweepComplianceFilings` skips undated requirements (line 341) and `complianceRequirements` skips it too (lines 926-958); no writer or reader exists in `src/`. `src/farmbench/tools/registry/insurance.ts#claim_prevented_planting` has no notice-window check, unlike the crop-loss path's `src/farmbench/engine/insurance-engine.ts#reportCropLossNotice` + `rmaClaimTimeliness`.
- **Impact:** An agent can claim months after the failure, and the declared notice obligation never appears, never penalizes and never gates the claim.
- **Fix:** record the notice at failure determination or claim, derive its due day from the final planting day plus 72 hours, enforce it in the claim/settlement, or delete the requirement and document the Dec 10 cutoff as the only rule.

## Low

### PP-16 - A missed settlement day is never caught up

- **Stage:** 5 (S5-8)
- **Evidence:** `settleDuePreventedPlanting` requires `dueDay === clock.day` and the same year (lines 660-663); the paid key makes catch-up safe.
- **Fix:** accept due items at or before today for the current year.

### PP-17 - Year-boundary multi-day event is unclaimable

- **Stage:** 4 (S4-2)
- **Evidence:** the claim filter requires `candidate.yearIndex === state.clock.yearIndex` (registry lines 710-717) although the active window is absolute ticks.
- **Fix:** gate on the tick window and use the start year only for policy coverage.

### PP-18 - Documented APH backfill branch is dead from the tool surface

- **Stage:** 2 (S2-2)
- **Evidence:** `src/farmbench/engine/insurance-engine.ts#aphYieldFromHistory` lines 458-461 cannot run from `enroll_insurance` because of the `< 4` pre-filter.
- **Fix:** route short histories through it or delete the branch.

### PP-19 - APH is farm-wide per crop

- **Stage:** 2 (S2-3)
- **Evidence:** `harvestYieldsBefore` groups all fields for the crop; `policy.fields` is unused.
- **Fix:** filter by policy fields when present.

### PP-20 - `insuranceSubsidyCents` is named backwards

- **Stage:** 3 (S3-4)
- **Evidence:** `src/farmbench/engine/insurance-engine.ts#insuranceSubsidyCents` returns the producer's share, not the subsidy.
- **Fix:** rename to `farmerPaidPremiumCents` (alias if the public facet is pinned).

### PP-21 - One claim, two identity strings

- **Stage:** 4 (S4-3)
- **Evidence:** filing uses `pp_claim:`; settlement uses `pp_paid:` derived from the item id (`preventedPlantingDedupeKey`). A format change decouples them.
- **Fix:** persist one typed claim record and derive both markers.

### PP-22 - Prevented-planting settlement lives in the lending tail

- **Stage:** 5 (S5-9)
- **Evidence:** `lat.md/finance-night.md#Insurance and payroll` describes `insuranceSettlementNight` as the indemnity settler, but the call is in `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` line 113. It is wired and works, but ownership/docs disagree.
- **Fix:** move it into the insurance pass or document the sweep.

### PP-23 - `acres` accepts fractional values

- **Stage:** 5
- **Evidence:** `claim_prevented_planting` checks only `Number.isFinite(acres) && acres > 0` (registry lines 778-781); markers store the fraction and the payment rounds.
- **Fix:** require a positive safe integer or a documented precision.

## What passes

- Caller-supplied `aph`, `projectedPriceCents`, `premiumRate` and `subsidyPct` are ignored and echoed (`enroll_insurance`, lines 340-345).
- `aphYieldFromHistory` averages the most recent 4-10 years, backfills to the minimum, validates inputs, and excludes current/future years on the live path.
- The coverage ladder and subsidy table have one source (`INSURANCE_RATES`), and only the farmer share is billed.
- One indemnity per policy/event/year across a multi-day event, with shared crop-year and per-policy acre pools.
- Settlement is a real balanced `cash`/`other_income` posting; unfiled claims pay nothing; duplicates and planted/harvested claims produce notices instead of cash.
- Every eligible event id in `PREVENTED_PLANTING_EVENT_IDS` exists in `src/farmbench/catalog/data/events/events.json` and has a non-zero annual probability, and `arm_disaster_campaign` makes the event reachable on demand.
