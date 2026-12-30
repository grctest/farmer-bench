# Stage 5 — Welfare, housing, and disposal

Audit date 2026-12-28. Evidence classes: `source-verified` (no `runtime-probed`).

## Scope

`get_welfare_report`, housing/pasture tools, and `manage_predation` (`register`, `install`,
`dispose`, `hygiene`, `risk`, `status`); confinement/range effects, heat and stocking pressure,
mortality, disposal compounding, and recovery tools.

## Classification

**Partially functional** (source-verified). Welfare is a derived 0..100 index that feeds the sale
price multiplier, housing/predation have live Night callers, and dead-stock compounding is
scheduled. The principal observability defect is the bunk readout (F-03); the welfare premium is a
real derived price multiplier (never a label-only premium).

## Evidence matrix

Evidence-matrix context — seed: none (static; proposed `--seed 1`), ruleset `realism_v1`,
livestock detail `individual`, opening `standard`, horizon 365 days.
Evidence class for every row: `source-verified`.

| Gate | Public surface + exact schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbols |
|---|---|---|---|---|---|---|---|---|---|
| Welfare report | `get_welfare_report` provider schema (16 keys): `herd_id`, `buyerId`, `cursor`, `days`, `from_day`, `to_day`, `limit`, `mode`, `year_index`, `zone_id`, `guardian_herd_id`, `machine_id`, `mineralLotId`, `structure_id`, `dry_run` | `animalCareToolEntries` order 884; domain livestock; phase `*`; read-only | `invoke` → `herdWelfare` / `farmWelfare` | pure: density score, housing kind score, facility defaults, bedding, SCC, care, procedure, health | none (read) | no mutation | full `WelfareReport` incl. `band`, `meetsMinimumStandard`, `premiumMultiplier`, `issues`; `careDutyCoverage` | none | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` (`get_welfare_report`); `src/farmbench/engine/livestock-welfare.ts#herdWelfare`, `#welfareBand`, `#welfarePremiumMultiplier` |
| Welfare → price | implied by sale paths | sale tools | `sellLivestock`, `auction`, `send_to_processing`, `process_livestock` | `herdWelfare` → `welfarePremiumMultiplier`; `WELFARE_MINIMUM_STANDARD=50`, `WELFARE_PREMIUM_FLOOR=65`, `WELFARE_MAX_PREMIUM=0.08` | n/a | no state | `get_welfare_report` | multiplier applied in settlement (not a caller label) | `src/farmbench/engine/livestock-welfare.ts#welfarePremiumMultiplier`, `#WELFARE_MINIMUM_STANDARD` |
| Stocking / overstocking | consequence of herd head vs `HERD_HOUSING_CAPS.swine=100` | tick / observation | `herdWelfare` `spaceScore`; `overstockingConditionPenalty` | `overstockingConditionPenalty(densityAuHa, sustainableAuHa)` for pasture; density score in welfare; `overstockingMortalityUplift` | Night `advanceHerdForTick` | health/condition drift | `get_herd_status` alerts; `get_welfare_report` `issues` (`overstocked`) | none | `src/farmbench/engine/livestock-welfare.ts#herdWelfare`; `src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty` |
| Heat | consequence of weather + housing | tick | `heatFactorForHerd` / `heatIntakeFactor` / `thermalHealthPenalty` | intake reduction, health debit, heat notices; `livestock-tick` uses `heatIntakeFactor(runWx.tMaxC)` | Night `advanceHerdForTick` | `healthPct` | heat notice | none | `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Housing/pasture | `create_housing`, `move_herd`, `fence_check`, `rotate_pasture`, `get_housing_guide` | `housingToolEntries` orders 81.3–81.6 | `invokeCreateHousing`, `invokeMoveHerd`, `invokeFenceCheck`, `invokeRotatePasture` | capacity via `checkHousingCapacity`; `HOUSING_FULL`; fence `FENCE_DOWN`; paddock grass rotation and rest | Night `advancePaddocksNight` (grazing) | `housings`, `paddocks`, `herd.housingId` | `get_herd_status` housing/ranging; `get_housing_guide` | none on move; create may book structure | `src/farmbench/tools/registry/housing.ts`; `src/farmbench/engine/housing.ts#checkHousingCapacity`; `src/farmbench/engine/grazing.ts` |
| Predation | `manage_predation` provider schema (~399 keys incl. `action`/`verb`, `herd_id`, `control_id`, `permit`, `method`); actions `register`, `assign_guardian`, `install`, `dispose`, `risk`, `hygiene`, `status` | `predationToolEntries`; domain livestock; phase `M/A/E`; `available` when livestock present | switch → `registerPredation`, `assignGuardian`, `installPredatorControl`, `chooseDisposalMethod`/`predationRecoveryPath`, `predationRisk`, `checkBarnHygiene` | seeded `advancePredationNight` kills/injuries + death movements; `predationRisk`, `predationIntroductionMultiplier` | Night `advancePredationNight` (and `advanceHerdForTick` fox raid for range herds) | `extendedSystems.predation`; deaths as `death` movements (feed disposal clock) | `predationAlerts`, `predationRiskBand`, `predationProtectionEffect`, `predationRecoveryPath` | controls cost cash (`PREDATOR_CONTROLS`), disposition method prices later | `src/farmbench/tools/registry/predation.ts#predationToolEntries`; `src/farmbench/engine/predation.ts#advancePredationNight`, `#predationRisk`, `#installPredatorControl` |
| Mortality | consequence of Night tick | tick | `settleMortality` | integer head loss + mortality debt, `livestockWriteOffEntries`/`removeHeadAndValue` | Night `advanceHerdForTick` → `settleMortality` | `herd.head`, `valueCents`, `movements` (death) | `get_herd_status` head; `death` movements | write-off `losses`/`livestock`; NAV herd bucket via `livestockNavValueCents` | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Disposal compounding | consequence of undisposed deadstock | tick | `advanceDisposalCompounding` | `DISPOSAL_COMPOUND_DEADLINE_DAYS=2`, `disposalCompoundCharge(daysLate)` (`base 1500c`, growth 1.5×, cap 30000c, outbreak +0.03/late-day, cap 0.25), now-keyed postings | Night `finance-system.ts` → `disposalCompoundingNight` → `advanceDisposalCompounding` | `extendedSystems.disposalCompoundedMovementIds` (cap 512), `disposalCompoundingPreview`; `assertDisposal` invariants | `get_herd_status` `disposalCompoundingPreview`; `DISPOSAL_COMPOUND` notice | debit `repairs` (or `losses`) / credit `cash`, once per death movement | `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge`, `#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `#advanceDisposalCompounding`; `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight` |
| Recovery path | `manage_predation action=dispose`/`hygiene`, `husbandry_task action=dispose`, `buy_livestock` restock | as above | `predationRecoveryPath` (steps; `freeRestock:false`) | disposal clears death pressure, hygiene restores bedding and re-rolls pests | Night | `predation` seam, `care` ledger | `predationRecoveryPath` in observation | disposal/hygiene cost postings | `src/farmbench/engine/predation.ts#predationRecoveryPath`; `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` |

