# Findings and fixes — loaders and attachments

Severity order: Critical, High, Medium, Low. Prior audit IDs (F-L1…F-L6) re-checked
against current source; each finding cites exact file/symbol, caller chain, persisted
before/after, ledger/NAV effect, evidence class, fix and paired regressions.

## Critical

None established. No state corruption, harness crash, mint or core-loop blocker found.

## High

### F-L1 (still open, narrowed) — Intra-group wrong-attachment gate unwired

- Severity: High.
- Finding: catalog now carries per-attachment `ratedLoadT` / `suitableConstructTasks`
  (`src/farmbench/catalog/data/equipment.json`, committed-artifact) and a suitability
  table plus `src/farmbench/engine/application-constraints.ts#constructAttachmentGate`
  (`WRONG_ATTACHMENT`, misuse-override uplift) exist, but no configure/work-order
  caller invokes the gate. `#checkMachineConfigure` still refuses only genuinely
  incapable bindings, so forks-for-grading passes at base wear.
- Caller chain: `configureMachineToolEntry` → `#checkMachineConfigure` (passes) →
  `advanceWorkOrder` → `#applyMachineWear` (base rate). Gate has zero callers.
- Before/after: wrong-attachment hours persist identically to correct use. Ledger/NAV:
  misuse is free.
- Evidence class: source-verified (data + helper verified; absence of caller verified).
- Fix: call `#constructAttachmentGate` in the configure/work-order validation path with
  the work-order sub-task, persist `misuseHours` on override, feed
  `#machineryNeglectUpliftPct`, emit a misuse alert naming `configure_machine`.
- Positive regression: correct attachment → silent pass, base wear.
- Negative regression: forks-for-grading booking → `WRONG_ATTACHMENT` refusal, or
  override → +25% hours persisted, alerted, quoted lower, surviving rollover.

### F-L2 (still open, narrowed) — Overload consequence unwired

- Severity: High.
- Finding: `src/farmbench/engine/application-constraints.ts#loaderOverloadWearUpliftPct`
  (bounded 0..1) and `#loaderTipHazardPct` exist as pure helpers with no callers; no
  work-order field verified to carry `actualLoadT`. Overloaded lifts wear at base rate.
- Caller chain: absent.
- Before/after: overloaded vs rated loads persist identically. Ledger/NAV: overload free.
- Evidence class: source-verified absence.
- Fix: capture `actualLoadT` on the work order, refuse past `LOADER_OVERLOAD_CODE` or
  apply the uplift in `#applyMachineWear`, roll tip hazard into
  `#recordViolation`/availability with an overload alert.
- Positive regression: rated loads run at base wear, no alert.
- Negative regression: 2x overload → uplifted wear, hazard event, liability,
  discounted resale, all persisting across rollover.

## Medium

### F-L5 (still open) — No hydraulic-fluid contamination path to water/crops

- Severity: Medium.
- Finding: spill settlement now reaches the field (`spreadFieldId`) but no writer
  carries hydraulic fluid into ditch water or crop quality with persistence and refusal.
- Evidence class: source-verified absence.
- Fix: contamination flag on field/water state set by spill/breakdown writers, consumed
  by crop-quality and sale/refusal gates, cleared only by paid remediation.
- Positive regression: clean operation → no flag, full grade.
- Negative regression: burst hose → flag persists, grades/refusals bite, remediation
  clears at cost.

### F-L6 (still open, narrowed) — Loader safety gate unwired

- Severity: Medium.
- Finding: `src/farmbench/engine/labor.ts#loaderOperatorSafetyGate` (training /
  condition / overload → availability + `injuryRiskPct`) exists with no verified
  caller; exposure still flows only through generic `#fatigueGainForHours` /
  `#recordViolation`.
- Evidence class: source-verified (helper verified, caller absent).
- Fix: call the gate at loader dispatch; persist injury/unavailability on failure with
  an alert naming training/repair recovery.
- Positive regression: qualified rested operator + rated load → available, base risk.
- Negative regression: untrained/fatigued + overload → incident, unavailability,
  liability, discounted capacity, all persisting.

