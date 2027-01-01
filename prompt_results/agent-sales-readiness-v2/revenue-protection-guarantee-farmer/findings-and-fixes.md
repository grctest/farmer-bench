# Findings and fixes

Severity-ranked findings for the revenue-protection-guarantee farmer, re-derived against current source and a fixed-seed dispatcher probe on 2026-12-30. Every finding includes a file/symbol live-caller chain; probe evidence is in [verification.md](verification.md).

## Verdict

**Broken settlement authority — the cash path is live but pays the wrong amount.** The calibrated RMA profile is not a dead seam: enrollment reads the catalog and the day-365 Night pass posts a cash indemnity. However, the live tick rolls the clock into the next crop year before settlement computes actual yield, so every eligible claim is priced against zero harvested bushels and pays the full `APH × coverage × harvest price` guarantee, even when the crop suffered no shortfall.

The happy-path settlement must be considered unsafe for benchmarking until F-01 is fixed. The other findings affect failed-stand claims, short-history APH, subset-field policies and caller-term disclosure.

## Severity legend

- **Critical** — the published guarantee can overpay or misprice a claim on the normal live path.
- **High** — an agent can follow the documented workflow and lose an earned indemnity, or the authority reports a false basis.
- **Medium** — an economic or provenance path is wrong, but the main happy path still settles.
- **Low** — observability, schema or defense-in-depth weakness with no current economic exploit.

## Findings

### F-01 — Critical — Day-365 settlement prices the wrong crop year and pays the full guarantee for no loss

**Evidence:** source-verified and fixed-seed runtime-probed.

**Caller chain:** `createFinanceSystem` runs `insuranceSettlementNight` with `ctx.clock` equal to the completed day-365 Night (`src/farmbench/engine/finance-system.ts#createFinanceSystem`). The engine advances `state.clock` to year + 1 before running systems (`src/farmbench/engine/tick.ts#runTick`, documented in `lat.md/simulation.md#Tick ordering`). `insuranceSettlementNight` calls `indemnityCentsFromPolicy(next, policy)` without passing the completed year; that helper reads `state.clock.yearIndex` (`src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`) and therefore searches the new year's `harvestLog` and field crop stands. No current-year harvest exists yet, so `actualBuPerAcre` is zero and the full guarantee is paid.

**Runtime proof (seed 1):** with 1,600 harvested bushels over 40 acres (40 bu/ac, below the 164 bu/ac guarantee), a direct pre-tick calculation yielded **2,356,000 cents**, but the live day-365 tick settled **3,116,000 cents** (the full `205 × 0.8 × 475 × 40`). In a no-shortfall case with 8,000 bushels over 40 acres (200 bu/ac, above the guarantee), direct calculation yielded **0 cents**, yet the live tick still settled **3,116,000 cents**. `clockAfterTick` was year 1, day 1, morning.

**Impact:** Every timely, documented crop-loss claim receives the maximum guarantee, independent of actual production. The settlement cannot distinguish a full loss from a bumper crop. This breaks the single-authority indemnity and systematically overstates cash.

**Fix:** Pass the completed crop-year index into the yield read. Add an explicit `yearIndex` parameter to `indemnityCentsFromPolicy(state, policy, yearIndex = state.clock.yearIndex)` and call it from `insuranceSettlementNight` with `clock.yearIndex` (the completed clock), not the rolled-over `next.clock.yearIndex`. Re-derive planted/harvested acreage against that same year. Add a regression test that runs the settlement through `runTick`/`endPhase` (not by calling the helper directly) and asserts (a) a 40 bu/ac harvest receives the shortfall amount and (b) a 200 bu/ac harvest receives zero.

### F-02 — High — A terminated failed stand turns an earned total-loss claim into "no acres planted"

**Evidence:** source-verified and fixed-seed runtime-probed.

**Caller chain:** On day 365, `insuranceSettlementNight` computes `plantedAcres` from `state.harvestLog` plus fields whose current `field.cropStand` still exists. `terminate_crop` removes `cropStand` (`src/farmbench/engine/crop-completion.ts`, `effectData.kind === 'terminate_crop'`). A failed stand that is terminated before harvest has no `harvestLog` entry, so `plantedAcres` becomes zero and the `plantedAcres <= 0` branch emits `INSURANCE_FRAUD` with "No acres planted ... indemnity denied".

