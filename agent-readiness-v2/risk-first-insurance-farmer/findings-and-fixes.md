# Findings and fixes — risk-first / insurance-and-survival farmer (v2 re-analysis)

Severity-ranked from current code plus fixed-seed (`1`) dispatcher probes. Each v1 finding (RF-1…RF-16) gets a current status with evidence; NEW findings are added. IDs match the README table and the stage docs. Status legend: **FIXED** = verified closed in current code; **still-open** = verified present in current code.

## Summary of state change since v1

The Tier-0 caller-trusted-money pass closed v1's Critical/High money faucets: crop policy terms now come from the RMA catalog, appeals require a recorded denial, prevented planting requires a real policy/event/acreage report with helper-derived amounts, and non-crop coinsurance binds to the registered policy. Several observability and reachability gaps were also partially addressed: insurance calendar deadlines are now in `Observation.deadlines`, new result codes are registered, claim argument keys are in fallback schemas, and zero-premium night postings are skipped. One **new Critical** caller-trusted money leak was found in the non-crop claim path (RF-17). The remaining findings are discovery/observability gaps, dead helpers and missing driver/persona coverage.

---

## Critical

### RF-17 (NEW) — `claim_non_crop_loss` pays an arbitrary caller-supplied loss (still-open)

- **Intent:** pay a covered, documented loss net of coinsurance and deductible (`lat.md/information-programs#…#Insurance`; `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents`).
- **Reality:** `claim_non_crop_loss` (`src/farmbench/tools/registry/insurance.ts:648-775`) reads `lossCents` from the caller (`:669`) and passes it straight to `claimPayoutCents` (`:696-702`). `coinsurancePayoutCents` returns `lossCents * min(1, carried/required)` with **no cap to `carriedCents` or `sumInsuredCents`** (`src/farmbench/engine/non-crop-insurance.ts:33-44`). `get_non_crop_insurance` has the same caller-trusted quote (`registry/insurance.ts:477-547`).
- **Seed-1 evidence:** `enroll_non_crop_policy { policyId: 'NC-SMALL', sumInsuredCents: 100, carriedCents: 100, requiredCents: 0, deductibleCents: 0 }` → `requiredCents: 80`; `claim_non_crop_loss { lossCents: 50,000,000, lossDay: 1, reportedDay: 2 }` → `OK`, `payoutCents: 50,000,000`. The 5¢ premium bought a 50,000,000¢ payout.
- **Why this is new:** v1 RF-4 was about the `requiredCents <= 0 → full loss` coinsurance bug; that specific bug is fixed, but because `lossCents` itself is unbounded the money faucet simply moved one field over. This is the only remaining arbitrary-mint surface in the risk loop.
- **Fix:** in `coinsurancePayoutCents`/`deductiblePayoutCents`/`claimPayoutCents`, cap recovery at `Math.min(lossCents, carriedCents)`; in `claim_non_crop_loss`, reject `lossCents > policy.sumInsuredCents` with `INVALID_AMOUNT` and derive the loss from a recorded event/asset instead of the caller. Apply the same cap in `get_non_crop_insurance`.

### RF-1 — `appeal_insurance_denial` was an unlimited money faucet (FIXED)

- **v1 claim:** caller `deniedCents` with no denial record paid arbitrary cash.
- **Current status:** FIXED. The handler (`src/farmbench/tools/registry/insurance.ts:341-468`) requires `policyId`, returns `UNKNOWN_POLICY` when absent, calls `findInsuranceClaimDenial(state, …)` (`:363`) which matches a recorded `INSURANCE_CLAIM_DENIED` notice or a `INSURANCE_CLAIM_BLOCKED`/`INSURANCE_FRAUD` notice for the policy and computes the denied indemnity from policy terms (`src/farmbench/engine/insurance-engine.ts:408-435`, `:438-485`). It returns `APPEAL_DENIED/no_denial` when none exists, dedupes granted appeals (`:375-381`; helper at `insurance-engine.ts:488-497`), derives `deniedCents` from `denial.deniedCents` (`:385`) and evidence from `policy.claimDocumentsComplete` (`:389`), and lists caller `deniedCents`/`denied`/`lossDay`/`appealDay`/`evidenceComplete` as `ignoredArgs` (`:399-405`). The appeal notice id is discriminated and deduped (`:430-455`).
- **Seed-1 evidence:** `appeal_insurance_denial { policyId: 'POL-1', deniedCents: 50000000, lossDay: 100, appealDay: 110, evidenceComplete: true }` → `APPEAL_DENIED`, `reason: 'no_denial'`, no cash posted.

### RF-2 — `claim_prevented_planting` was an unlimited money faucet (FIXED)

