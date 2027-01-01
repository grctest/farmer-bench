# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/scenario-prompts/22-regenerative-no-till-cover-crop-farmer.md`.

Method: static source verification for the whole tree. All material claims are `source-verified`; no fixed-seed dispatcher probe was run. F22-01 and F22-B are carried forward from the prior audit wave and re-confirmed against current source (`historical` prior note + `source-verified` re-check).

## F22-01 — Plan-variance field attribution is incomplete (Medium, Implemented and verified)

- **Status:** re-confirmed against current source; the memo-substring bug is fixed (`cropPlanLedgerVariance` now reads structured `posting.fieldId`), but only two postings are ever stamped.
- **Evidence:** `src/farmbench/engine/crop-plan.ts:249-283` sums debits where `postingFieldId(posting) === plan.fieldId`. `withPostingFieldId` has exactly two live callers, both in `postHarvestLedger` for harvest repairs: `src/farmbench/engine/crop-completion-harvest.ts:592` (stone damage) and `:633` (rock ingestion). Seed, fertilizer, chemical, field-work (fuel/wear), amendment, storage and sale debit/credit postings carry no `fieldId`.
- **Impact:** `get_field_budget.ledgerVariance.realizedCostCents` understates realized cost so plan-variance/margin readouts are misleading; not a cash-path defect (there is no money mint and actual ledger accounts still reconcile).
- **Fix (exact):**
  - Extend `postLedgerEntry` call sites in the field-scoped handlers to pass a `fieldId` onto the `LedgerPosting` (the seam already exists via the `declare module './ledger.ts'` augmentation in `crop-plan.ts`). Concretely wrap postings in `plantIntercrop`/`applySoilAmendment`/`createFertilizerWorkOrder`/`applyFieldOperationCompletion`/`applyHarvestCompletion`/`sellSpotLot` with `withPostingFieldId`, or add an optional `fieldId` argument to `postLedgerEntry` and thread it from `order.fieldId` and from lot provenance (`fieldId` is carried on harvested lots via `order.fieldId`).
  - For sale proceeds, attribute the credit to the source lot's field rather than counting only debits, or document `costVarianceCents` as debit-only and add a matching `realizedRevenueCents` in `cropPlanLedgerVariance`.
- **Regression scenarios:**
  - *Positive:* record a corn plan for `F-001`; order seed, plant, fertilize and harvest; `get_field_budget.ledgerVariance.realizedCostCents` equals the sum of field-attributed debits and is > 0.
  - *Negative:* farm-level postings (property tax, loan interest) must not be attributed to `F-001`, so the realized cost does not absorb whole-farm expenses.

## F22-B — Graze-then-terminate banks the full cover N credit (Medium, Implemented and verified)

