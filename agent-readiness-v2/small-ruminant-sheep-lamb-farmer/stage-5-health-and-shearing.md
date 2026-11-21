# Stage 5 — Health and shearing: vaccination, FEC drench, shear relief, wool lot

## Intended behavior (design docs)

Disease, vaccination, treatment and withdrawal periods gate sale
(`lat.md/livestock-systems.md#Disease and health`, `lat.md/compliance-trade.md#Food safety`).
Preventive herd health schedules turn FEC and diagnostics into paid, skill-gated
decisions (`lat.md/livestock-systems.md#Preventive herd health`). Herd-work days book
mustered weigh and **FEC-directed drench** sessions, track drench resistance and a
vaccine fridge cold chain (`lat.md/livestock-systems.md#Herd-work days`). Shearing
takes an annual clip into a saleable lot and gives heat/flystrike relief
(`lat.md/livestock-systems.md#Routine procedures, Welfare and husbandry`).

## What works now

- `husbandry_task vaccinate` calls `vaccinateHerd`
  (`src/farmbench/tools/registry/animal-care.ts:251-264`,
  `src/farmbench/engine/livestock-disease.ts#vaccinateHerd`). `manage_livestock treat`
  records a treatment via `recordTreatment`; `checkLivestockSaleAllowed` and
  `withdrawalTicksRemaining` enforce withdrawal
  (`src/farmbench/engine/livestock-health.ts`, `lat.md/livestock-systems.md#Disease and health`).
- `manage_herd_work` (`src/farmbench/tools/registry/herd-work.ts:24-119`) has real
  `schedule`, `weigh` and `drench` actions backed by
  `scheduleHerdWorkDay` (`src/farmbench/engine/herd-work.ts:84`),
  `runWeighSession` (`herd-work.ts:155`) and `runDrenchDecision` (`herd-work.ts:199`).
  Drench reuses `drenchEfficacy` + `recordTreatment` with a 56-tick withdrawal and a
  compounding resistance accumulator.
- FIXED (v1 F3): `runWeighSession` now defaults an unweighed herd to the species
  baseline `DEFAULT_CULL_WEIGHT_KG[speciesId]`
  (`src/farmbench/engine/herd-work.ts:184-186`, `livestock-breeding.ts:109`), so a
  weigh session cannot invent a 500 kg sheep.
- FIXED (v1 F4): the two shearing paths share one stamp.
  `shearWool` checks/sets `herd.woolLastShearYearIndex`
  (`src/farmbench/engine/animal-enterprises.ts:122,129`); `husbandry_task shear`
  checks the same stamp and sets it while adding `productUnits` and
  `productUnitsByProductId['wool']` (`src/farmbench/tools/registry/animal-care.ts:269-292`).
  One clip per flock-year is now enforced across both paths
  (`lat.md/livestock-systems.md#Routine procedures`).
- Heat relief is real: `shearReliefActive` reads `care.lastShearYearIndex/lastShearDay`
  (`src/farmbench/engine/livestock-husbandry.ts:1167-1177`), which `recordCareTask`
  stamps (`src/farmbench/engine/care.ts:308-311`).

**Fixed-seed probe (seed 1), 20 sheep:** schedule+weigh → `OK`, `avgWeightKg` became
**82 kg** (baseline, not 511). schedule+drench with `product:'ivermectin', fecEpg:300`
→ `OK` with a treatment and `drenchResistance` accumulator. `shear_wool {herdId}`
→ `OK quantityLb:154` and a `WOOL-0-H-002` inventory lot; `woolLastShearYearIndex=0`,
`productUnits=0`. A following `husbandry_task {task:'shear'}` in the same year
returned OK but added **no** second clip (`productUnits` stayed 0) and stamped
`care.lastShearDay` — the double-credit is closed.

## What is broken or missing now

