# Findings and fixes — crop insurance policy

Re-derived on 2026-12-29 from current source for `prompts/plan-prompt/finance-03-crop-insurance-policy.md`. Every finding below is **source-verified**; none is runtime-probed. `CI-01` and `CI-02` from the prompt note are present in current source (resolved) and are not re-reported as open. `CI-03` (economics not evidenced) and `CI-04` (adjuster standing-neutral) remain open and are re-expressed as stage evidence and CI-08.

---

<a id="ci-05"></a>
## CI-05 — High — Denial appeal is unreachable after the year-end settlement

- **Evidence class:** `source-verified`.
- **Claim:** The only writer that records a crop-claim denial is `insuranceSettlementNight`, which runs on day 365 and stamps the denial notice with the current `yearIndex`. The next agent turn is year `Y+1` day 1. `findInsuranceClaimDenial` (called by `appeal_insurance_denial` with `yearIndex: state.clock.yearIndex`) requires `denial.yearIndex === yearIndex`, so it returns `null`; `appeal_insurance_denial` consequently returns `APPEAL_DENIED` / `reason: 'no_denial'`. The 60-day appeal window advertised by `INSURANCE_APPEAL_POLICY` cannot be exercised for the day-365 denial.
- **Source:** `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` and `#claimDenialNotice`; `src/farmbench/engine/insurance-engine.ts#findInsuranceClaimDenial`, `#insuranceAppealDecision`, `#INSURANCE_APPEAL_POLICY`; `src/farmbench/tools/registry/insurance.ts` (`appeal_insurance_denial`).
- **Fix:** Make the denial lookup search the current and immediately prior crop year (or search for the most recent un-appealed denial for the policy and anchor the 60-day window to `denial.yearIndex * 365 + denial.day`). Preserve the current-year path and the authoritative denial amount stored in the notice; do not mint a new claim if no recorded denial exists.
- **Regression (positive):** Create a day-365 `INSURANCE_CLAIM_DENIED` notice with a recorded denied indemnity and complete documents; on year `Y+1` day 1, `appeal_insurance_denial` returns `OK`, pays the recorded denied cents once and emits `INSURANCE_APPEAL_GRANTED`.
- **Regression (negative):** With no recorded denial, appeal still returns `APPEAL_DENIED` (`no_denial`); with a denial on year `Y` day 50, an appeal on year `Y+1` day 1 with `appealDay` beyond 60 days is refused as `late` and posts no cash.

<a id="ci-06"></a>
## CI-06 — High — Payable wall double-applies the crop-premium subsidy

- **Evidence class:** `source-verified` (arithmetic source-derived).
- **Claim:** `policy.premiumCents` is already the producer-paid premium (`rmaInsurancePremiumCents` = producer premium per acre × acres; `insuranceBillingNight` deliberately charges `policy.premiumCents` directly). `upcomingObligationItems` nevertheless calls `insuranceSubsidyCents(policy.premiumCents, policy.subsidyPct)`, applying the federal share a second time. Example (corn, 80%, 100 ac): stored `premiumCents = 128,500`; `insuranceSubsidyCents(128,500, 0.48) = 66,820`. The wall, `Observation.cashFlow` and `project_cash_flow` understate the upcoming premium by 48%.
- **Source:** `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`; `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight`; `src/farmbench/tools/registry/insurance.ts` (`enroll_insurance`).
- **Fix:** Pass `policy.premiumCents` directly into `push(...)` and remove the `insuranceSubsidyCents` import from `obligations-night.ts` (or, if the policy is ever changed to store gross premium, make billing and the wall use the same single conversion).
- **Regression (positive):** Enroll corn at 80% for 100 acres; `get_upcoming_obligations` reports `insurance_premium` = `policy.premiumCents` (128,500), and the day-168 Night posting debits the same amount.
- **Regression (negative):** A policy with `premiumCents` already producer-paid must never be reduced again by `subsidyPct`; a wall amount different from the future ledger debit fails the test.