**Runtime proof (seed 1):** after enrolling a policy, reporting a timely claim and progressing to day 365 with a terminated-stand state (no live `cropStand`, no harvest row), `report_crop_loss` returned `OK` with `noticeMet: true`, but settlement produced `settledCents: 0` and `INSURANCE_FRAUD: No acres planted ... indemnity denied`.

**Impact:** An agent that plants, documents a failure and follows the cleanup path can lose the indemnity. Leaving the failed stand in place would have produced a payout (incorrectly full, because of F-01).

**Fix:** Derive planted acreage from persisted planting evidence, not surviving crop state. Use completed planting work orders (`state.workOrders` with planting effect data) or persist a planting record per field/crop/year. Treat failed and terminated stands as planted for audit purposes while keeping harvested acreage separate. Add a regression test in `tests/unit/engine/insurance-claims.test.ts` that terminates a failed stand before day 365 and still receives a correctly measured indemnity.

### F-03 — High — Short APH histories are discarded and status falsely labels the catalog APH as history-derived

**Evidence:** source-verified and fixed-seed runtime-probed; the existing short-history test in `tests/unit/engine/enh-slice-08b.test.ts` pins the current bypass.

**Caller chain:** `enroll_insurance` in `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` calls `harvestYieldsBefore`, but only calls `aphYieldFromHistory` when `historyYields.length >= 4`; for 1–3 prior years it uses `profile.aphBuPerAcre`. `get_insurance_status` in `src/farmbench/tools/registry/observe.ts#observeToolEntries` then computes `historyYears = policy.aphHistoryYears ?? history.length` and publishes `aphSource: 'harvest_history'` for a non-empty history even when the APH came from the profile. `aphYieldFromHistory` itself supports backfilling to the minimum four years, and `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` documents that behavior.

**Runtime proof (seed 1):** with three prior corn years of 50 bu/ac, `aphYieldFromHistory([50, 50, 50], { replacementYield: 205 })` returned **88.75**; `enroll_insurance` persisted **205** and no `aphHistoryYears`, while `get_insurance_status` reported `aphSource: harvest_history`.

**Impact:** A documented low-yield history can be replaced by the catalog ceiling, inflating the guarantee and premium. The status surface then misstates provenance, making the number unauditable.

**Fix:** In the enroll branch, call `aphYieldFromHistory(historyYields, { replacementYield: profile.aphBuPerAcre })` whenever history exists and persist the documented year count (up to 10). In `get_insurance_status`, derive `aphSource` exclusively from persisted `policy.aphHistoryYears`; use `rma_profile` when it is unset. Add tests for 1-, 2-, 3- and 4-year histories and update the existing short-history test.

### F-04 — Medium — Partial-field policies settle against whole-farm crop production

**Evidence:** source-verified.

**Caller chain:** `enroll_insurance` persists `policy.fields` and bounds `insuredAcres` by those fields. `indemnityCentsFromPolicy` and `insuranceSettlementNight` never read `policy.fields`; they sum all `state.harvestLog` entries and all current fields for the crop, then apply `policy.insuredAcres`. `HarvestLogEntry` in `src/farmbench/engine/state/sensing-state.ts` lacks a field id, so the policy cannot be narrowed at settlement.

**Impact:** A policy covering a subset of fields is priced on those fields but settled on the farm's blended yield. A low-yielding insured field can be diluted by a high-yielding uninsured field, and an uninsured loss can subsidize the payout.

**Fix:** Add `fieldId` to `HarvestLogEntry` at harvest write time and filter harvested/planted acres by `policy.fields` in `indemnityCentsFromPolicy` and `insuranceSettlementNight`. If field-scoped settlement is not supported, reject partial `fields` at enrollment with an explicit error instead of silently settling against the whole farm. Add a two-field test where only one field is insured.

### F-05 — Medium — Accepted premium/deadline arguments are silently discarded instead of being rejected or echoed

