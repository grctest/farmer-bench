# Stage 2 — Housing and siting, best and worst

**Stage verdict: Partially functional.** Best (coop + range) and worst (overcrowd, denied range, predation, stale bedding) states are real persisted state with real penalties, but the advertised **1.12 egg premium is not reachable in live play** (LH-01), the cap can be bypassed with a coop (LH-03), and the layer stale-bedding health debit is suppressed when feed/water are present (LH-08). Evidence class: `source-verified`; no runtime re-probe.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Housing kinds include `freerange`/`confinement`; matrix publishes 1.12 vs 1.00 | source-verified | `engine/housing.ts:24-41, 171-268`, `eggPremiumMultiplierFor:282` | pass as published constants |
| Live sale consumes the 1.12 premium | source-verified | consumers of `eggPremiumMultiplierFor`: only `engine/grazing.ts:100, 803, 921` (test fixture); live sale `registry-livestock-sales.ts:745-751` | **fail (LH-01)** |
| `HERD_HOUSING_CAPS` enforced by a live caller | source-verified | `livestock-tick.ts:747-750`; `livestock-welfare.ts:93`; `poultry.ts:287`; `placeChicks:299` | pass (penalty/gate, not buy cap) |
| Range health bonus, fox raids, confinement outbreak mortality | source-verified | `livestock-tick.ts:570-577 (applyFoxRaid), 793-796 (rangeBonus), 751-764 (disease)`; `housing.ts:172-219` | pass |
| Stocking density / facility headroom observable | source-verified | `observe-views.ts:1564-1733, 1950-1981`; `tools/registry/housing.ts:268-287` | pass |
| Premium/risk visible before placing birds | source-verified | `get_herd_guide` `housing.ts:111-122`; `manage_poultry` housing hint `poultry.ts:538-548` | partial (tool, not observation) |
| Bedding older than 7 days feeds health/welfare penalty | source-verified | `care.ts:248-251`; `carePenalty` gate `livestock-tick.ts:427-445`; `livestock-husbandry.ts:556-598`; `livestock-welfare.ts:141-149` | **partial (LH-08)** |

## Public tool / action and exact schema

- `create_housing` — `housing` domain, `housingId`/`id`, `kind` (enum includes `freerange`, `confinement`), `capacityHead`/`capacity` (positive safe integer), `condition` (0–100), optional `areaAcres`, `beddingKind`, `ventilation`, `predatorProofed` (`tools/registry/housing.ts:124-207, 688`).
- `buy_livestock` with `housing: 'range' | 'confined'` and optional `housingId` (`tools/livestock/livestock.ts:30-32`).
- `get_herd_guide` — read-only housing matrix (`tools/registry/housing.ts:676-680`).
- `manage_livestock action:shelter` (`shelterKind: open|windbreak|shelter|barn`) and `action:microclimate` (`brooderTempC`, `creepZoneWarmed`, `predatorProofed`) (`tools/livestock/livestock.ts:17`).
- `manage_predation` (`register`, `install`, `barn_hygiene`, `disposal`) — `tools/registry/predation.ts:26`.
- `husbandry_task task=bedding` — `care.ts:63-69`, `tools/registry/animal-care.ts:219-226`.

## Registration / availability predicate

`create_housing` and `get_herd_guide` are always registered (`TOOL_REGISTRY` dedupe at `registry.ts:432-441`). `manage_livestock`/`husbandry_task`/`manage_predation` require `state.livestock.length > 0` or the livestock domain (`registry.ts:498-517`; `animal-care.ts:223-224`). `manage_poultry place` is schema-gated on `herdId`+`batchId` and calls `placeChicks`, which rechecks housing (`tools/registry/poultry.ts:134-149`, `poultry.ts:287-301`).

## Handler

`invokeCreateHousing` validates the housing and appends it (`housing.ts:124-206`). `buyLivestock` resolves `housing` and optional `housingId`, then checks facility capacity or (only without a facility) species cap (`registry-livestock-sales.ts:1140-1191`). `placeChicks` uses `checkHousingCapacity(housing, assigned, batch.hatched)` or the species cap fallback and returns `HOUSING_FULL` with `enablingTool: create_housing` (`poultry.ts:287-301`).