<a id="ci-07"></a>
## CI-07 — Medium — `enroll_insurance` requires `crop` on cancel/renew and contradicts the default

- **Evidence class:** `source-verified` (static registry schema inspection).
- **Claim:** `REQUIRED_TOOL_ARGS.enroll_insurance = [['crop']]` creates an unconditional `allOf` requirement for `crop`. The handler defaults `crop` to `corn` for enrollment and ignores the field for `action: 'cancel'` / `'renew'`; the description also calls crop "optional (default corn)". A schema-valid cancel/renew call that supplies only `action` + `policyId` is rejected at the boundary as `VALIDATION_ERROR`.
- **Source:** `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`; `src/farmbench/tools/registry.ts#withRequiredArgs`; `src/farmbench/tools/registry/insurance.ts` (`enroll_insurance`).
- **Fix:** Replace the unconditional required group with conditional clauses (only `action: 'enroll'` requires `crop`, row `[['crop']]`) or remove `crop` from required because the handler has a default; keep `policyId` required for cancel/renew through `CONDITIONAL_REQUIRED_TOOL_ARGS`.
- **Regression (positive):** `{ action: 'cancel', policyId }` and `{ action: 'renew', policyId }` pass validation and reach the handler; `{}` (implicit enrollment) reaches the default-corn handler.
- **Regression (negative):** `{ action: 'enroll', crop: 'not_a_crop' }` still fails schema/domain validation without changing state.

<a id="ci-08"></a>
## CI-08 — Medium — No insurance counterparty standing, fraud record or default consequence

- **Evidence class:** `source-verified`.
- **Claim:** `COUNTERPARTY` contains no insurance adjuster key; `INSURANCE_ADJUSTER_SERVICE.standingNeutral` is `true`; no insurance path calls `reputationPriceMultiplier`, `reputationTermsMultiplier`, `reputationServiceFeeMultiplier` or `recordDefaultReputation`. A fraud finding (`INSURANCE_FRAUD`) only posts a fine; it leaves no remembered standing/default consequence. This is the remaining CI-04 caveat.
- **Source:** `src/farmbench/engine/reputation.ts#COUNTERPARTY`, `#reputationPriceMultiplier`, `#recordDefaultReputation`; `src/farmbench/engine/insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE`; `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight`.
- **Fix:** Add a stable insurance adjuster counterparty key (or use a documented insurer key), record a reputation/default hit on `INSURANCE_FRAUD` and a clean claim/standing change where intended, and derive any future premium treatment from that persisted score rather than a caller label. Preserve `standingNeutral` only if the product decision is explicitly to keep the adjuster neutral.
- **Regression (positive):** A fraud settlement lowers the insurer standing and increments the remembered default count; a subsequent `get_insurance_status`/reputation read shows the persisted change.
- **Regression (negative):** A clean claim leaves insurer standing unchanged and cannot be influenced by a caller-supplied score.

<a id="ci-09"></a>
## CI-09 — Medium — Caller premium and deadline keys are advertised but silently ignored

- **Evidence class:** `source-verified` (static schema inspection + handler read).
- **Claim:** The exported `enroll_insurance` schema includes `premiumCents`, `salesClosingDay`, `acreageReportDay` and `premiumDueDay` (via `PRICE_ARGS_USED_BY_TOOL` and the generated/fallback arg union). The handler computes all of these from the RMA catalog and `RMA_INSURANCE_DEADLINES`, and its `ignoredArgs` list only echoes `aph`, `projectedPriceCents`, `premiumRate`, `subsidyPct`. A caller that sets a premium or deadline receives no signal that the value was discarded.
- **Source:** `src/farmbench/tools/input-schema-fallbacks.ts#PRICE_ARGS_USED_BY_TOOL`; `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`, `#fallbackInputSchema`; `src/farmbench/tools/registry/insurance.ts` (`enroll_insurance`).
- **Fix:** Add `premiumCents`, `salesClosingDay`, `acreageReportDay` and `premiumDueDay` to the handler's `ignoredArgs` filter (and remove `premiumCents` from `PRICE_ARGS_USED_BY_TOOL` if it should not be advertised at all). Do not let any of them affect the policy.
- **Regression (positive):** A call supplying all four keys returns them in `ignoredArgs`; the persisted policy still uses the catalog premium and RMA deadlines.
- **Regression (negative):** Changing the supplied `premiumCents` or deadline never changes `policy.premiumCents` or any stored deadline.

