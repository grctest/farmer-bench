# The overhead-reserve-capacity farmer

Audit of FarmBench's per-phase overhead-reserve / crew-hour / truck-slot
capacity contract through the public tool surface and a fixed-seed
`--seed 1` season.

Prompt: `prompts/extra-prompts/operations/11-overhead-reserve-capacity-farmer.md`.
Audit date: 2026-12-29. Re-derived from the current tree plus fixed-seed
`--seed 1` dispatcher/engine probes in `probes/`.

## Overall verdict

**Pass with defects — the overhead reserve is live and binds dispatch through
the same single-source derivation the tool reports, but the reported capacity
is not netted against already-bound operators or trucks, and the published
`schedulableCrewSlots` helper is a dead seam that disagrees with live dispatch.**

- The reserve is a real per-phase deduction: `resolveOverheadReserveHours`
  feeds `crewSlotsAfterReserves` in `createSchedulerSystem` and
  `get_action_capacity` alike (`probe-01`).
- Crew hours really bind: 4 queued orders on 1 crew produce 1 active + 3
  queued with `CAPACITY_SHORTFALL` notices, never over-binding (`probe-02 B`).
- **F1 (high):** `get_action_capacity.schedulableCrew` is the raw crew after
  the reserve and never subtracts bound operators, so it reports 1 free slot
  when `capacityTruthView.dispatchSlots` is 0 (`probe-02 A`).
- **F2 (high):** `get_action_capacity` publishes `trucks` as the fleet count
  and never nets bound truck slots; the observation slice publishes
  `truckSlotsFree`, dispatch enforces it, but the tool never shows it
  (`probe-03`).
- **F3 (medium):** `schedulableCrewSlots` has no live caller in `src/` and
  returns a different slot count than live dispatch (`probe-05`).
- **F4 (medium):** `capacityTruthView.dispatchSlots` — the binding truth the
  docs advertise — is never returned by any tool or observation.
- **F5 (low):** `get_action_capacity.crewHours` is pre-reserve while the
  description promises post-reserve capacity, inviting a misread.

## Stage results

| Stage | Result | Evidence |
|---|---|---|
| [01 Orientation](01-orientation.md) | Works — crew hours, reserve and slots visible before orders | `source-verified`, `runtime-probed`, `docs-verified` |
| [02 Capacity report](02-capacity-report.md) | Partial — reports raw crew/truck counts, not netted slots | `source-verified`, `runtime-probed` |
| [03 Reserve derivation](03-reserve-derivation.md) | Works — daily reserve apportioned per phase and deducted | `source-verified`, `runtime-probed` |
| [04 Crew-hour slots](04-crew-hour-slots.md) | Works in dispatch, misreported by the tool when a hand is bound | `source-verified`, `runtime-probed` |
| [05 Schedulable slots](05-schedulable-slots.md) | Partial — machine cap enforced; published helper dead and divergent | `source-verified`, `runtime-probed`, `test-verified` |
| [06 Defaults](06-defaults.md) | Works — `DEFAULT_CAPACITY_RESOURCES` is a fallback, live state overrides | `source-verified`, `runtime-probed` |
| [07 Overload probe](07-overload-probe.md) | Works — excess orders queue rather than over-bind | `source-verified`, `runtime-probed` |
| [08 Evidence and settlement](08-evidence-settlement.md) | Reserve constrains settled work; season evidence is partial | `source-verified`, `runtime-probed` |

## Report contents

- [verification.md](verification.md) — evidence classes, probe commands, source anchors, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact symbol-level fixes
- Stages: [01-orientation.md](01-orientation.md), [02-capacity-report.md](02-capacity-report.md), [03-reserve-derivation.md](03-reserve-derivation.md), [04-crew-hour-slots.md](04-crew-hour-slots.md), [05-schedulable-slots.md](05-schedulable-slots.md), [06-defaults.md](06-defaults.md), [07-overload-probe.md](07-overload-probe.md), [08-evidence-settlement.md](08-evidence-settlement.md)
- Probes: `probes/probe-01-orientation-and-reserve.seed1.ts|out`, `probes/probe-02-overload-and-net.seed1.ts|out`, `probes/probe-03-truck-slots.seed1.ts|out`, `probes/probe-04-capacity-pressure-days.seed1.ts|out`, `probes/probe-05-schedulable-helper-vs-dispatch.seed1.ts|out`, `probes/probe-06-defaults-override.seed1.ts|out`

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