## Engine mutation

Herds carry `housing: 'confined'|'range'` and optional `housingId` (`registry-livestock-sales.ts:1312-1313`). The tick's `applyFoxRaid` removes head on `fox_raid` event nights for ranging, non-proofed flocks (`livestock-tick.ts:570-578`); `herdDiscipline` applies confined outbreak mortality and range health bonus (`livestock-husbandry.ts:172-199, 286-304`, `livestock-tick.ts:793-796`); density over 85% of cap costs condition/lives (`livestock-tick.ts:744-750`, `1031-1049`).

## Scheduler / Night caller

`createLivestockSystem` runs every phase tick (`engine/tick.ts:26-43`, `livestock.ts:332-340`); `advancePredationNight` runs at Night in `runNightDomainPasses` (`labor-system.ts:583-613, 600`) and consumes `predationRisk` (`predation.ts:264-315, 492+`). Bedding inventory is drawn once per tick (`livestock.ts:376-466`).

## Persisted state + invariants

`HousingState` (id, kind, `capacityHead`, `areaAcres`, `beddingKind`, `predatorProofed`, `condition`), `HerdState.housingId`, `herd.care.lastBeddingDay`, `herd.predation` seam. `validateHousingState` and `assertHousingInvariants` reject duplicate ids, bad capacity/condition, unknown herd housing references and over-occupancy (`housing.ts:294-341, 558-611`); `assertStateInvariants` calls them each tick (`invariants.ts:116-118`).

## Observation / alert

`get_herd_guide` exposes the 1.12 matrix; `herdCare.housingHeadroom` and `due: ['bedding', ...]` expose capacity/bedding (`observe-views.ts:1950-1981`); `predationAlerts` and `poultryAlerts` reach `buildObservation` (`observe-views.ts:2153-2155`, `predation.ts:628`, `poultry.ts:523`). `beddingDry` in the herd view uses **≤2 days** (`observe-views.ts:1659-1661`) while husbandry/welfare staling is **>7 days** (`livestock-husbandry.ts:520`, `livestock-welfare.ts:144`) — LH-15.

## Ledger / NAV settlement

Range costs: feed multiplier 1.08 and fox losses vs confined ventilation cost 2¢/head/day (`housing.ts:172-219`); these change egg output and herd value, hence NAV (`scoring.ts:452-473`). No egg premium is posted to cash, so the range advantage at settlement arrives only through the capped welfare multiplier (≤1.08, `livestock-welfare.ts:69-85`), not 1.12.

## Exact source symbols

`housing.ts#HOUSING_GUIDE_MATRIX:171`, `#eggPremiumMultiplierFor:282`, `#checkHousingCapacity:494`, `#assertHousingInvariants:558`; `grazing.ts#RANGE_EGG_PREMIUM_PCT:100`, `#runHousingPairFixture:803`; `livestock-tick.ts#advanceHerdForTick:536`; `livestock-husbandry.ts#herdDiscipline:154`, `#winterBeddingShortfall:581`; `predation.ts#predationRisk:264`, `#advancePredationNight:492`; `tools/registry/housing.ts#invokeCreateHousing:124`, `#invokeHerdGuide:111`.

## Gaps

- **LH-01 (High)** — described above; see `findings-and-fixes.md` for fix and regressions.
- **LH-03 (High)** — coop-named purchase skips the species cap.
- **LH-08 (Medium)** — `carePenalty` only applies when `!herdHasTickReserves` (`livestock-tick.ts:427-430`, helper `:321-333`), so a fed flock's stale bedding never cuts health/egg output; `winterBeddingShortfall` excludes layers entirely (`livestock-husbandry.ts:556-563`). The welfare score still carries the penalty (`livestock-welfare.ts:141-149`), so the observable price effect exists but the production penalty does not.
- **LH-15 (Low)** — `beddingDry` readiness threshold mismatch.
