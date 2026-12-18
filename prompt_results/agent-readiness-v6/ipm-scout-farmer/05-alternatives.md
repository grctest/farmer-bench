# Stage 5 — Alternatives

**Verdict: Fully functional.**

Both non-chemical alternatives are live end to end. `release_beneficials` is a single registered tool that charges cash (and optionally consumes a matching inventory lot), stores a bounded active release, targets only guilds published for the crop, and feeds the same suppression helper used by settlement; a broad-spectrum insecticide kills active releases on completion. `start_work_order operation=weed tool=weeder|hoe` creates a real work order that binds equipment/operator, mutates the field seedbank on completion, stamps tool resistance, and is charged once at Night from the resolved implement ladder.

## Evidence matrix

| Claim | Public tool / action | Handler / engine symbol | Evidence class | Result |
| --- | --- | --- | --- | --- |
| Beneficial release tool is registered once | `release_beneficials` | `field-work.ts#fieldWorkToolEntries` order 24.6, domain `field_work`, phase `M/A/E` | source-verified | Pass |
| Cost is per acre and posted through the ledger | `release_beneficials` | `beneficials.ts#releaseBeneficials` → `postLedgerEntry` (crop_protection/cash), cash from `accountBalanceCents` | source-verified | Pass |
| Target-pest / crop compatibility gate fails closed | `release_beneficials` | `beneficialTargetsCrop`, `cropRelevantPestIds` from `PEST_PROFILES` → `INCOMPATIBLE_BENEFICIAL` before charge | source-verified | Pass |
| Activation window, cap and expiry are enforced | `release_beneficials` | `isActiveBeneficialRelease`, `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6`, `untilDay = min(365, day + persistence − 1)` | source-verified | Pass |
| Optional input lot is decremented exactly once | `release_beneficials` | `beneficialInputProductId`, `consumeBeneficialLot` | source-verified | Pass |
| Suppression floors at 0.4 and reaches settlement | `release_beneficials`, harvest | `beneficialSuppression`, `MIN_SUPPRESSION`, `cropRelevantBeneficialSuppression` → `agronomy.ts#fieldPestSuppression` → `fieldPestQuality` | source-verified | Pass |
| Spray disruption of beneficials is modelled | spray completion | `crop-operations.ts#applySprayWorkOrderCore` filters releases on `insecticide-` pass | source-verified | Pass |
| Active releases are observable with days remaining | `get_observation`, `get_field_status` | `activeBeneficialReleaseView`, `beneficialExpiryAlerts` | source-verified | Pass |
| Mechanical weed work order is created with tool selection | `start_work_order operation=weed tool=weeder|hoe` | `scheduler.ts#start_work_order` → `registry-work-orders.ts#createOperationWorkOrder` → `resolvedWeedTool` | source-verified | Pass |
| Activation binds capable equipment/operator | `activate_work_order` | `activateOperationWorkOrder` re-derives `capacityResources` and capability | source-verified | Pass |
| Real seedbank mutation at completion | scheduler/Night | `crop-operations.ts#applyFieldOperationCompletion` → `mechanicalSeedbankAfter(field.weedSeedbank, efficacy)` | source-verified | Pass |
| Labour/fuel/wear and weed charge post once | Night | `weedCompletionCharges` with `weed-pass-order:<id>` tag; `withWeedOrderTags` | source-verified | Pass |

## Full trace

### 1. Exposed / schema

`release_beneficials` is `field_work` order 24.6, phase `M/A/E`, action `release_beneficials`, with fallback keys `beneficialId`/`beneficial_id`, `fieldId`/`field_id`, `lotId`/`lot_id`. `start_work_order` is `scheduler` order 10, phase `M/A/E`; its fallback includes `operation`, `tool`, `fieldId`, `passes` and equipment keys. Both pass `isAgentAdmitted`; no placeholder/shadow copy. **source-verified.**

### 2. Reachable

Beneficial releases require a planted crop whose published pest guilds include one of the beneficial's `targetPestIds`; on corn (`corn_rootworm` → `parasitic_wasp`/`lacewing`) and soybean (`soybean_aphid`/spider mite → lady beetle/lacewing/mite) this is reachable; crops with no matching profile are refused `INCOMPATIBLE_BENEFICIAL` before any charge. Cash and cap gates are disclosed by rejection codes. Weed work orders need a field and capable machinery/operator at activation. **source-verified.**

### 3. Executed / mutation

`releaseBeneficials` resolves field/profile/crop, checks active cap and optional lot, computes `ceil(acres × costCentsPerAcre)`, posts a balanced ledger entry, consumes the lot, appends only active releases to `field.beneficials`, and derives `cashCents` from the ledger. Weed orders go through `createOperationWorkOrder`, are activated by `activateOperationWorkOrder`, and are settled by `applyFieldOperationCompletion` which calls `weedToolForOrder`, `weedToolDecision`, `weedPassTimingOutcome`, `weedResistanceForOrder`, and `mechanicalSeedbankAfter`. **source-verified.**

### 4. Effective

Beneficial efficacy reaches `fieldPestQuality` via `fieldPestSuppression`/`beneficialSuppression` and is floored at `MIN_SUPPRESSION = 0.4`; an unpressured crop returns exactly 1. Mechanical weeding reduces `field.weedSeedbank` by `decision.efficacy × timing.efficacyFactor × efficacyShare`, and a rejected pass (large weeds or hoe on broadcast) instead spreads seed and adds stand damage. **source-verified.**

### 5. Observable and recoverable

`get_observation` publishes `beneficialReleases` with `daysRemaining`, `suppression` and `enablingTool: release_beneficials`; `beneficialExpiryAlerts` names the same tool. Weed resistance stamps emit `NOTICE-WEED-RESISTANCE-<order>` with `manage_sprayer clean`. Rejections (`UNKNOWN_PRODUCT`, `NO_ACTIVE_CROP`, `INCOMPATIBLE_BENEFICIAL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `INSUFFICIENT_INVENTORY`, `DUPLICATE_RELEASE`) are specific and non-destructive. **source-verified.**

### 6. Settled and durable

Beneficial ids are globally unique (`uniqueBeneficialReleaseId`) and the per-field active cap is asserted by `invariants-extra.ts#assertBeneficialState`; winter-killed records do not consume the next season's cap. Weed charges dedupe by order tag and `weedCompletionCharges` skips completed orders already in the ledger. **source-verified.**

### 7. Repeatable and economical

Re-releasing the same beneficial on the same field/day is refused (`DUPLICATE_RELEASE`); expired records are pruned on the next release; weed passes accrue resistance only on repeated same-mode passes. Costs are catalog/profile-derived, not caller labels. **source-verified.**

## Issues

None in this stage. Scope note: beneficials are unavailable on crops without a matching published pest guild, and `MIN_SUPPRESSION` is a provisional constant; both are disclosed in source/docs rather than defects in the loop. Sprayer-hygiene mechanics are out of scope per the prompt guardrails.
