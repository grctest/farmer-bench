# Stage 2 — Placement

**Strategy question:** do `rentedHivesForField` and the placement factor attribute real
colonies to the orchard block, with a caller hive count unable to inflate the effect?

**Stage verdict: PARTIAL.** The engine primitives are live, state-derived and inflation-safe,
but they attribute hives to a field only through an `apiarySeam` plus an annual flowering
`cropStand`. A dedicated orchard block has no `cropStand`, so placed/rented colonies earn no
orchard pollination service. Finding F106-03 (Critical) and F106-04 (High) own the gap;
the placement mechanic itself is **source-verified** and correct.

## Evidence matrix

| Claim | Source symbol (current) | Class | Result |
| --- | --- | --- | --- |
| Rented colonies are credited to one field, not the farm-wide honey pool | `src/farmbench/engine/bees.ts#rentedHivesForField` (`:803-829`) | source-verified | Pass — intersects accepted-contract colony ids, live population, seam fieldId, then weights by health × placementFactor |
| Farm-wide effective hives exclude reserved colonies | `bees.ts#effectiveHives` (`:781-795`), `#activePollinationContractColonyIds` (`:749-765`) | source-verified | Pass — excluded set from accepted contracts inside the year/day window |
| Placement factor is state-derived, not caller-declared | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace` (`:197-205`, `:260-291`) | source-verified | Pass — `apiaryPlacementFactor(site, catalog factor) × geographyForageFactor`, rounded; geography caller keys echoed in `ignoredArgs` (`:191-196`, `:281-283`) |
| Caller hive count cannot inflate the effect | `registry-apiary-contracts.ts#manageApiaryContracts` `accept_contract` (`:414-451`) + `bees.ts#rentedHivesForField` (`:818-828`) | source-verified | Pass — `hiveCount` capped by `offer.maxHives` (living, unreserved colonies); credited total comes only from `state.apiary`, never from the argument |
| Seams reach the orchard block | `registry-apiary-contracts.ts:507-519`; `registry-livestock-bees-actions.ts:218-225`; `apiary-upkeep#upsertApiarySeam` | source-verified | **Fail** — contract seams are written only for field-timed offers; the block never gets one; a placement briefing can write a seam but the block still has no consumer |
| Drift exposure is priced, not merely displayed | `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement` (`:866-873`); `src/farmbench/engine/observe-views.ts:4356-4371`; `src/farmbench/tools/registry/foundation.ts:888` | source-verified | Partial — live only in observation readouts (`ApiaryDriftGeometryReadout`); no settlement caller consumes it |
| Water haul cost is a live priced action | `bees.ts#WATER_HAUL_CENTS_PER_L` (`:97`), `#colonyWaterHaulCostCents` (`:159-163`); `registry-livestock-bees-actions.ts:473`, `:557` | source-verified | Pass — wired into the `water` bee action and returned as `waterHaulCostCents` |

## Complete trace

- **Public tool / action and schema:** `manage_bees` (`apiary.ts:42-54`) with `action` values
  `place`, `brief`, `water`, `establish`, `feed`, etc.; `site` ∈ `yard | near_bloom |
  spray_adjacent`, `colonyId`, `fieldId`, `standPlanId`, `distanceKm`, `nightMove`,
  `waterCheckPassed` admitted by `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1199-1274`).
  No separate placement tool; a single registry entry (no shadow).
- **Registration and availability predicate:** same as Stage 1 — `TOOL_REGISTRY`
  (`registry.ts:844-905`), `providerVisibleTools` (`:968-970`), `availableToolsForState`
  (`:1053-1088`), phase `M/A/E`. `manage_bees` is not prerequisite-gated, so an agent can
  establish and place colonies from the opening (`scenario.ts:790`, `apiary: []`).
