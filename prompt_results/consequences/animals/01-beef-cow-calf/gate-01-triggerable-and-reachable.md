# Gate 1 - Triggerable and reachable

Verdict: **PARTIAL.** Every neglect, overcrowding, contamination, weather-exposure and disease
omission audited here is reachable from a public tool or the Night tick once a beef herd exists.
The exceptions are the weaning/calf-product outlet (age gate reads dam age), shared-water contact
(no caller), and disease mitigation below the baseline hazard (floored at 1).

## Trace tuple - `beef_cow_calf`

| Element | Evidence |
|---|---|
| Public tool/action and schema | `buy_livestock` (`species` union includes `beef_cow_calf`, `head`, `housing`, `housingId`, `daysBred`); `manage_livestock` (31 advertised actions incl. `feed`, `water`, `sell`, `treat`, `colostrum`, `breed`, `assist_birth`, `pregnancy_check`, `call_vet`, `parturition`, `shelter`, `microclimate`, `minerals`, `remove_manure`, `clean_incident`, `remediate_pen`, `depopulate`, `movement`, `report_disease`, `standstill_status`); `husbandry_task`; `manage_water`; `quarantine_herd`; `cull_livestock`; `process_livestock`; `sell_product`; `send_to_processing`; `issue_vet_script`; `euthanize_livestock`; `rehome_livestock`; `dip_footbath`; `manage_predation`; `manage_herd_work`; `schedule_health_programme`/`run_herd_diagnostic`/`get_herd_health_status`; `move_herd`/`graze_paddock`/`rotate_pasture`/`check_rotation`/`fence_check`/`establish_paddock`/`assign_pasture`/`heat_paddock_water`; `get_herd_status` [source-verified: `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, `src/farmbench/tools/registry/housing.ts#housingToolEntries`, `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`, `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`] |
| Registration / availability predicate | `buy_livestock` has no state predicate (M/A/E). `manage_livestock`, `manage_water`, `quarantine_herd`, `husbandry_task`, `cull_livestock`, `process_livestock`, health-programme tools require `state.livestock.length > 0` and `hasDomain(state,'livestock')`; a bought beef herd satisfies both (`src/farmbench/engine/active-domains.ts#hasDomain`). `sell_product`/`send_to_processing` are in `LIVESTOCK_ONLY_TOOLS` (`src/farmbench/tools/registry.ts#availableToolsForState`) [source-verified] |
| Handler | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`; `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` -> `LIVESTOCK_ACTION_HANDLERS`, `manageLivestockFollowups`, `manageLivestockHusbandry`, `manageLivestockDepth`; `src/farmbench/tools/registry/housing.ts#invokeRotatePasture`/`#invokeGrazePaddock` [source-verified] |
| Engine mutation | Buy: herd row plus purchase movement, starter feed/water, `valueCents = costCents` (`buyLivestock`). Daily: `src/farmbench/engine/livestock.ts#createLivestockSystem` -> `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` -> `#updateLivestock` -> `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` [source-verified] |
| Scheduler/Night caller | `createStandardSystems` always includes the livestock system when the animals catalog is supplied (`src/farmbench/engine/systems.ts#createStandardSystems`); the Night pass runs `advanceHerdForTick` every phase (night gating inside), then `createFinanceSystem` runs `disposalCompoundingNight` (`src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight`) [source-verified] |
| Persisted state | `HerdState` (`src/farmbench/engine/state/herd-state.ts#HerdState`): head, valueCents, reserves, healthPct, conditionScore, disease/quarantine, breeding, treatments, colostrum, care ledger, movements, genetics; `extendedSystems.disposalCompoundedMovementIds`; paddocks/fields [source-verified] |
| Observation/alert | `get_herd_status` (`src/farmbench/tools/registry/foundation.ts`) publishes reserves, care, colostrum, minerals, withdrawal, standstill, disposal preview, dystocia risk, housing/bunk; observation alerts fan in `reserveAlerts` (`src/farmbench/engine/observe-alerts.ts`), `herdHealthAlerts`/`predationAlerts`/`herdWorkAlerts` (`src/farmbench/engine/observe-views.ts`) [source-verified] |
| Recovery action | feed/water/thaw/test/treat/repair; bedding/clean/pen_cleaning; barn hygiene; vet call; colostrum; drench; treatment; assisted birth; disposal; pen remediation; incident cleanup; quarantine [source-verified] |
| Buyer/disposal gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` and `#LIVESTOCK_SALE_GATE_CODES`; `lotFoodSafetyBlock`; `liveHeadSaleGateBlock`; `manage_predation action=dispose` -> `chooseDisposalMethod` [source-verified] |
| Ledger/NAV settlement | `removeHeadAndValue` -> `livestockSaleBookValueEntries` / `livestockWriteOffEntries`; `postLedgerEntry`; NAV via `computeNav`/`forcedLiquidationNav` (`src/farmbench/engine/scoring.ts`) [source-verified] |
| Evidence class | Source-verified; no runtime probe |

Generated herd id: `buy_livestock` allocates `createId('herd', highWater)` where `highWater` is
`max(next sequence in live livestock + genetics, extendedSystems.herdIdHighWater) + 1`
(`registry-livestock-sales.ts#allocateHerdId`). On the opening farm (`H-001` only) the next
generated id is the next free `H-<n>` sequence; the exact id must be read from state after the
purchase and is not asserted here [source-verified].

## Required upkeep matrix

| Upkeep | Verdict and evidence |
|---|---|
| Feed/water reserves by id order; hunger/thirst tiers read persisted reserve truth | **Supported.** `allocateProportionalShares` shares by need (id only for deterministic order), `hungerTierForShare`/`thirstTierForShare` are pure over the shares, `waterFreezeFraction` reads temperature plus the persisted `heated` flag, `reserveAlerts` reads persisted reserve/value/quality. The live tick's `herdSufficiency` computes sufficiency from reserve + pasture, not caller labels. Per-head `rollupCohortsHungerThirst` runs in `createLivestockSystem` and raises `HERD_HUNGER_THIRST` [source-verified: `livestock-reserves.ts`, `livestock-tick-helpers.ts#herdSufficiency`, `livestock.ts`] |
| Rotate/rest pasture; keep stocking under caps; price the overwrite | **Partial.** `checkRotation` enforces 21-day rest, fence and frozen water; `advancePaddocksNight` regrows and decays parasites (`PARASITE_DECAY_PER_REST_DAY` 0.95); `overstockingConditionPenalty`/`overstockingMortalityUplift` price density; `HERD_HOUSING_CAPS.beef_cow_calf = 40` cannot be raised by a tool argument. Gap: the daily `pastureIntake` tick eats every assigned pasture field regardless of `herd.paddockId`, so the rotation location gate is not the feed authority (FB-19) [source-verified] |
| Clean bedding/quarters through care-ledger stamps; hygiene/disease introduction coupling | **Supported.** `recordCareTask` writes bedding/clean stamps; `penCleaningDueDays`/`daysSinceBedding` age them; stale bedding feeds `beddingStalenessPenaltyPerDay`, `winterBeddingShortfall`, `ammoniaPpmForHerd` and `predationIntroductionMultiplier`. `applyPenRemediation` restores bedding to 95 for 3,500c [source-verified] |
| Vaccination, pregnancy, lameness, FEC through `HEALTH_TASKS`; coverage feeds `healthCoverageRiskFactor`; cold chain | **Partial.** `programmeCoveragePct` (per herd) is the live `coveragePct` in `advanceHerdDisease`, and `healthCoverageRiskFactor` halves risk at full coverage; vaccination writes real records only when `vaccineEfficacy` passes the cold-chain roll; fridge excursions warm via `advanceHerdWorkNight`. Gap: `preg_check`, `lameness_score`, `fec` (and `scc` on non-dairy) only record a noisy number with no downstream state effect (FB-11) [source-verified] |
| Dystocia assistance, colostrum, mineral balance, routine procedures, vet-script gating, disposal clocks as paid alternatives | **Partial.** `dystociaAtCalving` loses the calf/damages the dam at natural calving; `assist_birth` (jack/vet/section fees) can save it; `giveColostrum` is window-bound; minerals balance flags; `ROUTINE_PROCEDURES` charge and can complicate; disposal renders pays. Gaps: `parturition` bypasses dystocia for free (FB-10); `treat` restricted-product script is a caller string (FB-03) [source-verified] |

## Mandatory failure matrix

| Failure class | Attempt and verdict |
|---|---|
| Starvation / breakdown of care | Omit feed/water across ticks: `updateLivestock` consumes reserves, `starved` health -2.5/tick, `dailyMortality` adds 0.02 (feed) + 0.035 (water), `settleMortality` converts to integer head loss with debt, notices `CARE_OVERDUE`, `HERD_ATTRITION`, `STOCK_WATER_FROZEN`. **Reachable** [source-verified] |
| Misuse | Overstock pasture: `overstockingConditionPenalty` feeds `grazingPenalty` and `grazingMortality`; force grazing below residual: `grazePaddock` overgrazes -> ceiling -10%, parasite +0.05/day; skip rest: `checkRotation` refuses; over-dose copper: cattle `mineral-mix` is not the sheep poison path (copper poisoning is sheep-only), so for beef the trace is mineral deficiency/withdrawal, not copper death; restricted product without a real script is **not** enforced (FB-03) [source-verified] |
| Wrong configuration | Buy above `HERD_CAPACITY_CAPS` (40) -> `HOUSING_CAP_EXCEEDED`; sub-minimum 6 head -> `BATCH_BELOW_MINIMUM`; no registration seam is needed for beef; wrong animal ids -> `ANIMAL_NOT_FOUND`; caller health/condition/grade labels are ignored/echoed on the sale paths [source-verified] |
| Contamination | Feed a hazardous/moldy lot: `feedLivestock` refuses moldy assay unless `allowHazard`, stamps `feedLot`/`feedQuality`, Night applies `feedHazardHealthFactor` and `hazardMortality`; material-vector marker blocks the sale gate. But the Night-detected marker never materializes a farm-level episode (FB-20) [source-verified] |
| Fire | `seedHerdIncidentsFromEvents` seeds a persisted fire incident on exposed herds (0.4 draw), `advanceHerdIncidentsNight` debits health/condition/feed nightly, `clean_incident` is paid recovery. **Reachable** [source-verified] |
| Spill | Same incident seam for `chemical_spill`; `clean_incident` charges per point; `consumeHerdIncidentTick` keeps bounded residual history. Manure accrual alone is not treated as a spill [source-verified] |
| Structural | Broken paddock fence -> `FENCE_DOWN` on move/rotate/gate; `fence_check repair:true` pays `FENCE_REPAIR_COST_CENTS`; housing overflow -> `HOUSING_FULL`; failed water system -> `waterSystemStatus` / `STOCK_WATER_PUMP_FAILED` notices and `repair` path [source-verified] |
| Safety | Operator skill gates (`routineOperatorSkill`, `stockOperatorQualified`, `assessTreatmentPrecision`), dystocia assist method, chore-hour capacity and `INSUFFICIENT_FUNDS` are enforced; a caller `skill` is echoed as ignored (`assist_birth`). Restricted-product script is the one weak leg (FB-03) [source-verified] |

## Reachability refutations

- The `wean` action is not reachable for a normally bought beef herd: `weanFollowup` reads
  `herd.daysSinceBirth ?? 0`, which `buy_livestock` leaves undefined for beef and the Night calving
  path never resets; the age gate is 180 days (FB-06). The `beef-calf` *product* outlet remains
  reachable through `process_livestock`, which falls back to `ageFromWeightDays(avgWeightKg)`.
- Shared-water within-herd contact: `advanceHerdDisease` accepts `sharedWater` but no live caller
  passes it (FB-21).
- Disease mitigation below the baseline hazard: `advanceHerdDisease` applies
  `Math.max(1, introductionMultiplier)`, so render/compost/hygiene factors below 1 are discarded (FB-16).
