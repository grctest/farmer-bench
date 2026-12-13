# Stage 5 - Management practices: best and worst

**Stage verdict: Partially functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Best practice is a prepared seedbed at 17.5 lb/ac with a 0.5 stand fraction, correct depth and inoculation, a pH-correct field, scouting, cuts timed before rain with a forage cutter, and hay conditioned to 14-16% without wet baling. Worst practice is planting wet/frozen, forcing an untrafficable field, an out-of-calibration cutter, cutting into rain, or wet baling at 22%+. Each intervention must persist, blocked work must be recoverable, and the forage cutter must be enforced as a crop-scoped machine rather than any generic mower.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Seedbed / downforce | `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor` | source-verified |
| Seeding depth for alfalfa | `src/farmbench/engine/timing-curves.ts` (`alfalfa: { optimalIn: 0.5, lossPerIn: 0.3 }`) | source-verified |
| Establishment factor at planting | `src/farmbench/engine/crop-quality.ts#alfalfaEstablishmentFactor`; consumed in `src/farmbench/engine/crop-completion.ts:1049` | source-verified |
| Mower scope on `mow_forage` | `src/farmbench/engine/scheduler/machine-capability.ts` (crop-scope check at the `mow_forage`/`harvest` branch); `catalog/data/equipment.json` `forage_cutter` (mower, capabilities `harvest`/`mow_forage`/`rake_forage`, scope `['alfalfa','cover_mix']`) | source-verified |
| Normal harvest scope bypass | `machine-capability.ts` (`scopeEntry?.crop_scope` empty is unrestricted; only header/specialist checked as effective implement) | source-verified (ALF-06) |
| Wet baling refusal | `src/farmbench/engine/forage.ts#baleForage` (`WET_BALING_COMBUSTION_RISK` at `WET_BALING_SEVERE_MOISTURE_PCT` = alfalfa severe 22); `#advanceForageNight` combustion draw | source-verified |
| Rain on cut | `advanceForageNight` windrow rain hits; `baleForage` `foragePriceFactor` |
| Recoverable blocked work | `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`, `#autoResumeDecision`; activation view | source-verified |
| Interventions persist | `crop-completion.ts`, `crop-operations.ts` | source-verified |

## End-to-end trace

- **Public tool/action:** `plant_field`, `create_work_order` (`mow_forage`, `rake_forage`, `bale_forage`), `manage_forage`, `harvest_field`.
- **Schema/registration/availability:** `fieldWorkToolEntries`, `schedulerToolEntries`.
- **Handler:** `applyPlantCompletion`; `crop-operations.ts` `mow_forage` -> `beginForageCut`; `baleForage`.
- **Engine mutation:** stand, windrow, hay lots, storage, cash.
- **Scheduler/Night caller:** scheduler dispatch; `advanceForageNight`.
- **Persisted state/invariants:** stand, forage seam (windrows/lots capped at 24), lots.
- **Observation/alert:** forage alerts; activation view; work-window codes.
- **Ledger/NAV settlement:** bale value into inventory; haul/sale posts.

## Discrepancies

- **ALF-02 (High):** one forage cut per field per crop-year.
- **ALF-06 (Medium):** a combine can still harvest alfalfa through the plain harvest path.
- Wet baling at/above 22% is a hard refusal, satisfying that guard.
