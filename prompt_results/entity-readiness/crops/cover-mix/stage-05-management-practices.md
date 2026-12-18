# Stage 5 — Management practices: best and worst

**Result: partially functional** (the three seams are real handlers and mutate
state, but the interseed seam grants full biomass at planting and its termination
skips the service/weed effects).

## Evidence matrix

| Claim | Exact source symbol / file | Class |
|---|---|---|
| `plant_intercrop` real handler, registered once | `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries` (order 151); `src/farmbench/engine/intercropping.ts#plantIntercrop` | source-verified |
| `graze_cover_crop` real handler, livestock-gated | `intercroppingToolEntries` (order 152, `available: state.livestock.length > 0`); `src/farmbench/engine/intercropping.ts#grazeCoverCrop` | source-verified |
| `terminate_intercrop` real handler with work-order enabling | `intercroppingToolEntries` (order 153, `ENABLING_TOOL_REQUIRED` → `terminate_crop`/`start_work_order`); `src/farmbench/engine/intercropping.ts#terminateIntercrop` | source-verified |
| `get_intercrop_status` read tool | `intercroppingToolEntries` (order 154) | source-verified |
| Intercrop competition 0.6 first 60 days, then 1 | `src/farmbench/engine/intercropping.ts#intercropFactor` | source-verified |
| Min termination age 30 days; graze floor 800 kg/ha; forage 25 kg/head-day; manure 12 kg/head-day; 8-record cap; paddock rest | `src/farmbench/engine/intercropping.ts#INTERCROP_MIN_TERMINATION_AGE_DAYS`, `#MIN_COVER_FORAGE_KG_HA`, `#FORAGE_KG_PER_HEAD_DAY`, `#MANURE_KG_PER_HEAD_DAY`, `#MAX_GRAZING_RECORDS`; `src/farmbench/engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED` | source-verified |
| Whole-field interseed via `plant_field(interseed: true)` allowed only for cover_mix | `src/farmbench/tools/registry-work-order-planting.ts` lines 728–743 | source-verified |
| Residue left on surface on termination | `src/farmbench/engine/intercropping.ts#terminateIntercrop` (`residueKgHa += 0.6 × biomass`); `src/farmbench/engine/crop-operations.ts#applyCoverTermination` | source-verified |
| Till on a cover/field residue and no-till conflict | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS` | source-verified |

## Complete trace

- **Exposed:** four intercropping tools, one registration each, `field_work`
  domain, `phase: 'M/A/E'` (status `*`), provider-visible; registry asserts unique
  names and no placeholder (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`).
- **Reachable:** `plant_intercrop` requires cash ≥ `acres × 4,600¢` and an unoccupied
  intercrop seam; `graze_cover_crop` requires livestock, a ruminant herd with head,
  a standing cover/companion, ≥800 kg/ha forage, paddock rest and cash for the
  grazing labour; `terminate_intercrop` requires an active companion (or a bound
  `terminate_cover` machine work order) and ≥30 days age.
- **Executed:** each handler mutates persisted state — `plantIntercrop` writes
  `field.intercrop`, `forageKgHa` and posts a seed debit; `grazeCoverCrop` writes
  soil N from manure, herd feed/manure reserves, a capped grazing record and a
  labour debit; `terminateIntercrop` writes soil N, residue, zeroed forage and a
  termination stamp. Blocked work is refused with specific codes and enabling
  tools rather than paid-and-forgotten.
- **Scheduler/Night:** `terminate_cover` work orders are completed by
  `src/farmbench/engine/scheduler/index.ts` → `applyFieldOperationCompletion`,
  which calls `applyCoverTermination` and then (for a companion) `terminateIntercrop`
  (lines 1621–1639). `manage_forage` work orders complete via `applyForageWorkOrderCompletion`.
- **Effective/Observable:** `intercropFactor` gives only a 60-day establishment
  penalty; `intercropAlerts` surfaces standing covers, graze-floor and no-herd
  blockers with enabling tools.
- **Settled/durable:** intercrop/graze records persist across ticks and years
  (`plantedYearIndex`, grazing `yearIndex/day`); termination stamps persist.

## Findings

- **CM-02 (High):** `terminateIntercrop` banks a flat 43 kg/ha N and residue but
  posts **no 5,000¢/ac service credit** and applies **no weed-seedbank reduction**;
  the persona's advertised interseed loop therefore cannot earn its ecological
  service through the intercrop tool. Fix in `findings-and-fixes.md`.
- **CM-05 (Medium):** `plantIntercrop` sets `forageKgHa` to the full
  `COVER_MIX_FULL_BIOMASS_KG_HA` (6,178 kg/ha) **at planting**; unlike the
  whole-field stand (which agronomy overwrites daily with GDD-driven biomass,
  `src/farmbench/engine/agronomy.ts` lines 2057–2065), the companion's biomass never
  grows. An agent can graze or terminate a 30-day-old intercrop and bank a
  full-biomass credit, so "graze before enough biomass exists" is not enforced on
  this path.
- Worst-practice note: skipping termination leaves an `intercropAlerts` standing
  cover with `terminate_intercrop` as enabling tool; it does not silently become a
  weed penalty, but it is recoverable rather than destructive.