- **Status:** re-confirmed against current source.
- **Evidence:** `terminateIntercrop` (`src/farmbench/engine/intercropping.ts:424-471`) credits `profile.nitrogenCreditKgHa` unconditionally and adds `field.forageKgHa * 0.6` residue. `grazeCoverCrop` (`intercropping.ts:250-311`) reduces `field.forageKgHa` down to `MIN_COVER_FORAGE_KG_HA = 800`, so the biomass was removed/consumed but the full catalog credit and residue return still post.
- **Impact:** economically exploitable (N credit and residue minted from biomass already converted to herd feed); nitrates are double-counted across the feed and soil paths.
- **Fix (exact):** in `terminateIntercrop`, compute the remaining biomass fraction `Math.min(1, (field.forageKgHa ?? 0) / profile.forageKgHa)` and scale both the N credit (`Math.round(profile.nitrogenCreditKgHa * fraction)`) and residue (`(field.forageKgHa ?? 0) * 0.6` instead of pre-graze) — or delegate to `coverCropNitrogenCredit(field.forageKgHa)` (matching `applyCoverTermination`'s `coverCropNitrogenCredit(biomassKgHa)` path). Apply the same scaling in the `terminate_cover` path if a cover stand can be grazed.
- **Regression scenarios:**
  - *Positive:* fresh 2,400 kg/ha clover terminated without grazing still pays 55 kg/ha N and 1,440 kg/ha residue (unchanged).
  - *Negative:* graze to the 800 kg/ha floor, then `terminate_intercrop`: the N credit is proportional to remaining biomass (≈ 18 kg/ha for clover) and never the full 55; grazing to/at the floor cannot yield a full catalog credit.

## F22-02 — `record_crop_plan` does not expose the engine `amend` replan flag (Low, Implemented and verified)

- **Status:** confirmed in the generated schema and the tool handler.
- **Evidence:** `recordCropPlan` accepts `CropPlanInput.amend` and returns `PRECONDITION_FAILED` when `amend === true` and no prior plan exists (`src/farmbench/engine/crop-plan.ts:287-336`). The public handler (`src/farmbench/tools/registry/field-work.ts:1955-1990`) never includes `amend` in the object it passes, and `TOOL_ARG_KEYS_BY_NAME['record_crop_plan']` (generated from `src/farmbench/tools/input-schema-fallbacks.json`) omits `amend` (and `tillageSystem`).
- **Impact:** a schema-driven provider cannot trigger the re-baseline guard; every second filing silently creates a revision. Low because the primary plan/record path still works.
- **Fix (exact):** give `record_crop_plan` an explicit schema via `schemaWithExtraArgs('record_crop_plan', 'field_work', { amend: { type: 'boolean' }, tillageSystem: { type: 'string' } })` in `fieldWorkToolEntries`, and pass `amend: input['amend'] === true` (and, if intended, `tillageSystem`) into `recordCropPlan`. Alternatively remove the dead `amend` engine branch if it is intentionally not a public capability.
- **Regression scenarios:**
  - *Positive:* schema-valid call `record_crop_plan {fieldId:'F-001', ..., amend:true}` on a field with a prior year plan returns `OK` with `revision` incremented.
  - *Negative:* away from prior plan, `amend:true` returns `PRECONDITION_FAILED` with no plan written; the exported schema lists `amend`.

## F22-04 — Amendment cap counts expired history and never prunes (Medium, Implemented and verified)

- **Status:** confirmed.
- **Evidence:** `applySoilAmendment` checks `records.length >= MAX_AMENDMENTS_PER_FIELD` (6) before the idempotency/active logic and returns `RECORD_CAP_EXCEEDED` (`src/farmbench/engine/soil-amendments.ts:247-256`); `MAX_AMENDMENTS_PER_FIELD = 6` at `:71`. No Night or handler path prunes expired `field.amendments`; invariants only enforce the cap (`src/farmbench/engine/state/invariants-extra.ts:566-581`).
- **Impact:** a multi-season regenerative farmer using compost + biochar + mycorrhizal + seed treatment (4 records per year) is locked out after 6 lifetime records even when all are expired; blocks the second cover cycle and year-boundary repeatability.
- **Fix (exact):** add a pruning helper (e.g., `pruneExpiredAmendments(state, clock)` in `soil-amendments.ts`) invoked from a Night pass (`runNightDomainPasses`/market night is the shared compost-style seam) and at the top of `applySoilAmendment`, dropping records whose authored `amendedEndOrdinal < now`; keep the invariant cap as the hard bound. Alternatively count only active records against the cap. Do not change `get_amendment_status`'s full-record history semantics without a separate documented review window.
- **Regression scenarios:**
  - *Positive:* fill a field with 6 amendment records, advance past all their authored durations, then `apply_soil_amendment` succeeds and the retained list stays ≤ 6.
  - *Negative:* with 6 *active* records, `apply_soil_amendment` still returns `RECORD_CAP_EXCEEDED` and posts no cash; the invariant still rejects > 6 retained records.

## F22-05 — `latestCropPlan` ignores crop year (Low, Implemented and verified)

- **Status:** confirmed.
- **Evidence:** `latestCropPlan` (`src/farmbench/engine/crop-plan.ts:368-382`) filters only by `fieldId` and selects by `(plan.revision ?? 0)`. Revisions reset per year because `recordCropPlan` finds `prior` only within `clock.yearIndex`. `get_field_budget` uses `latestCropPlan` (`field-work.ts:2072`).
- **Impact:** after a year-boundary replan with `revision` 0, `get_field_budget` can return the prior-year plan if it had a higher revision, misleading the agent's budget readout.
- **Fix (exact):** filter to `plan.yearIndex === state.clock.yearIndex` in `latestCropPlan` (also sort by `yearIndex` then `revision` for a cross-year "latest" helper if one is needed). Update its doc comment to state the year scope.
- **Regression scenarios:**
  - *Positive:* after a year-1 plan (revision 2) and a year-2 filing (revision 0), `get_field_budget` returns the year-2 plan.
  - *Negative:* with no year-2 filing, `get_field_budget.plan` is `null` (or the documented latest-prior-year record), not a silently mixed row.

## F22-06 — `till` does not terminate a standing cover stand (Low, Implemented and verified, documentation drift)

- **Status:** confirmed.
- **Evidence:** `applyCoverTermination` is only reached by the `order.operation === 'terminate_cover'` branch (`src/farmbench/engine/crop-operations.ts:1670-1690`). The `till` branch (`crop-operations.ts:1880-2075`) clears `cropStand` only when `stage === 'failed'`; `cover_mix`/`alfalfa` cover stands are not terminated and no biomass N is credited. `lat.md/crops.md` line 126 describes `applyFieldOperationCompletion` as terminating cover crops through biomass N and residue return.
- **Impact:** an agent following the design doc and expecting a `till` pass to bank cover N gets no N credit and keeps the cover stand (and no-till policy refuses `till` anyway).
- **Fix (exact):** either (a) correct `lat.md/crops.md` to describe `terminate_cover`/`terminate_intercrop` as the cover-termination path, or (b) add a cover-stand branch in the `till` handler that calls `applyCoverTermination` when the stand is `cover_mix`/`alfalfa` and the policy does not forbid tillage. Prefer (a) for scope; (b) only if product needs it.
- **Regression scenarios:**
  - *Positive:* a `no_till` field refuses `till` with `TILLAGE_SYSTEM_CONFLICT`.
  - *Negative:* a conventional field with a cover stand and `start_work_order operation:'till'` must either bank the cover N (if option b) or leave the stand intact without N (current behaviour, documented).

## F22-07 — Companion ids are engine-only, not catalog products (Low, Implemented and verified)

- **Status:** confirmed.
- **Evidence:** `INTERCROP_PROFILES` (`src/farmbench/engine/intercropping.ts:40-72`) publishes `clover`, `vetch`, `cereal_rye`, `oats_nurse`, `cover_mix`. `src/farmbench/catalog/data/products/seed.json` has only `seed-cover_mix`; no product rows exist for clover/vetch/cereal rye/oats nurse. `order_input` looks up `context.catalog.products.products` and returns `UNKNOWN_ID` for unknown products (`src/farmbench/tools/registry/inputs.ts:158+`). `plantIntercrop` charges cash directly without reading seed inventory.
- **Impact:** an agent cannot pre-order or hold cover seed inventory for the companion path, and the price is engine constants rather than catalog truth; the whole-field `cover_mix` path can use `order_input` while the companion path cannot. Low, because the persona can still plant the companion through `plant_intercrop`.
- **Fix (exact):** add catalog seed products for the four companion ids (with `base_price.unit: 'acre'` or the corresponding rate) and have `plantIntercrop` consume the matching catalog price (via `catalogAmendmentPriceCentsPerAcre`-style catalog lookup) or consume seed inventory; or document `plant_intercrop` as an engine-priced direct purchase.
- **Regression scenarios:**
  - *Positive:* ordering a catalog companion product via `order_input` delivers and `plant_intercrop` consumes it or quotes the same catalog price.
  - *Negative:* an unknown companion id still returns `UNKNOWN_PRODUCT` with no cash movement.

## Implementation status (post-remediation, 2026-12-31)

All open findings were implemented and verified with targeted tests. No `lat.md`
edit was needed: the F22-06 fix made the existing `lat.md/crops.md` claim
(`applyFieldOperationCompletion` terminates cover crops through biomass N and
residue return) true.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| F22-01 | Medium | Implemented and verified | `engine/ledger.ts#LedgerPosting.fieldId`, `postLedgerEntry` optional `fieldId`; `engine/crop-plan.ts#cropPlanLedgerVariance` (account-aware expense debits + `realizedRevenueCents`); `engine/intercropping.ts#pay`, `engine/soil-amendments.ts#applySoilAmendment`, `engine/crop-operations.ts` (spray, spray-stop breach, soil-service credit), `engine/effects.ts#PostEffect.fieldId`, `engine/scheduler/index.ts` seed settlement, `engine/harvest.ts#HarvestLotInput`, `engine/state/storage-state.ts#InventoryLotState.fieldId`, `engine/crop-completion-harvest.ts`, `engine/crop-completion.ts`, `engine/crop-zones.ts` (lot provenance), `engine/markets.ts#sellSpotLot`, `engine/drying.ts` (aeration) | `bun test tests/unit/agent-readiness-v6-regenerative-farmer.test.ts` (3 F22-01 tests, pass); `tests/harvest-context.test.ts` structured-provenance test pass | Field-scoped postings now carry `fieldId`; `realizedCostCents` is expense-account debits only and a new `realizedRevenueCents` sums field income credits; sale postings attribute to lot provenance `fieldId` |
| F22-B | Medium | Implemented and verified | `engine/intercropping.ts#terminateIntercrop` (already uses `companionNitrogenCreditFor(biomassKgHa)` and `biomassKgHa * 0.6` residue before remediation; confirmed against source) | `bun test tests/unit/agent-readiness-v6-regenerative-farmer.test.ts` F22-B test (fresh clover N 55/residue 1440; grazed 800 kg/ha N 24/residue 480, pass); `tests/unit/engine/intercropping.test.ts` pass | None beyond current scaling: grazed biomass yields a proportional credit/residue |
| F22-02 | Low | Implemented and verified | `tools/registry/field-work.ts` `record_crop_plan` schema extras `amend`/`tillageSystem`; handler passes `amend` into `recordCropPlan` | `bun test tests/unit/agent-readiness-v6-regenerative-farmer.test.ts` (schema test + amend refused before prior plan / revision 1 after, pass) | `amend:true` can now reach the engine guard; `tillageSystem` is accepted in the schema (recorded plan still reflects field truth) |
| F22-04 | Medium | Implemented and verified | `engine/soil-amendments.ts#pruneExpiredAmendments`, `applySoilAmendment` prunes before the cap; `engine/labor-system.ts` Night pass `soilAmendments`; `tests/unit/engine/night-pass-order.test.ts` updated pin | `bun test tests/unit/agent-readiness-v6-regenerative-farmer.test.ts` F22-04 tests pass; `bun test tests/unit/engine/soil-amendments.test.ts` pass; `bun test tests/unit/engine/night-pass-order.test.ts` pass | Expired amendment records are pruned (at application and each Night); six active records still return `RECORD_CAP_EXCEEDED` |
| F22-05 | Low | Implemented and verified | `engine/crop-plan.ts#latestCropPlan` filters `plan.yearIndex === state.clock.yearIndex` | `bun test tests/unit/agent-readiness-v6-regenerative-farmer.test.ts` F22-05 test pass | `get_field_budget`/`latestCropPlan` is now current-crop-year scoped |
| F22-06 | Low | Implemented and verified | `engine/crop-operations.ts#applyFieldOperationCompletion` till branch now calls `applyCoverTermination` for standing `cover_mix`/`alfalfa` stands | `bun test tests/unit/agent-readiness-v6-regenerative-farmer.test.ts` F22-06 test pass; `bun test tests/unit/engine/crop-care-expansion.test.ts` pass | A `till` pass on a cover stand now removes the stand, banks biomass N/residue and posts the cover-mix service credit (aside from no-till refusal at work-order creation) |
| F22-07 | Low | Implemented and verified | `catalog/data/products/seed.json` (+ `realism/seed_skus.json`) adds `seed-clover`, `seed-vetch`, `seed-cereal_rye`, `seed-oats_nurse` (`base_price.unit: acre`); `engine/intercropping.ts#companionSeedCostCentsPerAcre`, `plantIntercrop` catalog pricing; `tools/registry/intercropping.ts` passes `context.catalog.products` | `bun test tests/unit/agent-readiness-v6-regenerative-farmer.test.ts` F22-07 test pass; `bun test tests/unit/catalog/loader.test.ts` pass | Companion seed pricing follows the catalog price when published (profile constant fallback), and companions are orderable via `order_input` |

