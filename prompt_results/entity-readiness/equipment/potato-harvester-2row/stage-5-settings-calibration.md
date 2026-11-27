# Stage 5 — Settings and calibration (best and worst)

**Stage verdict:** Partially functional (`PH2-007`). All claims `source-verified`; runtime **not re-probed**. Persona: seed `17`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `CALIBRATION_KINDS` includes `combine` and `tyres`; both intervals are 365 days | `engine/calibration.ts#CALIBRATION_KINDS:35-40`, `#CALIBRATION_INTERVAL_DAYS:56-63` (`combine:365`, `tyres:365`) | `source-verified` | Exposed | Pass (constants exist) |
| `calibrate_equipment` stamps `calibrationDays[kind]` on **any** machine, including the trailed lifter, and consumes worker hours | `tools/registry/machinery-logistics.ts#calibrateToolEntry:41-178` (kind validation `:76-90`, stamp `:143-149`, next due `:152-175`) | `source-verified` | Executed | **Partial — `PH2-007` (Medium)**: no machine-kind/operation gate |
| `applyCalibrationConsequences` moves real state for sprayer/planter/tyres breaches; combine loss has a separate live path | `engine/machinery-system.ts#applyCalibrationConsequences:620-716` (sprayer waste posting `:645-688`, planter/tyre notices `:690-713`), `#applyCombineLoss:736-820` | `source-verified` | Effective | Pass for the models that exist |
| Combine settings/rotor loss can be applied to a potato lot when a harvester is stamped `kind:'combine'` and harvest args carry concave/fan/speed | `engine/machinery-system.ts:751-820`; `engine/machinery.ts#combineRotorLossPct:1054-1080`, `#crackedGrainDockPct:1083-1099`; `tools/registry-work-order-harvest.ts:160-231` accepts those args | `source-verified` | Effective | **Fail — `PH2-007`**: grain-harvest physics invented for a trailed lifter |
| Digger depth / web speed / stone separator settings | no such symbols anywhere in `src/farmbench` (grep: none) | `source-verified` | Exposed | **Absent** — not a live loop; documented as a gap, not wired |
| Bad-setting disclosure before bruise damage | stone bruise dockage posted at settlement (`crop-completion.ts:915-919`); no pre-lift setting-risk alert | `source-verified` | Observable | Partial — `PH2-010` |

## Full end-to-end trace

- **Public tool / exact schema:** `calibrate_equipment` (action `calibrate`, phase M/A/E; generated closed schema admits `machineId`, `kind`, `workerId`/`worker_id`/`operatorId`); no hand-written schema. `harvest_field` admits `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm` via fallback keys.
- **Registration / availability predicate:** `calibrateToolEntry` spread into `machineryToolEntries` at `tools/registry/machinery.ts:841`; one registration; no state predicate in `availableToolsForState`.
- **Handler:** `calibrate_equipment` requires a known kind, charges worker hours through `updateWorkerDay` for hired hands, stamps `calibrationDays`, returns `nextDueDay`.
- **Engine mutation:** `machine.calibrationDays`, `state.labour` worker fatigue/pay; combine loss mutates the harvest lot `quantity`/`valueCents` and stamps `combineLossApplied`.
- **Scheduler / Night caller:** `createMachinerySystem.run` calls `applyCalibrationConsequences` on every tick (`machinery-system.ts:297`) and `applyCombineLoss` on every tick (`:298`); `regimeFuelUplift` reads `combineOverdue` for any harvest operation (`:465-490`).
- **Persisted state + invariants:** `calibrationDays` is an optional machine seam; lot `combineLossApplied` prevents double application (`engine/harvest.ts#hasCombineLossApplied`); invariants check machine/lot economics.
- **Observation / alert:** `CALIBRATION_STATUS` notice (`machinery-system.ts:334-352`), `COMBINE_SETTINGS_LOSS` notice (`:812-820`), `SPRAYER_UNCALIBRATED` / `PLANTER_UNCALIBRATED` / `TYRES_UNCALIBRATED`.
- **Ledger / NAV settlement:** sprayer over-application posts `crop_protection` debit / `cash` credit; calibration itself posts no cash for the owner path; combine loss reduces lot NAV-side value.
- **Callers / rollback / duplicates / units:** unknown kind → `VALIDATION_ERROR` unchanged state; no runtime probe.

## Finding references

- `PH2-007` — combine calibration/settings invented for the trailed lifter (Medium).
- `PH2-010` — no pre-lift grade-risk disclosure (Medium).
