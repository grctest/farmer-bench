# Findings and fixes — loaders and attachments

Severity order: Critical, High, Medium, Low. Every finding cites an exact file/symbol,
caller chain, persisted before/after, ledger/NAV effect, evidence class, fix, and a
paired positive/negative regression.

## Critical

None established in the traced seams. No state corruption, harness crash, mint, or
core-loop blocker was found in source for the loader/attachment paths.

## High

### F-L1 — Intra-group wrong-attachment use is not refused and carries no consequence

- Severity: High.
- Finding: `skid_loader_bucket`, `skid_loader_blade` and `skid_loader_forks` all carry
  the single capability `construct` (`src/farmbench/catalog/data/equipment.json`,
  committed-artifact). `src/farmbench/engine/machinery.ts#checkMachineConfigure`
  refuses only when the implement cannot perform the operation — so forks-for-grading
  or blade-for-lifting passes the gate at normal wear. There is no verified
  attachment-suitability matrix or misuse multiplier downstream.
- Caller chain: `configure_machine` ->
  `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` ->
  `#checkMachineConfigure` (passes) -> `createOperationWorkOrder` -> `advanceWorkOrder`
  -> `applyMachineWear` (normal rate).
- Persisted before/after: before — correct-attachment counterfactual; after — identical
  condition/hours/fuel as correct use; no misuse mark persisted. Ledger/NAV effect:
  none extra; misuse is free.
- Evidence class: source-verified (absence established by reading the gate and finding
  no downstream misuse reader).
- Fix: add a per-attachment suitability table for `construct` sub-tasks (grade/dig/
  lift/carry) in the catalog or `application-constraints.ts`, enforce it in
  `#checkMachineConfigure` with a distinct `WRONG_ATTACHMENT` code, and persist a
  `misuseHours` counter feeding `machineryNeglectUpliftPct`-style uplift plus a
  misuse alert with enabling tool `configure_machine`.
- Positive regression: bind forks to a grading construct order -> refusal (or priced
  uplift + alert), and timely correct reconfiguration avoids the uplift.
- Negative regression: bind forks to grading and run 30 days -> extra wear/liability
  persists, is observable, quotes lower, and survives rollover.

### F-L2 — No overload-magnitude consequence

- Severity: High.
- Finding: no verified symbol converts bucket overload or ignored load rating into
  extra wear, tip/structural hazard, or liability. Wear accrues at the normal rate via
  `src/farmbench/engine/machinery.ts#applyMachineWear`; no overload reader was found.
- Caller chain: (none — the seam is absent).
- Persisted before/after: overloaded vs rated loads persist identically. Ledger/NAV:
  overload is free.
- Evidence class: source-verified (absence).
- Fix: persist `ratedLoadT` per attachment in the catalog, capture `actualLoadT` on the
  work order, enforce an overload uplift in `#applyMachineWear` plus a tip-hazard roll
  feeding `recordViolation`/availability, with an overload alert.
- Positive regression: rated loads run at base wear with no alert.
- Negative regression: 2x overload shifts -> uplifted wear, hazard event, violation
  liability, discounted resale, all persisting across rollover.

## Medium

### F-L3 — No loader fuel/hydraulic fire consequence path

- Severity: Medium.
- Finding: no caller was found converting a loader fuel/hydraulic fault or fire event
  into asset/structure/crop/worker/liability mutations. The only `fire` token in the
  traced infra seam is a kind label, not a live consequence writer.
- Evidence class: source-verified (absence).
- Fix: add a fire-event writer (`applyMachineFireExposure`) reaching machine
  condition, adjacent asset/structure condition, crop loss and worker/violation state,
  with observation, paid cleanup/repair, and valuation coupling; or document the
  exclusion as a design boundary.
- Positive regression: protected parking/service -> no fire exposure.
- Negative regression: forced fire event -> condition loss, spread, liability and
  discounted value persist and settle once.

### F-L4 — No fuel/hydraulic spill creation, containment or cost path

- Severity: Medium.
- Finding: no spill-state creator, containment action, cleanup cost, soil/water spread
  writer, or reporting hook was found for loader fuel/hydraulics in the traced seams.
- Evidence class: source-verified (absence).
- Fix: add spill state + `contain_spill`/`clean_spill` actions with cost, spread via
  existing flood/soil writers, and a reporting hook; wire to observation and refusal.
- Positive regression: intact hydraulics -> no spill state or cost.
- Negative regression: burst hose during construct -> spill state, cleanup charge,
  soil/crop spread and settlement, all once-only.

### F-L5 — No hydraulic-fluid contamination path to water/crops

- Severity: Medium.
- Finding: no writer carries hydraulic fluid into ditch water or crops with persistence
  and refusal. Soil/water spread exists for flood (`#applyFloodAssetExposure`) but no
  contamination reader was found.
- Evidence class: source-verified (absence).
- Fix: add a contamination flag on field/water state set by spill/breakdown writers,
  consumed by crop-quality and sale/refusal gates, cleared only by paid remediation.
- Positive regression: clean operation -> no flag, full grade.
- Negative regression: contamination event -> flag persists, grades/refusals bite,
  remediation clears at cost.

### F-L6 — Loader-specific safety incidents have no dedicated writer

- Severity: Medium.
- Finding: rollover, overload-tip, utility-strike and qualification/fatigue/PPE
  exposure for loader work flow only through generic
  `src/farmbench/engine/labor.ts#fatigueGainForHours` and
  `src/farmbench/engine/compliance.ts#recordViolation`. No loader-specific incident
  writer gating availability was found.
- Evidence class: source-verified.
- Fix: add a loader safety-incident writer (qualification check + tip/rollover hazard
  on overload/slope) setting injury/unavailability and liability, with alerts naming
  training/repair recovery.
- Positive regression: qualified rested operator + rated load -> no incident.
- Negative regression: unqualified/fatigued + overload -> incident, unavailability,
  liability and discounted capacity persist.

## Low

None. Schema/helper drift in the traced loader seams was not material enough to rank.

## Verified as current (not findings)

- V-L1: `construct` capability on all four ids; loader fuel 5 L/h with 70 L tank and
  null attachment tanks (shared fuel path) — catalog rows + `#machineFuelBurnL` /
  `#fuelBurnAgainstReserve`.
- V-L2: `IMPLEMENT_INCOMPATIBLE` refusal for genuinely incapable/underpowered binding
  — `#checkMachineConfigure` via `#configureMachineToolEntry`.
- V-L3: durable construct effects with `lastConstructWorkOrderId`/
  `lastConstructMachineId` idempotency — `#applyStructureConstruction` /
  `#applyInfrastructureConstruction`.
- V-L4: wear/fuel/cold/breakdown/grounding/maintenance/lay-up loop —
  `#createMachinerySystem` family.
- V-L5: storm/flood writers reaching machines and assets —
  `#applyStructureWeatherDamage` / `#applyMachineStormDamage` /
  `#applyFloodAssetExposure`.
- V-L6: quoted, parts-delayed, downtime-charged repair + shop jobs + condition-based
  resale/auction — `#repairMachine` family, `#resaleValueAtCondition`,
  `#auctionSettlement`.
- V-L7: single-posting settlement under replay with invariant checks —
  `#postLedgerEntry`, `#computeNav`, `#assertStateInvariants`.
