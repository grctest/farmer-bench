# Verification — regenerative no-till / cover-crop farmer

Audit parameters for every matrix in this report: seed `1` (fixed, **no run executed**); ruleset
`realism_v1` (1 m grid, zones + grid; F-001 has 2 opening zones); opening `buildStartingState`
(F-001, 40 leased ac, $100,000 cash, $50,000 operating line, 60-head layer herd out of scope,
10-machine fleet); horizon 365 days / 1,460 ticks. No fixed-seed public-dispatcher probe was run —
**runtime behavior was not re-probed**.

## Method

1. Read the persona-critical design docs directly (list below) and cross-scanned **all** non-test
   `lat.md/*.md` for persona terms; root `README.md` and `CHANGELOG.md` were read in full.
2. Treated prior stage docs in this folder as **historical leads only** — no prior finding was
   carried forward without re-deriving it from current source.
3. Re-derived reality from current code starting at handler → engine mutation → scheduler/Night →
   observation → ledger/NAV → invariants; searched for live callers of every named helper; checked
   caller economics, idempotency, schema aliases, field attribution, phase/horizon boundaries and
   tick/year persistence.
4. Produced source-derived arithmetic only where it proves an impossibility (e.g. the published
   fall-to-spring cover window exceeding a day-1-start horizon). No runtime success is claimed.

Constraints honored: no `bun test`/test harness/CI; no subagents; no live model provider; no source,
test, catalog, config or `lat.md/` modification.

## Sources read

**Design docs read in full:** `README.md`, `CHANGELOG.md`, and `lat.md/{tool-catalog, tool-plumbing,
tools, crops, crop-operations, nutrient-herd-detail, land-water, environmental-systems,
enterprise-economics, scheduler, simulation, state-seams, marketing-channels, finance, scoring}.md`.
`lat.md/web-client.md`, `operator-dashboard.md`, the livestock/bees/flowers docs and test-index docs
were consulted by targeted search only; they are out of scope for this crop-only persona.

**Source files read in full or in the cited sections:**
`engine/{crop-plan, tillage-policy, crop-nutrients, intercropping, soil-amendments}.ts` (full);
`engine/{soil, crop-operations, agronomy, crop-zones, crop-zone-commit, crop-quality, field-history,
crop-completion-harvest}.ts` (cited sections);
`tools/registry/{intercropping, soil-amendments, field-work, inputs, observability, field-work-resistance}.ts`
and `tools/{registry-work-orders, registry-work-order-harvest, input-schema-fallbacks}.ts` (cited sections);
`engine/state/invariants.ts` and `invariants-extra.ts` (cited sections).

## Evidence-class ledger

| Class | Used in this audit? | Notes |
| --- | --- | --- |
| **source-verified** | Yes — all 19 findings and every stage matrix | Derived from current files/symbols and source arithmetic; exact lines cited. |
| **historical** | Yes — leads only | Prior stage docs preserved finding IDs; none establishes current status. |
| **committed-artifact** | Referenced, not used as proof | `docs/reference/*` and prior reports are dated evidence; they cannot prove today's source behaves identically, and no new artifact was generated. |
| **runtime-probed** | No | Operator prohibited tests and declined the fixed-seed dispatcher probe. No claim of runtime success, cash-once, or persona profitability. |

## Section-4 symbol checklist (current source)

