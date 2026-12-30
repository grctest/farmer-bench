# Stage 02 — Housing and siting (best and worst)

## Evidence matrix

| Gate | Check | Evidence class | Source symbol | Result |
|---|---|---|---|---|
| Exposed | `HERD_HOUSING_CAPS.feedlot = 60` | source-verified | `engine/livestock-constants.ts#HERD_HOUSING_CAPS` | Pass |
| Exposed | Facility catalog: `facility_beef_confinement_barn` (is_cfo true, 600 head, au_factor 1) and `facility_beef_open_lot` (is_cfo false, 1,000 head) | source-verified | `catalog/data/animals/animals.json:231-251` | Pass |
| Reachable | Buy accepts `facilityId`, validates species match, enforces `design_head_capacity` | source-verified | `registry-livestock-sales.ts#buyLivestock` lines ~2170-2198 | Pass |
| Reachable | `create_housing` accepts `facilityId` and adopts catalog design capacity, ignoring caller capacity | source-verified | `tools/registry/housing.ts#invokeCreateHousing` lines ~292-320 | Pass |
| Reachable | Facility ids/classifications are discoverable before purchase | source-verified | no tool/observation enumerates `manure_facilities` | **Fail — FL-04** |
| Executed | Stocking density denominator is 60 head (welfare + overstock) | source-verified | `livestock-welfare.ts#herdWelfare`; `livestock-husbandry.ts#herdDiscipline` | Pass |
| Executed | Facility choice changes MMP applicability: CFO barn contributes 600 AU, open lot 0 AU; feedlot herd AU = 36 at 60 head | source-verified | `manure-management.ts#manureFacilityCapacity`; `housing-grazing.ts#auPerHeadForSpecies` | Pass |
| Effective | Over-capacity attempts are rejected (species cap 60 < facility 600/1,000, so facility design capacity never binds for feedlot) | source-verified | `buyLivestock` cap branch | Pass (facility cap structurally unreachable) |
| Observable | Density is published in welfare issues (`overstocked` at >0.85), pen condition band published only after herd exists | source-verified | `herdWelfare`; `observe-views.ts#projectHerdBlocks` | Partial |
| Effective | Pen condition (mud/wet/frozen) affects gain only once the optional predation seam is registered | source-verified | `livestock-tick.ts:926-929`; `livestock-husbandry.ts#penConditionGainFactor` | **Fail — FL-05** |
| Settled | Facility-bound housing capacity is persisted on the housing entry and survives ticks | source-verified | `housing.ts` state write; `assertHousingInvariants` | Pass |

## Trace

- Species cap: `HERD_HOUSING_CAPS` (`src/farmbench/engine/livestock-constants.ts`) is the
  duplicated buy/tick authority and equals `HERD_CAPACITY_CAPS.feedlot` (60).
- Housing structure: `create_housing` → `invokeCreateHousing` → optional
  `facilityId` lookup in `catalog.animals.manure_facilities`; capacity =
  `design_head_capacity` (600 or 1000), caller `capacityHead` ignored.
- Buy-time binding: `buyLivestock` → `requestedFacilityId` validated by
  species and `design_head_capacity`; `facilityId` stored on the herd.
- Compliance consequence: `manureManagementStatus` aggregates housing facility
  ids; `manureFacilityCapacity` returns `contributingAu = is_cfo ? 600 : 0`;
  `effectiveAnimalUnits = max(600, 36)` → `mmpApplicable` true for the CFO barn,
  false for the open lot at 60 head.
- Gain consequence: `advanceHerdForTick` calls
  `penConditionGainFactor(herd, runWx.tMinC)` for `feedlot`, multiplied into
  `effectiveDiscipline.gainMultiplier` → `finalizeHerdTick` → `avgWeightKg`.

## Key gaps

- **FL-04 (Medium)** — no pre-purchase disclosure of facility options,
  capacity, CFO class, THI or pen-condition drivers; the `buy_livestock`
  `facilityId` description calls it a "swine facility id".
- **FL-05 (Medium)** — `penConditionGainFactor` reads
  `herd.predation?.beddingConditionPct ?? 90`; absent `manage_predation
  action=register`, the band stays `clean` (factor 1) forever, so a dirty/muddy
  pen only exists after opt-in.

## Verdict

**Partially functional** — caps, facilities and CFO consequences are live, but
the best/worst pen comparison is partly hidden and the pen-condition penalty is
opt-in.
