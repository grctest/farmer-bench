# Stage 5 — Automation coverage

**Question (prompt §3.5, §4):** trace `runNightAutomations`; do standing Night
automations operate on each newly active real domain on a live tick?

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- **Live caller, Night only.** `src/farmbench/engine/automation.ts#runNightAutomations`
  (:547–876) has exactly one live caller:
  `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` :2307–2314 —
  `completedClock.phase === 'night' ? runNightAutomations(...) : { state,
  executions: [] }`. The scheduler then mirrors each execution into a
  `AUTOMATION_EXECUTED` notice (:2316–2338). This is the `scheduler` TickSystem
  that `standardSystemNames` always includes (`src/farmbench/engine/systems.ts:137`).
- **Unconditional Night pass** (not gated on rules): `advanceInfrastructureNight`,
  `advanceDrainageNight`, `advanceWasteInspectionNight`,
  `chargeAutomationAnnualMaintenance`, `chargeAutomationLabourNight`
  (automation.ts:556–560). Then enabled rules are evaluated (:561–803), bound
  assets execute (:807–845), protected-structure energy and power advance
  (:846–859), and the execution log is written to
  `extendedSystems.lastAutomationNight` (:862–874).
- **Closed rule vocabulary** with real Night seams:
  `AUTOMATION_RULE_KINDS` = `irrigation_timer`, `frost_heater`, `auto_feeder`,
  `security`, `overnight_work_continuation`, `set_milking`
  (`src/farmbench/engine/state/advanced-systems-state.ts:371–378`); every kind
  must have a Night seam (doc comment :365–370). `set_automation` validates the
  kind against that list (`src/farmbench/tools/registry/operations.ts:448–452`).
- **Real, not notice-only, effects for most domains.** `AUTOMATION_ASSET_PROFILES`
  (automation-profiles.ts:58–165) has nine kinds, and
  `src/farmbench/engine/automation-effects.ts#applyAutomationEffect`
  (:1002–1048) maps each to a state mutation:
  - `auto_feeder` → `autoFeed` draws feed from inventory into herd reserves
    (automation-effects.ts:1010–1011, :101–206);
  - `egg_collector` → `autoEggCollection` mints a saleable graded egg lot
    (:1012–1013, :214–341);
  - `robotic_milker` → `autoMilking` completes the gated milking clock
    (:1014–1015);
  - `auto_scraper` → `autoScraping` moves housing manure into storage
    (:1016–1017, :409–516);
  - `grain_dryer_controller` → `autoGrainDrying` settles a real drying batch with
    fuel burn and grade haircut (:1022–1023, :660–982);
  - `irrigation_controller` → pivot uniformity tuning (:1020–1021);
  - `ventilation_controller` → housing ventilation (:1018–1019).
  Security camera and generator are explicitly `notice_only` at this layer
  (:1024–1045); the real theft deterrence is applied by the separate gated
  theft-night path from serviced, powered cameras (`lat.md/scheduler.md#Capital automation`).
- Wear is charged once per asset per Night through `useAutomationAsset`
  (automation.ts:257–260, :784–845), and annual maintenance/labour are posted
  (:559–560, charge helpers :271–314).

## What is broken or missing

- **No apiary/bees or aquaculture coverage in `runNightAutomations`** (finding
  **F2**). Neither `AUTOMATION_RULE_KINDS` (six kinds above) nor
  `AUTOMATION_ASSET_PROFILES` (nine kinds above) nor the
  `applyAutomationEffect` switch contains a hive, honey, pond or fish effect.
  Their Night effects come from *separate* TickSystems:
  `src/farmbench/engine/bees.ts#createApiarySystem` (:1052, wired at
  `systems.ts:185–186` only when `options.apiary` is present) and
  `src/farmbench/engine/systems.ts#createAquacultureSystem` (:116–126, listed
  unconditionally in `standardSystemNames` :141). So when apiary/aquaculture
  activate, the named helper `runNightAutomations` does not operate on them;
  "standing night automations operate on each newly active domain" is false
  for those two under a strict reading of §3.5.
- **Coverage is capital-gated and indirect for manure/machinery.** Manure's
  Night automation requires buying a 4,000,000¢ `auto_scraper` and binding it
  with a generic `overnight_work_continuation` rule
  (automation-profiles.ts:84–94); machinery/field work is served only by the
  irrigation pivot controller. The independent night effect for manure is the
  unconditional `advanceManureStorageNight`
  (`src/farmbench/engine/finance-system.ts:186`). An agent that activates the
  domain but does not buy/bind the asset sees `no_execution_seam` /
  `no_enabled_rule` (automation.ts:749–766, :811–817).
- **Evening prompt hint is wrong.** `src/farmbench/providers/prompt.ts:641`
  says "standing drying/manure rules resolve on the Night tick", but no such
  rule kinds exist; drying/manure effects are asset-bound via a generic rule.
- **Night execution status is not agent-observable** (finding **F3**):
  `lastAutomationNight.executions` is written at automation.ts:862–874 but is
  absent from `get_automation_status`'s data (`tools/registry/operations.ts:888–926`)
  and from `Observation`, and is projected only by the dashboard helper
  `observe-views.ts#projectAutomationView` (:2711–2767).

## Fix pointers

- Either add real asset-bound rule kinds for apiary (winter feed / hive
  monitoring) and aquaculture (aerator) with a `applyAutomationEffect` case,
  or document the deliberate scope and stop promising "each domain" in §3.5.
- Correct the Evening prompt line to name the actual rule kinds / asset path.
- Surface `lastAutomationNight.executions` through `get_automation_status`
  (F3).