## Trace detail

- **Welfare is derived, never stored.** `herdWelfare` computes a 0..100 index from density
  (`HERD_HOUSING_CAPS['swine']=100`), housing kind (`HOUSING_GUIDE_MATRIX`, range 20 vs confined
  12), facility defaults (`housingFacilityDefaults('confinement')`, e.g. 30 cm/head bunk),
  bedding, SCC, care ledger, procedures, health and a new `WELFARE_MINIMUM_STANDARD` floor of 50.
  `welfarePremiumMultiplier` returns ≤1 below 50, then a straight premium up to 8% at score 100.
  This is a real sale-price channel, not a label.
- **Bunk readout is wrong for an unfed herd.** `get_herd_status` (foundation.ts) calls
  `assessBunkSpace(herd.speciesId, herd.head, herd.feedLot?.bunkCmPerHead ?? 0)`. With no feed
  seam, `0` cm/head returns `BUNK_CROWDED` and `intakeDiscount: 0.35`, while `herdWelfare` and the
  Night `herdDiscipline` use the 30 cm confinement default and apply no penalty. See F-03.
- **Confinement vs range.** A `range` herd is more exposed: `applyFoxRaid` in the Night tick has a
  fox-raid take share (confined safe; proofing/predator controls hold). Range also affects the
  `herdWelfare` housing score (`housingScore` 20 for range vs 12 confined). Predation controls
  (`electric_fence`, `night_penning`, `lighting`, `trap`+`permit`, or a guardian dog via
  `assign_guardian`) are priced and reduce `predationRisk`.
- **Disposal compounding is live.** `disposalCompoundingNight` runs inside
  `createFinanceSystem` Night order (after community complaints and financial lifecycles).
  `advanceDisposalCompounding` is gated by `enableDisposalCompounding !== false` (default on) and
  keys each death movement (`HW-<herdId>-<ordinal>` plus per-movement key) so re-runs are
  idempotent; `staleDisposalClock` uses `DISPOSAL_COMPOUND_DEADLINE_DAYS=2`.
- **`DISPOSAL_COMPOUND_DEADLINE_DAYS`** and `disposalCompoundCharge` are both live through
  `advanceDisposalCompounding` / `disposalCompoundingPreview`.

## Not verified

No fixed-seed dispatcher run was executed for welfare, predation, mortality or disposal
compounding.

