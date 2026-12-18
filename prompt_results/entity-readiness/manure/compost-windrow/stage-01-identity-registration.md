# Stage 1 — Identity and registration

**Verdict: Partial.** The priced storage facility is registered through one exposed tool, and the windrow is a live, bounded collection, but a windrow is **not** a `MANURE_STORAGE_KINDS` entry and is not disclosed by the MMP/waste/scouting reads. All evidence is `source-verified`; no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Three priced storage kinds only (pit/lagoon/stockpile); no compost | `manure-storage.ts#MANURE_STORAGE_KINDS` `:89-93` | source-verified |
| `MANURE_STORAGE_KINDS` has turn/cure labour? No — turn/cure constants are separate | `manure-storage.ts#COMPOST_TURN_LABOUR_HOURS` `:106`, `#COMPOST_CURE_LABOUR_HOURS` `:109` | source-verified |
| `MAX_MANURE_FACILITIES = 12`, `MAX_COMPOST_WINDROWS = 12` | `manure-storage.ts:111-112` | source-verified |
| Registration is priced, cap- and duplicate-checked | `manure-storage.ts#registerManureFacility` `:343-391` | source-verified |
| Windrow created from a stored facility, id from cumulative feedstock + active suffix | `manure-storage.ts#buildCompostPile` `:862-933` | source-verified |
| `manage_manure` is a single non-placeholder registry entry, phase M/A/E, domain field_work | `tools/registry/manure-storage.ts#manureStorageToolEntries` `:120-176`; `registry.ts#TOOL_REGISTRY` `:844-905` | source-verified |
| Windrows exposed by `manage_manure status` and observation, not by `get_mmp_status`/`get_waste_status`/`scout_field` | `manure-storage.ts:240-248`; `observe.ts:3902-3924`; `tools/registry/field-work.ts:699-737` | source-verified (CW-04) |

## Complete trace

- **Public tool/action + exact schema:** `manage_manure` (order 19.1, `domain: field_work`, `phase: 'M/A/E'`). Schema accepts `action|verb` strings and, per action, `facilityId`, `kind` (enum `['pit','lagoon','stockpile']`), `capacityKg` (number ≥1), `kg` (integer ≥1), `distanceKm` (number ≥0), `feedstockKg` (integer ≥1), `windrowId`, `fieldId`, `dry_run`. Conditional `allOf` requires `register(facilityId,kind,capacityKg)`, `haul/sell(facilityId,kg)`, `pile(facilityId,feedstockKg)`, `turn(windrowId)`, `apply(windrowId,fieldId)` (`tools/registry/manure-storage.ts:36-176`). No `compost` kind exists in the enum.
- **Registration and availability predicate:** `TOOL_REGISTRY` sorts by order and asserts unique names (`registry.ts:844-917`); `providerVisibleTools` = registry + aliases minus placeholders (`:968-970`); `availableToolsForState` filters by phase, `available`, `prerequisite`, livestock-only set (`:1054-1088`). `manage_manure` declares no `available`/`prerequisite`, so it is visible in morning/afternoon/evening regardless of whether storage exists — `status` works from an empty seam, `register` is the enabling mutation.
- **Handler:** `case 'register'` validates `kind ∈ {pit,lagoon,stockpile}` and forwards to `registerManureFacility` (`manure-storage.ts tool:185-209`); `case 'pile'` gates owner hours and calls `buildCompostPile` (`:302-327`).
- **Engine mutation:** `registerManureFacility` rejects unknown kind, non-finite/negative capacity, duplicate id, 12-facility cap and insufficient cash, then `pay(...)` debits `storage`/credits `cash` and appends `{id, kind, capacityKg, levelKg: 0, conditionPct: 100}` (`manure-storage.ts:343-391`). `buildCompostPile` draws feedstock from the herd pool and facility level, appends a `CompostWindrowRecord` with `turnCount: 0`, `finishedKg = floor(feedstockKg × 0.55)`, `lostKg` as the remainder and `labourHours: 0` (`:862-933`).
- **Scheduler/Night caller:** none at registration; facility condition is later decayed by `finance/structure-wear-night.ts#structuresWearNight` (0.5% every 30th day), called from `finance-system.ts:161`. Windrow temperature/cure advance in `advanceManureStorageNight` (`finance-system.ts:186`).
- **Persisted state and invariants:** `extendedSystems.manureStorage.{facilities, windrows, hauls, massLedger}` (`manure-storage.ts:173-186`). `assertManureStorageMassConservation` checks facility validity, mass reconciliation, `facilities.length ≤ MAX_MANURE_FACILITIES`, `windrows.length ≤ MAX_COMPOST_WINDROWS`, `hauls` per-year cap, and windrow feedstock vs ledger — using imported constants (`state/manure-invariants.ts:322-375`, imports `:7-11`). `runTick` calls `assertStateInvariants` every tick (`tick.ts:109-118`).
- **Observation/alert:** `manage_manure action:status` projects facility fill/freeboard/daysToFull and windrow `{id, feedstockKg, turnCount, temperatureC, cured}` plus `turnDue` and alert ids (`manure-storage.ts:210-259`); `buildObservation` adds `observation.manureReadiness` with storage kinds, facilities, windrows (`stage/ageDays/cureTargetDays`) and enabling tool `manage_manure` (`observe.ts:3847-3952`). `get_mmp_status` returns `manureManagementStatus` with storage-derived AU but no windrow row; `get_waste_status` is collection-only; `scout_field` is pest/weed-only (CW-04).
- **Ledger/NAV settlement:** registration posts a balanced `storage`/`cash` entry via `pay` (`manure-storage.ts:251-298`, `:371-377`); `buildCompostPile` posts no cash, only draws mass. `scoring-nav-helpers.ts#manureFacilityNavValueCents` prices facilities from registration cost × condition (`scoring.ts:789,995`); windrows carry no NAV term (CW-05).
- **Exact source symbol:** `manure-storage.ts#MANURE_STORAGE_KINDS`, `#registerManureFacility`, `#buildCompostPile`; `tools/registry/manure-storage.ts#manureStorageToolEntries`.
- **Findings:** CW-04 (Low), CW-05 (Low, NAV).
