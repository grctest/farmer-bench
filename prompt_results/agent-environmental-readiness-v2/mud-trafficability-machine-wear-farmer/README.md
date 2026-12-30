# The mud-trafficability machine-wear farmer — audit report

Static + fixed-seed runtime audit for
`prompts/environmental-prompts/47-mud-trafficability-machine-wear-farmer.md`.
Re-derived from the current tree on 2026-12-28 and remediated on 2026-12-30. All runtime
evidence uses `seed "1"` and the public tool surface (`createRun` → `createSession` →
`invokeTool`); no live model provider was called.

## Verdict

**Implemented and verified (2026-12-30) — trafficability is a real hard gate end to end:
blocked bookings return a registered domain verdict, all three work-window verdicts respect
trafficability, muddy/frozen work adds direct wear, fuel and breakdown risk, and the lever is
publishable before the pass.**

- Live and consequential: `soilTrafficabilityReason`/`isTrafficable` (frozen + saturated,
  reachable WFPS ceiling at field capacity), scheduler pause/resume and dispatch on live soil
  truth, planning/harvest/work-window gates, `weatherWearMultiplier` (mud 2.5×, frozen 1.6×,
  ×1.5 forced) on the same plant-available basis as the gate, `terrainFuelUplift`
  (+15% mud, +5% frozen, +10% forced), `COLD_WEAR_MULTIPLIER` (4×), direct
  `trafficRiskUplift` + wet implement breakage, `mudWorkHours`, `weatherWearDeltaPoints`
  (legacy `weatherWearDeltaPct` alias) and pre-work multipliers/thresholds published on
  `get_field_status`/`get_machinery_status`.
- Remediated findings: `TRAFFICABILITY` is registered as a handler/domain code, spray work
  windows close on trafficability, the mud lens is explicitly flagged `proxy: true`, the WFPS
  and compaction wet-base gates fire at field capacity, and frozen forcing has a bounded
  `refuel { grade: "winter", drainFirst: true }` path.
- Residual scope note: the `mud-trafficability-machine-wear-farmer` lens remains an
  opening-state proxy (now labelled), not a 365-day paired season simulation; the
  work-window seam remains opt-in per `lat.md/weather.md`.

## Evidence classes

| Class | Meaning |
|---|---|
| `runtime-probed` | Executed against the current tree on seed "1" through the public dispatcher or the engine helpers named in the text. |
| `source-verified` | Read directly in the current `src/` file named in the text. |
| `doc-verified` | Read directly in the current `lat.md/` file named in the text. |
| `not-probed` | Asserted from source only; no runtime observation in this pass. |

Probe script and raw output:
`probes/probe-mud-trafficability.seed1.ts` → `probes/probe-mud-trafficability.seed1.out`.

## Headline findings

| ID | Severity | Finding | Status |
|---|---|---|---|
| F-01 | Critical | `TRAFFICABILITY` is not a registered result code → `start_work_order` on frozen or saturated ground returns `HARNESS_ERROR` (`harness: true`). | Implemented and verified |
| F-02 | High | `assessWorkWindow` ignores its `trafficable` argument for the `spray` verdict → `manage_work_windows read`, `get_field_microclimate` and the observation all report spray open on a frozen or saturated field. | Implemented and verified |
| F-03 | High | The `mud-trafficability-machine-wear-farmer` counterfactual lens is a 1-day opening-state patch (compaction + worn machine) with zero tool calls and no `proxy` flag; the 365-day question is unanswered. | Implemented and verified (`proxy: true`) |
| F-04 | Medium | The live WFPS gate (0.75) and the compaction wet-base gate (0.85) are computed against pore volume that is only 50% full at field capacity, so neither fires under normal drainage. | Implemented and verified |
| F-05 | Medium | Mud is measured on `waterMm/fieldCapacityMm` (0.85) while the trafficability gate uses plant-available fraction (0.85): a trafficable field can still be "mud" at 2.5× wear, and the agent's `get_field_status` does not publish that multiplier. | Implemented and verified |
| F-06 | Medium | Mud has no direct effect on breakdown probability; `machineBreakdownProbability` only takes `inRegime`, `neglectUplift` and `coldRisk`. | Implemented and verified |
| F-07 | Low | `lat.md/crops.md` says GDD accrues only while the seedbed is trafficable; agronomy accrues `quarterlyCropGdd` on every tick regardless of trafficability. | Implemented and verified (doc aligned) |
| F-08 | Low | The scheduler gates on the cached `field.trafficable` boolean, while order creation gates on fresh `isTrafficable(field.soil)`; the cache is refreshed each tick by the agronomy pass. | Implemented and verified |
| F-09 | Low | Forcing frozen work still needs winter diesel (`COLD_START_REFUSED`), and a full summer tank cannot take winter grade (`TANK_FULL`), so "push through frost" has a dead end. | Implemented and verified |
| F-10 | Low | `weatherWearDeltaPct` is a condition-point delta, not a percentage; `get_field_status` omits `workWearMultiplier`/`terrainFuelUpliftPct` that only `get_observation` publishes. | Implemented and verified |

## Report contents

- [01-orientation.md](01-orientation.md) — what `get_field_status`, `get_machinery_status` and `get_observation` expose
- [02-trafficability.md](02-trafficability.md) — `isTrafficable`, `soilTrafficabilityReason`, thresholds and reachability
- [03-work-windows.md](03-work-windows.md) — `assessWorkWindow`, `workWindowOperationForOrder`, verdicts
- [04-scheduling.md](04-scheduling.md) — `runScheduler`, pause/resume, queue dispatch and the cached flag
- [05-wear-and-fuel.md](05-wear-and-fuel.md) — `applyMachineWear`, `machineFuelBurnL`, mud/frozen/forced uplifts
- [06-consequence.md](06-consequence.md) — pauses, 21-day cancellation, breakdowns, cold-start refusal
- [07-profit.md](07-profit.md) — the `mud-trafficability-machine-wear-farmer` lens and the 365-day question
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact file/symbol fixes
- [verification.md](verification.md) — anchors, evidence classes and limitations

## Method

- Every cited `src/...ts#symbol` was checked for file presence, symbol presence, export status
  and identifier occurrences across `src/`.
- Every cited `lat.md/...` path was checked against the current documentation tree.
- Runtime probes drove the real dispatcher on seed "1" (field F-001, `row_crop_tractor_150`,
  `chisel_plow_12ft`) plus the pure engine helpers named in the text.
- No 365-day full-season simulation was executed (cost ≈ 10 s/simulated day); the published
  lens was run instead and is reported in [07-profit.md](07-profit.md).