- **Handler:** `manageBeesPlace` (`registry-livestock-bees-actions.ts:91-293`) validates the
  worker/labour block (`:97-98`), one-time placement (`:107-113`), site enum (`:114-123`),
  hive briefing and `requireStandPlan` (`:126-134`), move-plan stress and cost (`:138-169`),
  then writes placement/seam and optional ledger cost (`:206-271`). `manageBees` is wrapped by
  `withApiaryChoreCount` against `APIARY_CHORE_PHASE_CAP = 8` (doc: `tool-plumbing.md:33`).
- **Engine mutation:** the apiary entry gains `placement`, `placementFactor`,
  `placementConfigured`, `geographyBasis` and a health debit from move stress (`:207-217`);
  a seam is upserted when a briefing or move-plan forage target exists (`:218-225`);
  `moveCost` posts `debit professional_fees / credit cash` (`:235-254`). Water action charges
  `colonyWaterHaulCostCents` (`:473`, `:557`) using `WATER_HAUL_CENTS_PER_L = 2`.
- **Scheduler / Night caller:** placement is synchronous (no work order); the colony's daily
  health/mite/winter tick runs in `bees.ts#createApiarySystem` (Night). Pollination service is
  consumed at the agronomy flowering tick (`agronomy.ts:1393-1412`) and at harvest completion
  (`crop-completion-harvest.ts#harvestPollinationValueFactor`, `:225-249`).
- **Persisted state and invariants:** `state.apiary[].placementFactor`,
  `state.apiarySeams`, `state.hiveMovePlans`; `allocateColonyId`/`withColonyHighWater`
  (`apiary-gates.ts:55-80`) keep ids unique after losses. `assertApiaryContracts`
  (`invariants-livestock.ts:763-842`) checks contract/seam consistency.
- **Observation / alert / recovery:** `get_apiary_quality` (foundation group) projects siting,
  forage, bloom, mite, water and drift geometry; `ApiaryDriftGeometryReadout` names
  `manage_bees` as its enabling tool (`observe-views.ts:4362-4371`). `STAND_PLAN_REQUIRED`
  (`registry-apiary-upkeep.ts#requireStandPlan`) blocks reserved colonies lacking a plan;
  `withHiveMoveStressNotice` reports unplanned-move health loss.
- **Ledger / NAV settlement:** placement itself posts no NAV change beyond the move cost and
  the colony's health-discounted `valueCents`; `computeNav` sums `state.apiary` once
  (`scoring.ts:805-808`). Pollination has no direct cash posting — its effect is through the
  harvest lot value.
- **Why the orchard gets nothing:** `manageBeesPlace` derives `bloomCropId` from
  `field.cropStand?.cropId` (`:181-182`), so a block field is not a "bloom field" for
  `geographyForageFactor`. `rentedHivesForField` (`:815-826`) can only credit a colony whose
  seam fieldId equals the requested field; the contract path never writes such a seam for a
  block (Stage 1). Even if an agent writes a seam manually via a briefing, the flowering tick
  (`agronomy.ts:1402`) and harvest helper (`crop-completion-harvest.ts:217-249`) call
  `canonicalPollinationFactor` only for a `cropStand` in stage `flowering`; a pure block has
  none, so the computed hive count is unused. `apple`'s `CROP_POLLINATION` entry
  (`bees.ts:623`) has no live settlement caller.
- **Repeatability / economy:** placement idempotence is enforced (`placementConfigured`), so
  a second placement is refused with `VALIDATION_ERROR`; the water-haul and move-cost charges
  are once per action. Runtime repeatability was not probed.

## Gate classification

| Gate | Status | Note |
| --- | --- | --- |
| Exposed | Pass | Single `manage_bees` entry; args/aliases admitted |
| Reachable | Pass for apiary, **Fail for orchard service** | Colonies can be established and placed, but the block cannot receive the service |
| Executed | Pass | Handler, chore cap, ledger and seam writes are live |
| Effective | **Fail for orchard** | No `cropStand` on a block → no pollination consumer |
| Observable / recoverable | Pass | Drift/forage/plan readouts and specific refusal codes |
| Settled / durable | Pass | Colony basis and once-per-action charges |
| Repeatable / economical | **Fail** | No fruit output on the block; runtime not probed |

**Finding owners:** F106-03, F106-04.
