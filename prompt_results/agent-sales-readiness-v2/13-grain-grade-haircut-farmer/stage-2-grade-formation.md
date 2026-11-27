# Stage 2 — Grade formation

The agent needs a grade written onto the harvested or stored lot that it can read back. Harvest assigns grade from PHI, cracking, malting, disease and moisture/test weight; storage and drying regrade on dry-down. All of this is real state mutation, observable through `get_inventory` and the saleable-lot slice.

## What works

- Harvest grade is chosen at settlement: `src/farmbench/engine/crop-completion.ts:1115-1127` writes `grade: phiViolated ? 'sample' : (crackedDowngrade ?? maltingGrade ?? diseaseGrade ?? quality.grade ?? harvestGrade(moisture, testWeight, 15.5, minTestWeight))`. [[lat.md/crops#Yield and harvest]]
- `harvestGrade` (`src/farmbench/engine/harvest.ts:84-102`) maps moisture above 15.5% to `high moisture`, low test weight to `light test weight`, ≥58 lb/bu to `US No. 1` and otherwise `US No. 2`.
- Regrading is live: `grainGradeAfterDrying` (`src/farmbench/engine/crop-quality.ts:834`) is called by `dryGrainLot` (`src/farmbench/engine/drying.ts:364`) and the aeration path (`:928`), and by the storage tools (`src/farmbench/tools/registry/storage.ts:448,597`), so a dried lot's `grade` field really changes.
- `readGrainLotQuality` feeds the observation layer (`src/farmbench/engine/observe-views.ts:326,341`), so the written grade is readable before sale.

## What is broken or missing for an AI agent

- Grade labels are attached to inventory lots, but there is no dedicated `get_lot_grade` tool with the band rationale; the agent sees a string plus the derived discount rate, not why that grade was chosen (e.g. which crack/disease band fired).
- PHI and mycotoxin downgrades both collapse to `sample`, so an agent cannot distinguish a residue violation from mold risk in the lot metadata (`phiViolated` is surfaced separately at `observe-views.ts:366`, but the risk score is a separate field).

## How to fix

- Add a `get_lot_grade` read tool returning grade, the contributing downgrade reason(s), moisture, test weight and the canonical discount rate.
- Keep `phiViolated` and `sampleGradeSuspected` as distinct observable causes of the same `sample` grade, with the exact haircut applied in each case.

## Evidence

Source-verified: `crop-completion.ts:1115-1127`; `harvest.ts:84-102`; `crop-quality.ts:834`; `drying.ts:364,928`; `storage.ts:448,597`; `observe-views.ts:326,341,366`. Runtime probe unavailable (EIO), see folder README.
