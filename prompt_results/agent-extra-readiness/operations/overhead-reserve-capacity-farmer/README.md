# The overhead-reserve-capacity farmer

Audit of FarmBench's per-phase overhead-reserve / crew-hour / truck-slot
capacity contract through the public tool surface and a fixed-seed
`--seed 1` season.

Prompt: `prompts/extra-prompts/operations/11-overhead-reserve-capacity-farmer.md`.
Audit date: 2026-12-29. Re-derived from the current tree plus fixed-seed
`--seed 1` dispatcher/engine probes in `probes/`. Fixes re-verified 2026-12-31.

## Overall verdict

**Pass — all five audit findings are fixed on the current tree. The overhead
reserve is live and binds dispatch through the same single-source derivation
the tool reports, and `get_action_capacity` now nets the reported operator and
truck slots against live bindings, surfaces the binding `dispatchSlots`, and
distinguishes raw phase crew hours from the post-reserve budget.**

- The reserve is a real per-phase deduction: `resolveOverheadReserveHours`
  feeds `crewSlotsAfterReserves` in `createSchedulerSystem` and
  `get_action_capacity` alike (`probe-01`).
- Crew hours really bind: 4 queued orders on 1 crew produce 1 active + 3
  queued with `CAPACITY_SHORTFALL` notices, never over-binding (`probe-02 B`).
- **F1 (high) — fixed:** `get_action_capacity.schedulableCrew` /
  `schedulableBindableCrew` now subtract bound operators (`boundOperators`),
  so the tool reports 0 free slots when `capacityTruthView.dispatchSlots` is 0
  (`probe-02 A`, `probe-07`).
- **F2 (high) — fixed:** `get_action_capacity` publishes `truckSlots`,
  `truckSlotsBound` and `truckSlotsFree`, matching the observation slice and
  dispatch (`probe-03`, `probe-07`).
- **F3 (medium) — fixed:** `schedulableCrewSlots` now uses the same
  `availableCrewHours` budget as dispatch and matches `crewSlotsAfterReserves`
  / `availableSlotsFor` (`probe-05`).
- **F4 (medium) — fixed:** `get_action_capacity` now returns `dispatchSlots`,
  the binding truth dispatch uses (`probe-07`).
- **F5 (low) — fixed:** `get_action_capacity` now also returns
  `phaseCrewHours` and its description names `availableCrewHours` as the
  post-reserve budget (`probe-07`).

Details and evidence: [findings-and-fixes.md](findings-and-fixes.md) §
"Implementation status (post-fix verification, 2026-12-31)".

## Stage results

| Stage | Result | Evidence |
|---|---|---|
| [01 Orientation](01-orientation.md) | Works — crew hours, reserve and slots visible before orders | `source-verified`, `runtime-probed`, `docs-verified` |
| [02 Capacity report](02-capacity-report.md) | Fixed — reports netted operator/truck slots and `dispatchSlots` | `source-verified`, `runtime-probed`, `test-verified` |
| [03 Reserve derivation](03-reserve-derivation.md) | Works — daily reserve apportioned per phase and deducted | `source-verified`, `runtime-probed` |
| [04 Crew-hour slots](04-crew-hour-slots.md) | Works — dispatch and tool both report net free operator slots | `source-verified`, `runtime-probed`, `test-verified` |
| [05 Schedulable slots](05-schedulable-slots.md) | Fixed — helper matches dispatch math; `dispatchSlots` surfaced | `source-verified`, `runtime-probed`, `test-verified` |
| [06 Defaults](06-defaults.md) | Works — `DEFAULT_CAPACITY_RESOURCES` is a fallback, live state overrides | `source-verified`, `runtime-probed` |
| [07 Overload probe](07-overload-probe.md) | Works — excess orders queue rather than over-bind | `source-verified`, `runtime-probed` |
| [08 Evidence and settlement](08-evidence-settlement.md) | Reserve constrains settled work; season evidence is partial | `source-verified`, `runtime-probed` |

## Report contents

- [verification.md](verification.md) — evidence classes, probe commands, source anchors, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact symbol-level fixes
- Stages: [01-orientation.md](01-orientation.md), [02-capacity-report.md](02-capacity-report.md), [03-reserve-derivation.md](03-reserve-derivation.md), [04-crew-hour-slots.md](04-crew-hour-slots.md), [05-schedulable-slots.md](05-schedulable-slots.md), [06-defaults.md](06-defaults.md), [07-overload-probe.md](07-overload-probe.md), [08-evidence-settlement.md](08-evidence-settlement.md)
- Probes: `probes/probe-01-orientation-and-reserve.seed1.ts|out`, `probes/probe-02-overload-and-net.seed1.ts|out`, `probes/probe-03-truck-slots.seed1.ts|out`, `probes/probe-04-capacity-pressure-days.seed1.ts|out`, `probes/probe-05-schedulable-helper-vs-dispatch.seed1.ts|out`, `probes/probe-06-defaults-override.seed1.ts|out`, plus the post-fix surface probe `probes/probe-07-postfix-surface.seed1.ts|out` and the `*.postfix.seed1.out` re-runs of probes 01/02/03/05.
- Regression coverage: `tests/unit/engine/overhead-reserve-capacity-regression.test.ts` (F1–F5, 6 tests).

## Method

- Evidence classes: `source-verified`, `runtime-probed` (fixed-seed dispatcher
  and engine probes), `test-verified`, `docs-verified`.
- Every stage is traced through the live caller chain, not just the published
  helper: `get_action_capacity` ↔ `runScheduler` ↔ `activateOperationWorkOrder`
  all read `capacityResourcesForState` + `resolveOverheadReserveHours` +
  `crewSlotsAfterReserves`.
- A full live 365-day dispatcher season was attempted and halted (~0.2–10 s
  per simulated day); the fixed-seed 5-day dispatcher capacity-pressure probe
  (`probe-04`), the engine probes and the committed reference artifact stand
  in for year-scale evidence. The limitation is restated in
  [verification.md](verification.md).