<a id="ci-10"></a>
## CI-10 — Medium — Payable wall reports a lapsed prior-year policy premium

- **Evidence class:** `source-verified`.
- **Claim:** `upcomingObligationItems` iterates every `state.insurance.policies` entry and only checks `state.clock.day > policy.premiumDueDay`. It does not check that the policy's `coverageYearIndex` equals the current year, that `status` is active, or that `premiumBilledYearIndex` is not current. A year-0 policy that was not renewed is still reported as a crop premium due in year 1 (until run day 168), even though `insuranceBillingNight` skips it because its coverage year is stale.
- **Source:** `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`; `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight`.
- **Fix:** Filter the crop-premium loop to policies where `(coverageYearIndex ?? currentYear) === currentYear`, `status !== 'cancelled'` (or treat cancelled-year premiums consistently with billing), and `premiumBilledYearIndex !== currentYear`; keep the enrollment-year non-refundable rule explicit rather than implicit.
- **Regression (positive):** At year 1 day 1, a lapsed year-0 policy adds no `insurance_premium` item; renewing it adds the row, and the day-168 bill matches the row.
- **Regression (negative):** A policy active for the current year and not yet billed still appears exactly once.

<a id="ci-11"></a>
## CI-11 — Medium — `report_crop_loss` accepts an unsupported caller loss day

- **Evidence class:** `source-verified`.
- **Claim:** When no harvest record exists, `report_crop_loss` uses the caller's `lossDay` (bounded only by `1 <= lossDay <= currentDay`) to compute the 72-hour notice window. It does not require an event, incident, scouting record or field-loss evidence. An agent can file a "loss" at the start of the season, pass `claimNoticeMet`, then collect the year-end shortfall indemnity without ever meeting a real notice deadline.
- **Source:** `src/farmbench/tools/registry/insurance.ts` (`report_crop_loss`); `src/farmbench/engine/insurance-engine.ts#reportCropLossNotice`, `#recordedCropLossDay`, `#cropClaimReadiness`.
- **Fix:** Derive the loss day from persisted loss evidence (harvest log, a recorded field event/incident, or a scouting/stand-failure observation); when no evidence exists, reject with a specific code such as `NO_LOSS_RECORD` and an enabling tool rather than accepting a caller-provided date. If a caller hint remains, echo it in `ignoredArgs` when overridden.
- **Regression (positive):** With a recorded harvest/event loss day, a report within three days is `OK` and `claimLossDay` equals the persisted evidence day; a report later than three days returns `INSURANCE_CLAIM_LATE`.
- **Regression (negative):** A report with no persisted evidence and no harvest returns a specific refusal and posts no claim fields.

<a id="ci-12"></a>
## CI-12 — Medium — Policy `fields` are ignored at year-end settlement

