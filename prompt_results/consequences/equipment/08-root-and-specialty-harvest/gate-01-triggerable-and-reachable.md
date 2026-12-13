# Gate 1 - Triggerable and reachable

Public harvest/configuration/maintenance/Night paths reach every scope, timing,
bruise, stone, weather, cold-chain and breakdown case for all three assets.

## Per-asset reachability

### Potato harvester `potato_harvester_2row`

- **Public path:** `harvest_field` -> `createHarvestWorkOrder`
  (`src/farmbench/tools/registry-work-order-harvest.ts`) -> scheduler ->
  `applyHarvestCompletion` (`src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`).
- **Scope:** root harvest requires a bound scoped lifter
  (`src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`,
  `rootCrop ? !boundScopedImplement` branch). The potato harvester's catalog
  scope is `["potato"]` (`src/farmbench/catalog/data/equipment.json:864`), so a
  wrong-crop bind is refused with `IMPLEMENT_INCOMPATIBLE`. **source-verified**.
- **Stone/bruise:** stony ground reaches stone dockage
  (`stoneBruiseDockagePct` x 1.5 root sensitivity) and a seeded stone-strike
  repair/condition loss in `postHarvestLedger`
  (`crop-completion-harvest.ts:268-322`). **source-verified**.
- **Timing/weather:** delayed lift feeds `harvestDelayDays`, `potatoCureOutcome`
  and the frost harvest gate; frost exposure of stored roots is reached at
  Night through `applyRootFrostExposure` (`src/farmbench/engine/agronomy.ts:2157`).
  **source-verified**.
- **Breakdown:** shared machinery hazard (`breakdownHazard`), grounding and
  parts delay apply to any machine incl. the specialist
  (`src/farmbench/engine/machinery.ts`). **source-verified** (shared path).
- **Gap:** `diggerTypeId`/`stoneStatePct` are never supplied by the completion
  path, so the "non-scoped digger" bruise branch is unreachable (F5).

### Beet defoliator + lifter `beet_defoliator_lifter`

- **Public path:** same harvest path; catalog scope `["sugar_beet"]`
  (`equipment.json:891`), required 200 hp, 3 m, 2.5 ac/h, 42-day lead.
- **Timing:** the crop's `date_range` harvest window is refused with
  `OUTSIDE_HARVEST_WINDOW` and `enablingTool: end_day` for sugar beet
  (`registry-work-order-harvest.ts` dated-window branch). **source-verified**.
- **Holding/frost:** `rootHoldingWindowStatus`, `applyRootFrostExposure`,
  `sugarBeetQuality` + clamp-condition decay are reachable through the Night
  storage pass. **source-verified**.
- **Gap:** there is no defoliation work-order kind; topping timing can only move
  through `daysDelayed`, and the 6% `lifterBreakagePct` branch is unreachable
  because the scoped lifter is mandatory (F7).

### Flower cutter `flower_cutter`

- **Public path:** flower stand harvest books only at `flowering`, inside a
  catalog cut window, with cuts owed (`flowerStandHarvestReady`); catalog id
  `flower_cutter` exists (`equipment.json:749`) with capabilities
  `["harvest","cut_flowers"]` and scope `["cut_flowers","sunflower_flowers"]`.
- **Wrong-header/fallback:** `flowerHarvestHeaderAllowed` plus the
  `flowerCutterBound` check refuses a grain header or unbound cutter with
  `IMPLEMENT_INCOMPATIBLE` (`machine-capability.ts`, flower harvest branch).
  **source-verified**.
- **Cold chain:** completion calls `flowerCoolingGate` and refuses to settle
  without a serviceable cooler (`crop-completion.ts:1442-1475`).
  **source-verified**.
- **Gap:** capacity is never reserved at harvest and lots are not linked to the
  cooler (F3).

## Verdict

Reachable: scope refusal (all three), stone/bruise (potato), holding/frost
(roots), cut-window and cooler-existence (flowers), shared wear/breakdown.
Not reachable: non-scoped digger bruise, defoliation pass, lifter-breakage
branch, cooler-capacity gate at harvest.