**Evidence:** source-verified and fixed-seed runtime-probed.

**Caller chain:** The `enroll_insurance` fallback schema in `src/farmbench/tools/input-schema-fallbacks.ts` exposes `premiumCents`, `salesClosingDay`, `acreageReportDay` and `premiumDueDay` (alongside `aph`, `projectedPriceCents`, `premiumRate` and `subsidyPct`). `insuranceToolEntries` only lists `aph`, `projectedPriceCents`, `premiumRate` and `subsidyPct` in `ignoredArgs`; it never reads the premium/deadline keys and always replaces them with catalog authority.

**Runtime proof (seed 1):** supplying `premiumCents: 1`, `salesClosingDay: 1`, `acreageReportDay: 1` and `premiumDueDay: 1` returned `OK` with `ignoredArgs: ["aph","projectedPriceCents","premiumRate","subsidyPct"]`; the policy held the catalog premium (51,400c) and deadlines (15/137/168). The supplied keys were neither applied nor reported back.

**Impact:** The authority does not break economically, but the caller receives a successful policy without knowing its supplied terms were ignored. This violates the published input-boundary contract.

**Fix:** In `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`, either add every ignored key (`premiumCents`, `salesClosingDay`, `acreageReportDay`, `premiumDueDay`) to `ignoredArgs`, or remove them from the provider-facing fallback schema and fail closed. Remove `premiumCents` from `PRICE_ARGS_USED_BY_TOOL.enroll_insurance` unless a real handler path uses it. Pin the exact `ignoredArgs` set in a boundary test.

### F-06 — Low — Orientation omits structured notice, hold and final-planting terms

**Evidence:** source-verified.

**Caller chain:** `get_insurance_status` in `src/farmbench/tools/registry/observe.ts#observeToolEntries` publishes only four `rmaDeadlines` keys. `RMA_DEADLINES` (`src/farmbench/engine/calibrated-finance.ts#RMA_DEADLINES`) also defines `noticeOfLossDays` (3), `adjusterHoldDays` (7), and each `RMA_CROP_PROFILES` entry defines `finalPlantingDay`. The tool description mentions the 72-hour rule, but the structured payload does not.

**Impact:** A text-only agent can miss the notice window or final-planting gate until after purchase, and no pre-purchase projection shows which crops have a different final planting date.

**Fix:** Add `noticeOfLossDays`, `adjusterHoldDays` and per-crop `finalPlantingDay` (converted to run days) to `coverageBasis`, deriving all values from `RMA_DEADLINES` and `RMA_CROP_PROFILES`.

### F-07 — Low — Coverage ladder is derived from the corn profile only

**Evidence:** source-verified.

**Caller chain:** `get_insurance_status` builds `coverageBasis.coverageLadder` from `Object.keys(RMA_CROP_PROFILES.corn.producerPremiumCentsPerAcre)`. The quote rows are per crop. Current profiles all use 65/75/80/85, so there is no current visible error.

**Impact:** A future crop profile with a different ladder would be advertised incorrectly in status.

**Fix:** Build the ladder as the sorted union of coverage keys across all `RMA_CROP_PROFILES` entries, or emit a per-crop ladder inside each quote row.

## What is not a finding

- **The calibrated profile is not dead.** `RMA_CROP_PROFILES` is read by `enroll_insurance`, `get_insurance_status`, `createInsurancePolicy` and settlement; the day-365 finance pass calls an indemnity helper and posts cash.
- **The harvest price is not notice-only.** `createInsurancePolicy` persists `harvestPriceCentsPerBu` from `rmaHarvestPriceCentsPerBu`; `indemnityCentsFromPolicy` uses that value in the settlement formula.
- **Caller-supplied APH and projected price do not become authority.** They are ignored and returned in `ignoredArgs`; only the undisclosed premium/deadline fields described in F-05 remain a boundary issue.
- **Late and duplicate notices pay nothing.** The probe confirmed `INSURANCE_CLAIM_LATE` settled at zero and a second report returned `ALREADY_FILED`.



## Implementation status (2026-12-31)

All seven findings are implemented and verified against the live dispatcher/engine.