- **Evidence class:** `source-verified`.
- **Claim:** `enroll_insurance` persists the chosen field list, but `insuranceSettlementNight` and `indemnityCentsFromPolicy` sum `harvestLog` acres/bushels and `cropStand` acres for the crop across the whole farm, ignoring `policy.fields`. A policy on a subset of acres has its yield blended with uninsured fields; an uninsured field can dilute the indemnity, and the persisted `fields` term is not effective.
- **Source:** `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`; `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight`; `src/farmbench/tools/registry/insurance.ts` (`enroll_insurance`).
- **Fix:** Either allocate harvested acres/bushels to the policy's fields (requires a field id on harvest records or a field-scoped aggregation helper) or explicitly restrict enrollment to the whole farm/enterprise unit and remove the field subset from the stored terms. Keep `plantedAcres` and `harvestedBu` in one consistent insured-acre basis.
- **Regression (positive):** A policy insuring field A only measures yield on field A's acres; a high-yield field B cannot dilute an otherwise covered loss.
- **Regression (negative):** Uninsured acres never receive indemnity and never change the measured yield of the insured unit.

<a id="ci-13"></a>
## CI-13 — Low — Prevented-planting recompute parser fails on hyphenated policy ids

- **Evidence class:** `source-verified`.
- **Claim:** `itemId` is `PP-${encodeURIComponent(policyId)}-${encodeURIComponent(eventId)}-${yearIndex}-${day}`; `encodeURIComponent` leaves `-` unescaped. At settlement, `preventedPlantingDedupeKey` joins middle tokens with `-`, and `settleDuePreventedPlanting` recovers the policy with `dedupeKey.split('-')[0]`. A policy id like `POL-1` becomes `POL`, so the policy lookup fails and the code falls back to the originally scheduled amount instead of recomputing from the persisted policy guarantee and calibrated factor.
- **Source:** `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting`, `#preventedPlantingDedupeKey`, `#preventedPlantingClaimKey`.
- **Fix:** Store the policy id and event id as separate fields on the scheduled item (or use a separator that cannot occur in the encoded policy id), and resolve the policy by `policyId` rather than splitting the item id.
- **Regression (positive):** A prevented-planting claim with policy id `POL-1` recomputes its settlement from `insuranceGuaranteeCentsPerAcre(policy)` and `preventedPlantingCentsForCrop`; changing the persisted policy guarantee changes the payout accordingly.
- **Regression (negative):** A scheduled item with no matching policy cannot mint an amount above the persisted/filed claim and is refused or consumed with a notice.

<a id="ci-14"></a>
## CI-14 — Low — `get_insurance_status` omits documented crop-claim counts and per-policy next action

- **Evidence class:** `source-verified`.
- **Claim:** The tool description promises "active status and recorded claim counts", but the response adds only `holdActive`/`holdCleared` to each crop policy; it has no crop `claimCount` and no per-policy `nextEnablingTool`/`enablingArgs`. The raw policy status (`active`/`cancelled`) is present, and claim fields are present, but the promised summary is not. The prevented-planting factor is not exposed there either (it is only returned by `claim_prevented_planting` and stored in `RMA_CROP_PROFILES`).
- **Source:** `src/farmbench/tools/registry/observe.ts` (`get_insurance_status`); `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES`; `src/farmbench/engine/insurance-engine.ts`.
- **Fix:** Add a derived `claimCount`, an `active` boolean and a `nextAction`/`enablingTool` per crop policy (with `enablingArgs`), and publish the crop prevented-planting factor alongside `coverageBasis` so the terms readout is complete.
- **Regression (positive):** A policy with one recorded claim returns `claimCount: 1`, `active: true` and the next action (`report_crop_loss` or `appeal_insurance_denial`); a policy with a denied claim points to the appeal tool.
- **Regression (negative):** No caller-controlled value is accepted for any of these fields; unknown policy ids return no fabricated data.

<a id="ci-15"></a>
## CI-15 — Low — `MISSING_DOCUMENT` refusal does not name the document tool