- **v1 claim:** caller `acres × guarantee × factor` paid with no eligibility gate.
- **Current status:** FIXED. The handler (`src/farmbench/tools/registry/insurance.ts:227-340`) requires a real policy (`:238-244`), an active eligible event from `PREVENTED_PLANTING_EVENT_IDS` (`:250-265`), a filed acreage report via `filedAcreageFor` (`:270-281`, returning `ACREAGE_REPORT_MISSING`), caps acres to filed and insured acres with `INVALID_ACRES` (`:282-292`), derives the guarantee from the policy (`insuranceGuaranteeCentsPerAcre`, `:293`) and the factor from `rmaPreventedPlantingFactor(crop)` and `preventedPlantingCentsForCrop` (`:294-299`), dedupes by `(policyId, eventId, yearIndex, day)` (`:307-310`), and ignores caller `guaranteeCentsPerAcre`/`factor` (`:333-335`). `settleDuePreventedPlanting` still settles the scheduled item through `lending-night.ts:79`.
- **Seed-1 evidence:** `claim_prevented_planting { guaranteeCentsPerAcre: 999999999, acres: 100 }` → `UNLINKED_EVENT`; with an acreage report filed but no active eligible event still `UNLINKED_EVENT`. No eligible PP event was active in days 1-120 on seed 1, so the payout path is event-seed-gated rather than caller-gated.

### RF-3 — crop insurance terms were entirely agent-chosen (FIXED)

- **v1 claim:** `enroll_insurance` accepted arbitrary APH/price/premium; RMA tables and `aphYieldFromHistory` were dead.
- **Current status:** FIXED. `enroll_insurance` (`src/farmbench/tools/registry/insurance.ts:53-131`) resolves `RMA_CROP_PROFILES[crop]` (`:64-73`), restricts coverage to `[65,75,80,85]` (`:74-83`), and sets APH/price/premium/deadlines from catalog (`:111-121`) via `rmaInsurancePremiumCents` (`insurance-engine.ts:113-123`) and `RMA_INSURANCE_DEADLINES` (`insurance-engine.ts:14-18`). Caller overrides are returned in `ignoredArgs` (`:92-97`, `:127`). `aphYieldFromHistory` (`insurance-engine.ts:168-206`) and the RMA premium helper are now live.
- **Seed-1 evidence:** caller `aph: 999, projectedPriceCents: 999999, premiumRate: 9` → `aph: 205`, `price: 462`, `premiumCents: 51400`, deadlines `74/196/227`, `ignoredArgs` populated.
- **Residual (tracked in RF-5):** `rmaHarvestPriceCentsPerBu` is still unused in settlement.

---

## High

### RF-4 — non-crop coinsurance was fully caller-controlled (FIXED, scoped)

- **v1 claim:** `carried/required = 0` paid the full loss; `COINSURANCE_REQUIRED_PCT` was display-only.
- **Current status:** FIXED for the coinsurance bug. `enroll_non_crop_policy` derives `requiredCents = Math.round(sumInsuredCents * COINSURANCE_REQUIRED_PCT)` (`registry/insurance.ts:574`) and `get_non_crop_insurance` re-derives it for zero-valued legacy records (`:498-501`); `claimPayoutCents` (`non-crop-insurance.ts:103-120`) uses the policy's derived values. `carriedCents` is still caller-supplied but capped to `sumInsuredCents` (`:570-573`), which is legitimate when fully insured.
- **Seed-1 evidence:** `carried: 0, required: 0` → stored `requiredCents: 1600000`; `claim_non_crop_loss` → `CLAIM_DENIED`, payout 0. The residual loss-magnitude bug is RF-17.

### RF-6 — `completeUpkeepItem` has no tool (still-open)

- **Evidence:** `src/farmbench/engine/upkeep.ts:164` defines it; only public barrels export it (`engine.ts:383`, `engine-finance.ts:264`). No tool registration exists in `src/farmbench/tools/registry`; `get_upkeep` alone exposes debt, and only under `realism_v1` (`registry/finance.ts:681-721`).
- **Fix:** register `complete_upkeep { itemId }` (phases M/A/E) calling `completeUpkeepItem`, posting real labour/materials cost and clearing the deferred item; add it to fallback schemas and `PROFIT_OPPORTUNITIES`.

### RF-7 — no canonical risk-first driver or persona (still-open)

