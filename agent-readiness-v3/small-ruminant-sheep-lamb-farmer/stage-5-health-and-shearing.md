# Stage 5 — Health and shearing

## Intended behaviour

Vaccination, treatment/withdrawal, FEC-directed drench via `manage_herd_work`
`schedule`/`weigh`/`drench`, a completable hoof-trim session, one annual wool clip
into a saleable lot, and a cold chain that changes an outcome. Design intent:
- `lat.md/livestock-systems.md#Disease and health` —
  `recordTreatment`/`checkLivestockSaleAllowed` enforce withdrawal.
- `lat.md/livestock-systems.md#Herd-work days` —
  `scheduleHerdWorkDay`, `runWeighSession`, `runDrenchDecision`,
  `advanceHerdWorkNight` warm the fridge without power.
- `lat.md/livestock-systems.md#Welfare and husbandry` — `shearingYield` and
  `shearReliefActive` credit wool and heat relief; `lat.md/livestock-systems.md#Routine procedures`
  — `shearWool` takes one annual clip.
- `lat.md/compliance-trade.md#Food safety` — residue tests and withdrawal gate
  sales.

## What works now (verified)

- **F6 FIXED:** `manage_herd_work {action:'schedule',kind:'hoof_trim'}` → `OK`;
  `{action:'trim',sessionId}` → `OK`. `runHoofTrimSession`
  (`src/farmbench/engine/herd-work.ts:205-226`) marks the session complete and
  stamps care `foot_trim` via `recordCareTask`; the tool switch
  (`src/farmbench/tools/registry/herd-work.ts:78-88`) exposes `trim`. `manage_livestock
  action:'trim'` also routes to it (`registry-livestock.ts:124-142`). The same
  probe showed session `complete:true` in `manage_herd_work status`.
- **F3 FIXED:** `runWeighSession` defaults to
  `DEFAULT_CULL_WEIGHT_KG[herd.speciesId] ?? 80`
  (`src/farmbench/engine/herd-work.ts:190-195`), so a sheep cannot be weighed as a
  500 kg animal.
- **N1 largely FIXED:** `runDrenchDecision` now returns
  `withdrawalTicks` and a sorted `residueTestedProducts` list
  (`src/farmbench/engine/herd-work.ts:270-299`); the tool description names them
  (`src/farmbench/tools/registry/herd-work.ts:34`). Seed-1 probe:
  `drench` → `OK withdrawalTicks 56, residueTestedProducts [beef-calf, ..., lamb, ...]`.
  The observation `herdCare` block publishes `withdrawalTicks`
  (`src/farmbench/engine/observe.ts:811-816`).
- **F13 FIXED:** `vaccineEfficacy` is consumed by the `husbandry_task vaccinate`
  handler (`src/farmbench/tools/registry/animal-care.ts:256-281`): a cold-chain
  roll below efficacy actually calls `vaccinateHerd`. Seed-1 probe reported
  `vaccineEfficacy 1, vaccineEffective true`.
- **F4 double-credit FIXED:** both paths share `woolLastShearYearIndex`
  (`src/farmbench/engine/animal-enterprises.ts:154`, `src/farmbench/tools/registry/animal-care.ts:286-306`).
  Seed-1 probe: `shear_wool` → `OK 46 lb` lot; same-year `husbandry_task shear`
  added no second clip (the inventory still held only `WOOL-0-H-002`).
- `advanceHerdWorkNight` (`src/farmbench/engine/herd-work.ts:328`) warms the
  fridge without power and lowers `vaccineEfficacy`, so the cold chain is live.

## What is broken or missing now

- **F4 residual (S3):** the two paths use different yield constants —
  `WOOL_KG_PER_HEAD = 3.5` (`animal-enterprises.ts:21`, 46 lb for 20 head) vs
  `WOOL_LB_PER_SHEEP_SHEARING = 8` (`src/farmbench/engine/livestock-husbandry.ts:1151`,
  160 lb for 20 head). Only the care path stamps `care.lastShearDay`, so
  `shearReliefActive` (`livestock-husbandry.ts:1167`) never fires for an agent
  that uses `shear_wool` alone: it silently loses heat/flystrike relief.
- **Residue asymmetry (part of F16/N1):** drench withdraws `lamb` (residue-tested)
  but not `wool` (`src/farmbench/engine/food-safety.ts:14`), so a recently drenched
  flock's wool still sells. This is correct per the data but should be disclosed
  in the drench result; the result now at least lists the gated products.
- Vaccination uses a hard-coded seed `'farmbench'` for the cold-chain roll
  (`src/farmbench/tools/registry/animal-care.ts:260`), so the outcome is not
  addressed by the run seed and is not reproducible per seed from the tool alone.

## Exact fixes

1. Create one `takeWoolClip` engine entry point that uses one constant, writes
   both the saleable `wool` lot and `care.lastShearDay`, and have both
   `shearWool` and `husbandry_task shear` delegate to it. Add a golden test for
   one clip and one heat-relief stamp per flock-year.
2. Pass the dispatcher/context seed into the vaccination cold-chain roll instead
   of the literal `'farmbench'`.
3. Keep the drench `withdrawalTicks`/`residueTestedProducts` fields (done) and add
   a `withdrawalTicks` line to `get_herd_status` for drenched flocks.