- **Evidence class:** `source-verified`.
- **Claim:** When `report_crop_loss` finds no filed acreage report or proof-of-loss document, it returns `MISSING_DOCUMENT` with a reason string only. The prompt requires observations and rejections to disclose the next enabling tool; the other refusal branches include `enablingTool` (e.g., `get_fields`), but this one does not.
- **Source:** `src/farmbench/tools/registry/insurance.ts` (`report_crop_loss`); `src/farmbench/engine/insurance-engine.ts#claimDocumentsFiledForCrop`.
- **Fix:** Add `enablingTool: 'file_acreage_report'` when the acreage report is missing and a document-filing tool hint (e.g., the registered proof-of-loss filing tool) when only the proof-of-loss is missing; include the missing item in `data`.
- **Regression (positive):** A fresh policy with no acreage report returns `MISSING_DOCUMENT` with an actionable enabling tool and `missing: ['acreage_report']`.
- **Regression (negative):** With both documents filed, the report advances normally and no refusal is returned.

<a id="ci-16"></a>
## CI-16 — Low — Sales-closing compliance marker is not year-scoped

- **Evidence class:** `source-verified`.
- **Claim:** `enroll_insurance` writes `filed:insurance_sales_closing:<day>` without a year segment. `complianceFiledDay` reads any `filed:insurance_sales_closing:<day>` entry and returns its day for every later year. Once a policy was sold in year 0, `coverageVoidForFilings` can never void coverage for a missing sales-closing filing in year 1, even though the policy was renewed separately.
- **Source:** `src/farmbench/tools/registry/insurance.ts` (`enroll_insurance`); `src/farmbench/engine/compliance.ts#complianceFiledDay`; `src/farmbench/engine/insurance-engine.ts#coverageVoidForFilings`.
- **Fix:** Put the crop year into the marker (`filed:insurance_sales_closing:<year>:<day>`) or have `coverageVoidForFilings` compare against the policy's `coverageYearIndex` and require a marker written in that year; keep the legacy un-scoped marker readable for year 0 only.
- **Regression (positive):** A year-1 renewal with no year-1 sales-closing filing is treated as missing and voids coverage; a same-year filing passes.
- **Regression (negative):** A year-0 filing still satisfies the year-0 check and legacy fixtures keep loading.

---

## Resolved in current source (not re-reported open)

- **CI-01 —** The RMA calendar now has one authority: `src/farmbench/engine/calibrated-finance.ts#RMA_DEADLINES` holds the Jan-based 74/196/227/344 values, `rmaDeadlineRunDay` converts them to crop-year run days, and `src/farmbench/engine/insurance-engine.ts#RMA_INSURANCE_DEADLINES` publishes the converted set used by policies and comparisons. **Source-verified.**
- **CI-02 —** The fraud path in `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` debits `fines` for the full 25%-of-premium amount, credits available cash and posts the shortfall to `accounts_payable`; it no longer truncates the liability. **Source-verified.**

## Cross-instrument scope note

`lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE` gates collateral sales (grain/equipment/structures/etc.), not insurance premiums or indemnities; a crop insurance payout is not a sale of a pledged lot. The only insurance-linked cross-gate is the lender `insurance_maintained` covenant via `cropPolicyActiveFor`. See [stage 5](stage-5-cross-instrument-gates.md).


---

## Implementation status (2026-01-01)