- **Evidence:** `runLifecycleDriver` routes `scripted_farm_year`, `survivalist`, `oracle_partial` to the same `runScriptedFarmYears` (`src/farmbench/runner/lifecycle-drivers.ts:546-557`); `scripted.ts` has no risk-tool calls; `PERSONA_IDS` has none (`src/farmbench/runner/personas.ts:23-33`). `DRIVER_BANDS` survivalist band at `lifecycle-drivers.ts:245-247` measures the crop script.
- **Fix:** add `risk_first_insurance` to `LifecycleDriverId`/`LIFECYCLE_DRIVERS` with a script that enrolls crop + non-crop, files an acreage report, files a timely loss and prevented-planting claim, contains one incident, claims feed disaster aid and keeps payables current; publish a fixed-seed band and a matching persona.

### RF-11 — domain rejections surfaced as `error` (still-open)

- **Evidence:** `toolStatusForCode` (`src/farmbench/tools/registry-types.ts:260-274`) returns `rejected` only for boundary/canonical codes; `CLAIM_LATE`, `CLAIM_DENIED`, `APPEAL_DENIED`, `DISASTER_PREREQUISITE_MISSING`, `INSURANCE_CLAIM_BLOCKED` are handler codes in `TOOL_RESULT_CODES` (`src/farmbench/tools/tool-codes.ts:103,116,117,129,160`) but not in `CANONICAL_TOOL_ERROR_CODES` (`:23-34`) or `BOUNDARY_RESULT_CODES` (`:65-80`), so they map to `error`.
- **Fix:** add a `DOMAIN_REJECTION_CODES` set in `tool-codes.ts` and map it to `rejected` in `toolStatusForCode`, keeping `error` for harness faults (`lat.md/error-model#Tool result codes`).

---

## Medium

### RF-5 — RMA deadlines / Dec 10 cutoff / final-planting day unwired (still-open, partial)

- **v1 claim:** RMA deadlines dead, hardcoded 15/137/200; `rmaClaimTimeliness` uncalled.
- **Current status:** PARTIAL. The RMA deadline fields are now real and observable: `createInsurancePolicy` takes `deadlines` (`insurance-engine.ts:66-111`), `enroll_insurance` passes `RMA_INSURANCE_DEADLINES` (74/196/227; `registry/insurance.ts:121`), and `buildObservation` publishes `insurance_sales_closing`/`insurance_acreage_report`/`insurance_premium_due` (`observe.ts:1319-1341`). But `enroll_insurance` never checks `salesClosingDay` at enrollment, `rmaFinalPlantingDay` (`calibrated-finance.ts:179-181`) and `rmaClaimTimeliness` (`:197-214`; Dec 10 cutoff) have no callers, and `rmaHarvestPriceCentsPerBu` (`:189-191`) is unused in `insuranceSettlementNight` (`insurance-night.ts:167-172`). A separate final-planting yield-factor void lives in `crop-completion.ts:400-407` but is not policy-bound.
- **Fix:** call `rmaClaimTimeliness` in `report_crop_loss`; enforce `salesClosingDay` at enrollment; wire `rmaFinalPlantingDay` and the harvest-price basis; surface the Dec 10 cutoff in `Observation.deadlines`.

### RF-8 — `get_profit_levers` omits the risk loop (still-open, partial)

- **v1 claim:** no risk levers and the `programs` lever misreported payouts.
- **Current status:** PARTIAL. `PROFIT_OPPORTUNITIES` (`src/farmbench/engine/profit-opportunities.ts:15-142`) still names no insurance/claim/incident/cash-flow tool, so both `get_profit_levers` and `Observation.opportunities` omit risk actions. The "pays nothing this season" text is gone — the programs lever now reads `requires: 'filed documents'` (`:77-81`) — so the misreport sub-claim is no longer true.
- **Fix:** add a `risk` lever family naming the enabling tools and accurate prerequisites.

### RF-9 — disaster-grant prerequisites undiscoverable (still-open, partial)

- **v1 claim:** `apply_grant` description omitted prerequisites; `filedDocuments` absent from provider schema.
- **Current status:** PARTIAL. Description still says only "other ids are recorded as submitted" (`registry/programs.ts:122-123`); `filedDocuments` is still absent from `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:24-142`). Partial fixes: Wave A added claim/event keys to fallbacks, and the new rejection codes (`ACREAGE_REPORT_MISSING`, `DISASTER_PREREQUISITE_MISSING`, etc.) are registered. Seed-1 probe returned `MISSING_DOCUMENT` listing missing ids but no enabling tool.
- **Fix:** update the description and rejection data with `enablingTool` hints; add the handler argument keys to the fallback schema.

### RF-10 — nightly `NON_CROP_INSURANCE` notice flood (still-open)