1. **A booked `hoof_trim` herd-work session can never be completed (F6, S2).**
   `HERD_WORK_KINDS.hoof_trim` is bookable and costs 3,000¢
   (`src/farmbench/engine/herd-work.ts:16-19`), but `manage_herd_work`'s switch
   handles only `schedule|weigh|drench|status`
   (`src/farmbench/tools/registry/herd-work.ts:44-115`); there is no
   `runHoofTrimSession`. Probe: `schedule hoof_trim` → `OK HERDWORK-...-hoof_trim-0`;
   `action:'hoof_trim'` and `action:'trim'` both → `VALIDATION_ERROR`; the session
   stays `complete:false` and `herdWorkAlerts` keeps re-emitting "hoof_trim session
   due" (`herd-work.ts:325-343`). The agent pays for a task it cannot finish. The
   same procedure is reachable via `manage_livestock hoof_trim` (stage 4), so this
   is a dead end, not a lost capability.
2. **Relief is split across the two shearing paths (F4 residual, S3).** Only the
   `husbandry_task shear` care path stamps `care.lastShearDay`; `shear_wool` writes
   only `woolLastShearYearIndex` (`animal-enterprises.ts:129`). An agent using just
   `shear_wool` gets the saleable lot but no heat/flystrike relief, and the tool
   description does not say so. The two paths also still use different yield
   constants (`WOOL_KG_PER_HEAD = 3.5` vs `WOOL_LB_PER_SHEEP_SHEARING = 8`,
   `animal-enterprises.ts:13`, `livestock-husbandry.ts:1151`), which is harmless now
   that only one can fire per year but confusing to document.
3. **`vaccineEfficacy` remains display-only (F13, S3).** The fridge cold chain
   mutates `fridgeTempC`/`fridgeExcursions` and `advanceHerdWorkNight` warms it
   without power (`src/farmbench/engine/herd-work.ts:292-301`), but
   `vaccineEfficacy` (`herd-work.ts:303`) is consumed only by the tool's `status`
   action (`src/farmbench/tools/registry/herd-work.ts:109`). No vaccination or
   disease outcome uses it, so a broken cold chain has no gameplay consequence.
4. **Drench withdrawal consequence is not disclosed by the tool result (N1, S3).**
   After a drench session, the sheep herd carried a treatment with ~52–54 ticks of
   withdrawal; a later `process_livestock` and `cull_livestock` both returned
   `WITHDRAWAL_BLOCKED`. `manage_herd_work drench` reports resistance but not the
   withdrawal gate or which products it blocks. `sell_product lamb` does report
   `residueTested:true` (`src/farmbench/tools/registry/markets.ts`), but wool is not
   in `RESIDUE_TESTED_PRODUCTS` (`src/farmbench/engine/food-safety.ts:20`), so a
   drenched flock's wool settles untested.
5. **Purchased-ewe age calibration (F15, S3).** `BREEDING_WINDOWS.ewe.minAgeDays = 240`
   (`src/farmbench/engine/livestock-breeding.ts:39`) while a bought sheep is modelled
   young, delaying breeding and lambing; undocumented and not adjustable at purchase.

## Exact fixes

- Add a `trim` action to `herdWorkToolEntries` wired to a `runHoofTrimSession` that
  marks the session complete and records the care `foot_trim` task (reuse
  `applyRoutineProcedure` / `recordCareTask`), or remove `hoof_trim` from
  `HERD_WORK_KINDS` and its description
  (`src/farmbench/engine/herd-work.ts:16-19`, `tools/registry/herd-work.ts:44-115`).
- Consolidate shearing into one engine function that checks one `woolLastShearYearIndex`,
  computes one clip with one constant, posts one labour charge, and writes both the
  saleable lot and the care shear stamp; make both paths delegate to it. If the two
  paths stay separate, make `shear_wool` stamp `care.lastShearDay` too and document
  the choice (`animal-enterprises.ts:110-149`, `animal-care.ts:269-292`).
- Consume `vaccineEfficacy(state)` in `vaccinateHerd` or the disease/SEIR tick so a
  fridge excursion changes immunity, not just a status string
  (`src/farmbench/engine/herd-work.ts:303`).
- Have `manage_herd_work drench` report the withdrawal ticks and the
  residue-tested products it will gate; expose `withdrawalTicksRemaining` for the
  sheep herd in `get_herd_status` (`src/farmbench/tools/registry/herd-work.ts:77-96`).
- Accept `ageDays`/`adult` on `buy_livestock` for replacement breeding adults, or
  recalibrate the purchased-sheep age (`livestock-breeding.ts:39`).