All twelve open findings (CI-05..CI-16) are **implemented and verified** against the current `src/` tree. Six were already fixed in the shared tree when this pass started and were re-verified; the rest were implemented in this pass.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| CI-05 | High | Implemented and verified | `src/farmbench/engine/insurance-engine.ts#findInsuranceClaimDenial` (unscoped lookup with `yearIndex <= currentYear`), `src/farmbench/tools/registry/insurance.ts` (`appeal_insurance_denial` supplies no fixed year; window anchored to `denial.yearIndex * 365 + denial.day`) | `tests/unit/entity-readiness/contractors-insurance-adjuster-impl.test.ts` — `H-1 denial stays appealable across the year boundary` (year-0 final-Night denial paid in year 1, `denialYearIndex: 0`); `tests/unit/engine/risk-first-insurance-v6.test.ts` appeal tests. |
| CI-06 | High | Implemented and verified | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` passes `policy.premiumCents` directly (no `insuranceSubsidyCents`) | `tests/unit/engine/risk-first-insurance-v6.test.ts` — `F-RF-02 payable wall matches the billed producer premium` (wall row === Night debit === 51,400c); `finance-crop-insurance-policy.test.ts` CI-10 test (wall row equals `policy.premiumCents`). |
| CI-07 | Medium | Implemented and verified | `src/farmbench/tools/registry.ts` has no `enroll_insurance` `REQUIRED_TOOL_ARGS` entry (the unconditional `allOf` is gone); `enroll_insurance` keeps the documented `corn` default | Static `TOOL_REGISTRY` inspection: `enroll_insurance` `inputSchema.required` and `allOf` are undefined. `tests/unit/entity-readiness/contractors-insurance-adjuster-impl.test.ts` — `M-1 and M-2 provider schema boundaries > enroll_insurance accepts documented cancel and renew calls` (`validateToolArgs` OK for `{action:'cancel', policyId}` and `{action:'renew', policyId}`). |
| CI-08 | Medium | Implemented and verified | `src/farmbench/engine/reputation.ts` (`CROP_INSURER_REPUTATION_KEY = 'crop_insurer'`, `recordDefaultReputation` optional `reason`); `src/farmbench/engine/finance/insurance-night.ts` fraud branches record a default (`crop insurance fraud default`); `src/farmbench/tools/registry/observe.ts#get_insurance_status` publishes `insurerStanding`. The contractor-side adjuster descriptor keeps `standingNeutral: true` (the separate `contractors/insurance-adjuster` product decision). | `tests/unit/entity-readiness/finance-crop-insurance-policy.test.ts` — CI-08 tests: fraud settlement moves `crop_insurer` to 25 with `defaults: 1` and `insurerStanding` shows it; a clean paid claim leaves the insurer record undefined. |
| CI-09 | Medium | Implemented and verified | `src/farmbench/tools/registry/insurance.ts` (`enroll_insurance` `ignoredArgs` includes `premiumCents`, `salesClosingDay`, `acreageReportDay`, `premiumDueDay`); `src/farmbench/tools/input-schema-fallbacks.ts` (`aph` is now numeric, not string) | `tests/unit/entity-readiness/finance-crop-insurance-policy.test.ts` — CI-09 test (all four echoed in `ignoredArgs`, persisted policy keeps catalog premium and RMA deadlines). |
| CI-10 | Medium | Implemented and verified | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` now skips policies whose `coverageYearIndex` is not the current year and `premiumBilledYearIndex === currentYear`; a cancelled policy keeps its non-refundable premium (matches `insuranceBillingNight`) | `tests/unit/entity-readiness/finance-crop-insurance-policy.test.ts` — CI-10 test: lapsed year-0 policy absent in year 1, renewal adds the row, day-168 bill matches. |
| CI-11 | Medium | Implemented and verified | `src/farmbench/tools/registry/insurance.ts` (`report_crop_loss` derives the loss day only from `recordedCropLossDay` and rejects unevidenced calls with `NO_LOSS_RECORD` + `enablingTool: harvest_field`; caller `lossDay` echoed in `ignoredArgs`); tool description updated | `tests/unit/entity-readiness/finance-crop-insurance-policy.test.ts` — CI-11 tests (unevidenced refusal with `ignoredArgs` still echoes the caller key, state unchanged; evidenced claim OK at day 100; late report `CLAIM_LATE`). Existing fixtures updated to add a qualifying event (`tests/unit/contractfixes-insurance.test.ts`, `tests/insurance-claims.test.ts`, `tests/unit/engine/insurance-readiness-fixes.test.ts`, `tests/unit/engine/risk-first-insurance-v6.test.ts`, `tests/unit/entity-readiness/contractors-insurance-adjuster*.test.ts`, `tests/unit/midfixes-contract-insurance.test.ts`, `tests/unit/v6-finance-lease-insurance.test.ts`). |
| CI-12 | Medium | Implemented and verified | `src/farmbench/engine/insurance-engine.ts#insuredUnitYield` and `#plantedAcresForCrop(state, cropId, yearIndex, fieldIds)` scope harvest and stand measurement to `policy.fields` | `tests/unit/entity-readiness/contractors-insurance-adjuster-impl.test.ts` — `H-3 indemnity measures the insured unit` (uninsured field no longer changes the indemnity). |
| CI-13 | Low | Implemented and verified | `src/farmbench/engine/insurance-engine.ts#preventedPlantingDedupeKeyParts` anchors the split on the closed event-id list; `settleDuePreventedPlanting` uses `item.policyId`/`item.eventId` first | `tests/unit/entity-readiness/contractors-insurance-adjuster-impl.test.ts` — `M-3 prevented-planting identity preserves hyphenated ids`. |
| CI-14 | Low | Implemented and verified | `src/farmbench/tools/registry/observe.ts#get_insurance_status` returns per-policy `claimCount`, `active`, `nextAction`/`enablingTool`/`enablingArgs`, `deniedCents` when a denial exists, and `preventedPlantingFactor` on every `coverageBasis.quotes` row; `insurerStanding` also added | `tests/unit/entity-readiness/finance-crop-insurance-policy.test.ts` — CI-14 tests (active policy → `report_crop_loss`; denied policy → `claimCount: 1` and `appeal_insurance_denial`; every quote has a numeric `preventedPlantingFactor`). |
| CI-15 | Low | Implemented and verified | `src/farmbench/engine/insurance-engine.ts#missingCropClaimDocuments`; `src/farmbench/tools/registry/insurance.ts` `MISSING_DOCUMENT` now returns `missing: ['acreage_report']`/`['proof_of_loss']`, `enablingTool` (`file_acreage_report` when the acreage report is missing, otherwise `close_program_documents`) and `enablingTools` | `tests/unit/entity-readiness/finance-crop-insurance-policy.test.ts` — CI-15 tests (both missing items, then proof-of-loss-only with the document tool hint). |
| CI-16 | Low | Implemented and verified | `src/farmbench/tools/registry/insurance.ts` writes the year-scoped `complianceFiledKey('insurance_sales_closing', year, day)` marker beside the legacy day marker; `src/farmbench/engine/compliance.ts#complianceFiledDay` reads year-scoped markers and treats only legacy unscoped markers as year-0 | `tests/unit/engine/risk-first-insurance-v6.test.ts` — `F-RF-10 compliance filing days are year-scoped` (year-0 marker does not satisfy year 1; enrollment stamps a year-scoped marker). |

### Intentional behavior changes

- `report_crop_loss` now refuses a claim whose loss day is not evidenced by a persisted harvest record or qualifying natural event (`NO_LOSS_RECORD`), instead of accepting a caller-supplied `lossDay`. Caller `lossDay` remains accepted as a hint and is echoed in `ignoredArgs` when it does not match evidence.
- `upcomingObligationItems` no longer reports a crop-premium row for a lapsed (stale coverage-year) policy or one already billed this crop year; it still reports the non-refundable premium of a cancelled current-year policy, matching `insuranceBillingNight`.
- A crop-insurance fraud finding (`INSURANCE_FRAUD`) now records a persisted default against the `crop_insurer` counterparty (`CROP_INSURER_REPUTATION_KEY`), lowering its reputation score and incrementing its default count. `get_insurance_status` publishes this as `insurerStanding`. The contractor-side adjuster service remains `standingNeutral: true`.
- `enroll_insurance`'s `aph` argument is now typed as a number in the generated schema (it was a string).
- Stale Dec-10 fixtures: `tests/unit/engine/insurance-readiness-fixes.test.ts` used loss day 300 as "timely" while the published cut-off is run day 285; the fixture now uses the cut-off run day.