### F-L7 (new) — Fire-cleanup settlement helper-only

- Severity: Medium.
- Finding: ignition and damage are live (`rollMachineFireIgnition` →
  `src/farmbench/engine/machinery.ts#applyMachineFireDamage` via Night and
  `src/farmbench/engine/events.ts`), but
  `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup` has no caller,
  so paid cleanup settlement is unwired.
- Evidence class: source-verified.
- Fix: call the cleanup settler from the Night/emergency path with a per-fire
  `onceKey`, posting cost once and marking history.
- Positive regression: protected parking/service → no fire, no charge.
- Negative regression: fire event → damage + one cleanup charge + history, settled once.

### F-L8 (new) — Custom-hire replacement quote helper-only

- Severity: Low (filed here for severity order; rank Low).
- Finding: `src/farmbench/engine/shop.ts#quoteCustomHireReplacement` and
  `src/farmbench/engine/scheduler/work-orders.ts#customHireWindowAvailable` have no
  verified callers, so the repair-vs-replace alternative is advisory.
- Evidence class: source-verified absence of caller.
- Fix: surface the quote in the repair decision tool with window availability, or
  document as intentional.
- Positive regression: serviced fleet → quote unused.
- Negative regression: grounded loader mid-season → quote names window and cost.

## Low

None beyond F-L8. No material schema/helper drift in the traced loader seams.

## Resolved since prior audit

- Prior F-L3 (no fire path) → RESOLVED: Night ignition roll plus catalog fire-event
  path both converge on `src/farmbench/engine/machinery.ts#applyMachineFireDamage`
  (`src/farmbench/engine/machinery-system.ts#createMachinerySystem`,
  `src/farmbench/engine/events.ts`), with condition/downtime/NAV coupling and
  per-event stamps.
- Prior F-L4 (no spill path) → RESOLVED: `src/farmbench/engine/machinery.ts#recordMachineSpill` /
  `#containMachineSpill` / `#cleanMachineSpill` plus Night
  `settleMachineSpills` in `src/farmbench/engine/machinery-system.ts#createMachinerySystem`
  (per-spill `onceKey`, `spreadFieldId`, operator exposure, paid cleanup, idempotent
  clean). Narrowed remainder (fluid→water/crop contamination) continues as F-L5.
- Prior F-L1/F-L2/F-L6 → NOT resolved, narrowed to wiring gaps (data + pure helpers
  added since prior audit; live callers still missing).
- Prior F-L5 → continues as F-L5 (unchanged).

## Verified as current (not findings)

- V-L1: `construct` on all four ids; loader fuel 5 L/h, 70 L tank, null attachment
  tanks (shared fuel path) — catalog rows + `#machineFuelBurnL` / `#fuelBurnAgainstReserve`.
- V-L2: `IMPLEMENT_INCOMPATIBLE` refusal for incapable/underpowered binding —
  `#checkMachineConfigure` via `#configureMachineToolEntry`.
- V-L3: durable construct effects with `lastConstructWorkOrderId` /
  `lastConstructMachineId` — `#applyStructureConstruction` / `#applyInfrastructureConstruction`.
- V-L4: wear/fuel/cold/breakdown/grounding/maintenance/lay-up loop — `#createMachinerySystem` family.
- V-L5: storm/flood writers reaching machines and assets — `#applyStructureWeatherDamage` /
  `#applyMachineStormDamage` / `#applyFloodAssetExposure`.
- V-L6: quoted, parts-delayed, downtime-charged repair + shop jobs + condition resale/auction —
  `#repairMachine` family, `#resaleValueAtCondition`, `#auctionSettlement`.
- V-L7: single-posting settlement under replay with invariants — `#postLedgerEntry`,
  `#computeNav`, `#assertStateInvariants`.
- V-L8 (new): catalog `ratedLoadT` / `suitableConstructTasks` + `ATTACHMENT_CONSTRUCT_SUITABILITY`
  data layer present as committed-artifact (behavior pending wiring).