| Finding | Severity | Status | Files and symbols changed | Evidence |
|---|---|---|---|---|
| F-01 | Critical | Implemented and verified | `src/farmbench/engine/insurance-engine.ts`: `insuredUnitYield(state, policy, yearIndex)`, `indemnityCentsFromPolicy(state, policy, yearIndex)`, `deniedIndemnityForPolicy`; `src/farmbench/engine/finance/insurance-night.ts`: `insuranceSettlementNight` and `adjudicateReportedCropClaimsNight` pass the completed `clock.yearIndex` | `tests/unit/engine/sales-readiness-revenue-protection.test.ts` — two tests settle through `runTick` + `createFinanceSystem` at a real day-365 Night rollover: 40 bu/ac pays 2,356,000c (shortfall), 200 bu/ac pays 0 |
| F-02 | High | Implemented and verified | `src/farmbench/engine/insurance-engine.ts`: new exported `plantedAcresForCrop`; `src/farmbench/engine/finance/insurance-night.ts` uses it for the fraud/planted audit | `tests/unit/engine/sales-readiness-revenue-protection.test.ts` — completed `plant_crop` work order after `cropStand` cleared pays the total-loss guarantee with no `INSURANCE_FRAUD` notice |
| F-03 | High | Implemented and verified | `src/farmbench/tools/registry/observe.ts`: `aphSource`/`aphHistoryYears` derive exclusively from persisted `policy.aphHistoryYears`; `tests/unit/engine/enh-slice-08b.test.ts`: stale short-history test replaced with backfill expectations plus a 1-year case | `bun test tests/unit/engine/enh-slice-08b.test.ts -t "short history"` (1 pass); F-03 provenance test in `sales-readiness-revenue-protection.test.ts` reports `rma_profile` when no persisted history exists |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/insurance-engine.ts`: field-scoped `insuredUnitYield` and `plantedAcresForCrop`; `HarvestLogEntry.fieldId` added in `src/farmbench/engine/state/sensing-state.ts` and written by `crop-completion.ts`, `crop-completion-harvest.ts`, `crop-zone-commit.ts`; settlement fraud check scoped to `policy.fields` | `tests/unit/engine/sales-readiness-revenue-protection.test.ts` two-field settlement test; existing `contractors-insurance-adjuster-impl.test.ts` H-3 test passes |
| F-05 | Medium | Implemented and verified | `src/farmbench/tools/registry/insurance.ts`: `ignoredArgs` now includes `premiumCents`, `salesClosingDay`, `acreageReportDay`, `premiumDueDay`; `src/farmbench/tools/input-schema-fallbacks.ts`: removed `enroll_insurance` from `PRICE_ARGS_USED_BY_TOOL` | Exact-set boundary assertion in `sales-readiness-revenue-protection.test.ts` |
| F-06 | Low | Implemented and verified | `src/farmbench/tools/registry/observe.ts`: `coverageBasis` adds `noticeOfLossDays`, `adjusterHoldDays`, and per-quote `finalPlantingDay`/`finalPlantingRunDay`; `src/farmbench/engine/insurance-engine.ts` aliases `CROP_CLAIM_NOTICE_DAYS`/`CROP_ADJUSTER_HOLD_DAYS` to `RMA_DEADLINES` | `sales-readiness-revenue-protection.test.ts` coverage-basis assertion (3 days, 7 days, corn day 151) |
| F-07 | Low | Implemented and verified | `src/farmbench/tools/registry/observe.ts`: `coverageLadder` is the sorted union of coverage keys across every `RMA_CROP_PROFILES` entry | Same coverage-basis test compares against the union of all profiles |

**Intentional behavior changes:** year-end settlement now measures the completed crop year (not the rolled-over year); terminated failed stands still count as planted ground; partial-field policies measure only their insured unit; status `aphSource` reflects only the persisted APH basis; and enrollment now echoes all discarded premium/deadline terms.

**Note:** `enh-slice-08b.test.ts` has unrelated pre-existing failures caused by `insuredAcres: 100` against the current 40-acre seed field; those tests are outside this report's scope.
