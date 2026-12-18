# Stage 1 - Orientation

**Run identity:** seed `1` · realism_v1 · standard opening · 365 days · source-only.
**Stage verdict:** Partially functional.

The persona can discover the pond enterprise before construction, but not from every read the prompt names. `get_fish_pond_status` is the pond catalogue (empty list plus published economics), `get_field_status` carries a per-field aquaculture block, `get_lifecycle_duties` includes the separate aquaculture season chain, and `get_profit_levers` publishes a pond lever. `get_enterprise_status` omits aquaculture entirely, and the `get_field_status` siting preview reports `pondBuildable: true` on the opening leased field that `build_fish_pond` refuses.

## Persona path

1. At the opening, list tools / read the observation. The pond tools are present in the M/A/E phases and the two `'*'` reads are present in every phase.
2. Call `get_fish_pond_status({})`: it returns `ponds: []` plus the published economics block (capital/acre, fingerling and feed costs, 120 growth days, 1.5 lb/fingerling, 500 cents/lb, per-acre cap, 2,000 L/acre/day, season 60..330, grade multipliers, ration options, pond actions and their costs).
3. Call `get_profit_levers({})` or `get_profit_levers({focus:'pond'})`: the `pond` lever (`Build and harvest a fish pond`, tool `build_fish_pond`, requires `cash for pond capital`) is visible at the opening because `fields.length > 0 && cash > 0`.
4. Call `get_field_status({fieldId:'F-001'})`: the field row carries `aquaculture: { pondBuildable, acresAvailable, waterLPerAcreDay, waterLPerDay, meteredWaterSources, seasonStartDay, seasonEndDay, basis }`.
5. Call `get_lifecycle_duties({chainId:'aquaculture-season'})`: the four duties (site-stock, care, harvest, sell) are published with tools, minutes and consequences, and `catalogPublished: false`.
6. Call `get_enterprise_status({})`: diversified enterprises, apiary, energy and digester rows are returned; no pond row is present even after a pond exists.

## Evidence matrix

| Gate | Public tool / action (exact schema keys) | Registration and availability | Handler → engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_fish_pond_status` - read schema narrows to generic read keys (`days,fromDay,limit,toDay,yearIndex,zone_id`); no `pondId` is needed | one entry, order 152.5, domain `livestock`, phase `*`, no `available`/`prerequisite` | `fishPondStatus(pond, clock)` per pond; returns economics | none (read) | reads `extendedSystems.aquaculture.ponds`; does not mutate | is itself the pond readout | none | `crop-animal-expansion.ts:698-735`; `animal-enterprises.ts:376-424` | source-verified |
| Exposed | `get_profit_levers` (`focus` optional) | pond lever is one row of the shared catalog | `opportunityAvailabilityReport` / `visibleProfitOpportunities` | none (read) | none | `pond` lever with `tool: build_fish_pond`, `requires: cash for pond capital` | none | `profit-opportunities.ts:319-323,614-615,875-876,1036-1060` | source-verified |
| Exposed | `get_field_status` | observe domain, phase `*` | per-field row includes `aquacultureForField` | none (read) | none | preview block or live pond status | none | `observability.ts:1199-1202`; `w3-read-tools.ts:108-132` | source-verified |
| Exposed | `get_lifecycle_duties` (`chainId` optional) | observe domain, phase `*`, readOnly | selects `[...LIFECYCLE_CHAINS, AQUACULTURE_SEASON_CHAIN]` | none (read) | none (audit rows read persisted records) | four aquaculture duties with `catalogPublished:false` | none | `w3-read-tools.ts:600-668`; `lifecycle-chains.ts:318-357` | source-verified |
| Reachable | `get_observation` | every phase | `buildObservation` / `buildObservationTail` | none (read) | reads persisted pond seams | pond array only when the aquaculture seam exists (`observe-views.ts:5380-5410`); pond grade/harvest/oxygen/disease alerts (`observe-alerts.ts:1935-...`); `POND_*` notices map to enabling tools (`observe-alerts.ts:4484-4492,4524`) | none | `observe-views.ts`, `observe-alerts.ts` | source-verified |
| Not exposed | `get_enterprise_status` | one entry, markets domain, phase `*` | `invokeE2`-style read of diversified/apiary/energy/digester | none (read) | none | **no aquaculture or pond row** | none | `diversification.ts:421-534` | source-verified |
| Misleading | `get_field_status` siting preview | same entry | `aquacultureForField` calls `fishPondFieldBuildBlock` (occupancy only) and `field.acres > 0` | none | none | `pondBuildable: true` on the leased opening field although `build_fish_pond` returns `FIELD_NOT_OWNED` | none | `w3-read-tools.ts:108-132`; `animal-enterprises.ts:317-363,1113-1122` | source-verified |

## Trace notes

- Tool admission: `TOOL_REGISTRY` (`registry.ts:844-905`), `providerVisibleTools` (`registry.ts:968-970`), `availableToolsForState` (`registry.ts:1054-1088`). None of the fish tools declares `available` or `prerequisite`, so they are admitted by phase alone; `LIVESTOCK_ONLY_TOOLS` does not contain them, so they do not need a herd.
- `get_fish_pond_status` returns all ponds; it does not accept a pond id, so an agent with several ponds must match ids from the rows themselves.
- The observation pond block is absent when `extendedSystems.aquaculture` is undefined, which is the pre-build state; `get_fish_pond_status` is the pre-build read.
- `advance_aquaculture_night` is also available in every phase, but it is a preview (see stage 4).

## Findings in this stage

- **AQ6-16 (Medium)** - the siting preview ignores parcel tenure, so `pondBuildable` disagrees with the build gate.
- **AQ6-21 (Low)** - `get_enterprise_status` has no aquaculture row (and the lat.md grade-C statement is stale; see findings).

## What is not proved

No dispatcher call was made; the reads above are established from the registry entries and handler bodies. Whether a given model would actually call the pond-specific tools instead of `get_enterprise_status` is not testable source-only.