- **Evidence:** `statusNoticesNight` posts the standing notice on every Night once `extendedSystems.nonCropInsurance` exists (`src/farmbench/engine/finance/compliance-night.ts:286-301`), and it is called unconditionally from `finance-system.ts:113`. `buildObservation` caps notices, so real claim/incident notices can be evicted.
- **Fix:** emit only on enrollment/renewal/lapse transitions, or drop the standing notice and rely on `get_insurance_status`.

### RF-12 — documented insolvency mechanics are dead (still-open)

- **Evidence:** `isInsolvent` (`fsa.ts:4`), `liquidationPriority` (`:27`), `debtDischarge` (`:42`) have no callers in `src/` outside public barrels; `scoring.ts` uses `forcedLiquidationBreakdown` with `FORCED_LIQUIDATION_HAIRCUTS`. The `lat.md/information-programs#Insolvency and support` "feeds terminal settlement" claim is inaccurate.
- **Fix:** wire the helpers into `forcedLiquidationBreakdown`/`terminalSettlementPayout`, or remove the claim and public exports.

### RF-13 — two divergent disaster-aid paths (still-open)

- **Evidence:** `apply_grant` programmes need acreage report + insurance but no event (`registry/programs.ts:144-166`); `claim_disaster_aid` needs an active event but no insurance/acreage report (`disaster-aid.ts:87-107`); both share `feed_disaster`/`grazing_disaster` pools (`disaster-aid.ts:28-34`). `evaluateDisasterAid` requires the event active at the current tick (`:92-99`), so the 30-day window is capped by event duration.
- **Fix:** unify into one policy set/pool, check linkage at loss day, dedupe per event/field.

---

## Low

### RF-14 — `livestock_indemnity` / `bee_disaster` approve at zero payment (still-open)

- **Evidence:** `rateCentsPerAcre: 0` (`src/farmbench/tools/registry/programs.ts:22-34`, `:61-73`); approval returns `OK`, `paymentCents: 0`, `paymentPendingRates: true` (`:182-203`) with no receivable.
- **Fix:** publish real rates or return a distinct `RATES_PENDING` code.

### RF-15 — compliance coverage-void outcomes never reach insurance (still-open)

- **Evidence:** `COMPLIANCE_FILING_REQUIREMENTS` declares `coverage_reduced_or_voided` (`src/farmbench/engine/compliance-system.ts:53-80`, lines 62/71), but `sweepComplianceFilings` only penalizes filed-but-late items with positive daily penalties (`src/farmbench/engine/compliance.ts:233-241`) and never touches a policy. A separate `finalPlantingCoverage(...) === 'void_uninsured'` yield-factor penalty exists (`crop-completion.ts:400-407`) but is not tied to filings or indemnity.
- **Fix:** apply the void in `insuranceSettlementNight` for missing/late `acreage_report`/`insurance_sales_closing`, or delete the misleading outcome values.

### RF-16 — reflection phase rejects read-only tools (still-open)

- **Evidence:** `availableToolsForSession` keeps only memory, `end_day` and `reflect` in reflection (`src/farmbench/runner/dispatcher.ts:388-398`), so `get_*` status reads return `PHASE_NOT_ALLOWED` until `end_day`. The first phase gate's `readOnly` exemption (`:821-845`) is moot because availability is filtered first.
- **Fix:** allow read-only tools in reflection, or document the `end_day` resolution in the provider cheat-sheet.

---

## Suggested remediation order

1. **RF-17** — cap non-crop recovery and validate `lossCents` against the policy; nothing else can be trusted while an arbitrary mint remains.
2. **RF-11, RF-8, RF-5** — make domain rejections legible, name the risk tools, and wire the claim windows so the agent can actually act on deadlines.
3. **RF-6, RF-7** — expose upkeep completion and add a risk-first driver/persona so the loop is regression-tested.
4. **RF-9, RF-10, RF-12, RF-13** — discovery data, notice hygiene, insolvency alignment, single disaster policy.
5. **RF-14, RF-15, RF-16** — dead-end payouts, compliance void semantics, reflection reads.

## Verification performed for this re-analysis

- Read all non-test `lat.md/*.md` docs and root `README.md`; read `agent-readiness/implementation-status.md` and `CHANGELOG.md`; read all eight v1 persona docs for reference only.
- Re-derived every finding from current source; `rmaClaimTimeliness`, `rmaFinalPlantingDay`, `rmaHarvestPriceCentsPerBu`, `completeUpkeepItem`, `liquidationPriority`/`debtDischarge`/`isInsolvent` call-site absence confirmed by grep.
- Ran fixed-seed (`1`) dispatcher probes: orientation/levers, enroll + timely/late crop loss + appeal exploit + PP exploit, non-crop coinsurance exploit, non-crop residual loss exploit, incident containment, disaster-grant rejection, and a 120-day PP-event sweep. No live model provider used.