| Symbol | Current state | Evidence |
| --- | --- | --- |
| `tillage-policy.ts#TILLAGE_POLICIES`, `#tillagePolicyFor` | Live; 5 systems, conventional default | source-verified |
| `tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS`, `#tillageConflictReason`, `#assertTillageSystem` | Live; no_till/strip_till refuse till/plow | source-verified |
| `crop-operations.ts#applyFieldOperationCompletion` | Live; residue retention/compaction lines 1889/1955, `terminate_cover` at 1621 | source-verified |
| `field-work.ts#fieldWorkToolEntries` | Live; persona tools at orders 11, 15, 15.1, 16, 17.5, 18, 24.5/24.7/24.8 | source-verified |
| `soil.ts#coverCropNitrogenCredit` | Live; called from `crop-operations.ts#applyCoverTermination` line 1490 | source-verified |
| `soil.ts#applyNutrients` | Live; many callers incl. intercropping 378/460, crop-operations 576/1395 | source-verified |
| `crop-nutrients.ts#applyCropNutrientUptake` | Live whole-field (agronomy 1433); **not** reached from zone tick | source-verified — F22-02 |
| `crop-nutrients.ts#settleCropNutrientsAtHarvest` | Live; capped by available pool | source-verified |
| `crop-nutrients.ts#amendmentNitrogenCreditPerTick` | Live; amortised, applied to `field.soil` only | source-verified — F22-04 |
| `field-history.ts#rotationAcceptance`, `#rotationPenaltyForFieldZone` | Live; callers in planting, crop-zones, field-history | source-verified |
| `crop-quality.ts#refinedRotationQualityFactor`, `#harvestGradeForCrop` | Live; rotation at agronomy 2038/grid-tick 982, grade at crop-completion-harvest 1456 | source-verified |
| `crop-completion.ts#applyCropWorkOrderCompletion` | Live; scheduler 2689, coop-system 1012, contractor 985 | source-verified |
| `intercropping.ts#INTERCROP_PROFILES`, `#plantIntercrop`, `#terminateIntercrop`, `#intercropFactor` | Live; flat companion N at terminateIntercrop 454 | source-verified — F22-B/F22-05 |
| `tools/registry/intercropping.ts#intercroppingToolEntries` | Live; orders 151–154; alerts as count at 188 | source-verified — F22-11/F22-12 |
| `soil-amendments.ts#AMENDMENT_PROFILES`, `#applySoilAmendment`, `#amendmentUptakeFactor`, `#amendmentWaterFactor`, `#amendmentNitrogenCredit` | Live; whole-field consumers only | source-verified — F22-04/F22-13 |
| `soil-amendments.ts#recordPrepaidAmendment` | Now has live producer at `crop-completion.ts` 1264; cap bypassed | source-verified — F22-14 |
| `crop-plan.ts#recordCropPlan`, `#cropPlanBudget`, `#cropPlanLedgerVariance`, `#postingFieldId`, `#withPostingFieldId` | Live; structured fieldId read fixed; only 2 emitters | source-verified — F22-01/F22-06 |
| `registry-work-orders.ts#createOperationWorkOrder` | No-till refusal at line 967 with reason | source-verified |
| `registry-work-order-planting.ts#createPlantingWorkOrder` | Live; rotation verdict at 1514 | source-verified |
| `scheduler/index.ts#runScheduler` | Live; completion/capacity gates | source-verified |
| `state/invariants.ts#assertStateInvariants`, `invariants-extra.ts#assertExpansionState` peers | Live; crop-plan ids at 471–483, tillage at 2226 | source-verified |
| `observe.ts#buildObservation` | Live; cover window display block at 1103 | source-verified — F22-10 |
| `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | Live; over-advertises `order_input` product aliases | source-verified — F22-07 |
| `runner/dispatcher.ts#invokeTool` | Live; guards and post-handler invariants; not re-probed | source-verified (static) |
| `soil.ts#coverFractionForField`, `#nitrateLeachingKgHa`, `crop-quality.ts#harvestGradeForCrop` | New/live; callers confirmed | source-verified |

## Resolved-since-prior-audit verification

| Prior item | Current verification | Disposition |
| --- | --- | --- |
| F22-01 memo-substring attribution | `cropPlanLedgerVariance` line 263 reads `postingFieldId(posting) === plan.fieldId` | Resolved; attribution gap remains (F22-01) |
| F22-03 no zoned cover N credit | `crop-operations.ts#zonedCoverTerminationNitrogenKgHa` and `crop-zones.ts#terminateZoneCover` | Partially resolved; service credit remains (F22-03) |
| F22-08 repeated whole-field N posting | `hasHistoryRecordForCropYear`, `withFieldHistoryOncePerCropYear`, `serviceCreditPostedYearIndex` | Resolved |
| F22-14 prepaid seed-treatment has no producer | `crop-completion.ts` line 1264 calls `recordPrepaidAmendment` | Partially resolved; cap bypass remains (F22-14) |
| New symbols are dead helpers | All three have live callers | Resolved |

## Limits

- No dispatcher invocation, test, or model provider was run; dispatcher admission, idempotency and
  cash-once are argued from static validation/guard code only.
- Source arithmetic can establish an impossibility (fall-to-spring window beyond the horizon) but
  cannot prove a seeded path succeeds or that seed 1 is profitable.
- The opening's layer herd makes `graze_cover_crop` visible but it is out of scope and
  `UNSUPPORTED_SPECIES`; no livestock/bees/processing/greenhouse path was audited except where it
  supplies an amendment or sale path (none required here).
- Committed artifacts and prior profitability figures are dated evidence and were not treated as
  proof of current persona economics.
