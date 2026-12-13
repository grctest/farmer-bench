# Stage 9 - Harvest execution and quality grading

**Stage verdict: Partially functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

A real cut needs a crop-scoped forage cutter and a conditioned windrow, not a grain combine. Work-order machine scope must reject a generic combine, rain on the windrow and wet baling must be graded, and expected yield 6 t/ac per cycle must persist as integer tonnes. `alfalfaForageQuality` must grade US No.1 >= 0.85, US No.2 >= 0.7, else sample, and values must persist on each lot. Rejected work must roll back and the stand must not be destroyed by a cut that should trigger regrowth.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Forage cutter is the mower authority | `catalog/data/equipment.json` `forage_cutter` (mower; `harvest`, `mow_forage`, `rake_forage`; scope `['alfalfa','cover_mix']`); `src/farmbench/engine/scheduler/machine-capability.ts` (`mow_forage` in the crop-scoped operation set) | source-verified |
| Generic combine is not rejected on plain harvest | `machine-capability.ts` (empty scope unrestricted; effective-implement check covers header/specialist only) | source-verified (ALF-06) |
| Rain and wet baling graded | `src/farmbench/engine/forage.ts#advanceForageNight`, `#baleForage` (`WET_BALING_COMBUSTION_RISK` at 22%), `#foragePriceFactor` | source-verified |
| Grade ladder | `src/farmbench/engine/crop-quality.ts#alfalfaForageQuality` (US No.1 >=0.85, US No.2 >=0.7, else sample) | source-verified |
| Grade persists on the lot | `harvestToInventory` grade/storageQuality; forage lot grade in `baleForage` | source-verified |
| Integer tonnes | `src/farmbench/engine/harvest.ts#harvestToInventory` (`Math.round`, safe-integer check) | source-verified |
| Regrowth not destruction | `src/farmbench/engine/crop-completion-harvest.ts` perennial branch resets the stand instead of removing it | source-verified |
| Rollback on rejection | scheduler completion gate; dispatcher commits only accepted state | source-verified |

## End-to-end trace

- **Public tool/action:** `harvest_field`, `create_work_order` (`mow_forage`, `rake_forage`, `bale_forage`), `manage_forage`.
- **Schema/registration/availability:** `fieldWorkToolEntries`, `schedulerToolEntries`.
- **Handler:** `applyHarvestCompletion`; `beginForageCut`/`baleForage`.
- **Engine mutation:** stand reset per cut; hay lot and provenance lot; moisture/quality.
- **Scheduler/Night caller:** scheduler; `advanceForageNight`.
- **Persisted state/invariants:** stand, forage lots/tests, inventory.
- **Observation/alert:** forage alerts; inventory quality.
- **Ledger/NAV settlement:** bale/haul/sale postings.

## Discrepancies

- **ALF-02 (High):** only one forage cut per field per crop-year.
- **ALF-06 (Medium):** a combine can harvest alfalfa on the plain harvest path.
- **ALF-05 (Medium):** zoned alfalfa lots are bushel units.
- **ALF-01 (High):** the per-cut GDD target limits the cycle to ~2 cuts.
