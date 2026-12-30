# Prompt: The wet-traffic-compaction farmer

Audit report for [`prompts/environmental-prompts/61-wet-traffic-compaction-farmer.md`](../../../prompts/environmental-prompts/61-wet-traffic-compaction-farmer.md), re-derived on 2026-12-29 against the current tree with fixed-seed runtime probes plus source verification.

## Verdict

**Not agent-ready — the wet-traffic compaction loop exists in engine helpers but is dead on the default live surface.**

The bounded model (`compactionUplift`, `compactionAfterPass`, `compactionYieldFactor`, `soilGradingQualityFactor`) and the trafficability gate are implemented and coherent as pure functions. On the actual shipped run, however:

- the till completion path receives no implement weight because `completeWorkOrder` releases `machineId` before `applyFieldOperationCompletion` runs (`machinePhysicsForOrder` reads only `order.machineId`);
- the default opening field is zoned (two zones + 1 m grid), so `plant` orders settle through the per-zone DE commit, which never writes `compaction`;
- the wet-uplift branch (WFPS ≥ 0.85) is unreachable from any valid `SoilState` (`assertSoilState` caps `waterMm` at field capacity → max WFPS 0.462–0.578);
- the deep-rip branch (`deep_till`, the only relief for `deepCompaction` and `rootingDepthCm`) cannot be created through the public `start_work_order` schema;
- an agent that tries to till a wet field without override receives a `HARNESS_ERROR` (`unregistered result code TRAFFICABILITY`) instead of a clean refusal.

- Evidence class: **runtime-probed** (seed `1`, public dispatcher) + **source-verified** + **unit-tested**.
- Runtime probe: `probes/probe-wet-traffic-compaction.seed1.ts` → `probes/probe-wet-traffic-compaction.seed1.out`.
- No live model provider was invoked.

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors cited by prompt | 5/5 resolve, exported and called |
| Cited source files | 6/6 present |
| lat.md references cited by prompt | 5/5 resolve |
| Runtime probes run (seed 1) | 8 dispatcher scenarios + pure-function checks |
| Wet field refused without override | Yes — but `start_work_order` returns unregistered `TRAFFICABILITY` → `HARNESS_ERROR` |
| Trafficability decision has a cost | Yes — forced pass wear ×3.75 and fuel +25% at field capacity |
| Live till pass writes compaction | **No** — `compactionAfter: null`; direct bound-order control writes `0.0491` |
| Live zoned planting writes compaction | **No** — `compactionAfter: null`; unzoned control writes `0.0187` |
| Deep-rip order creatable through public tool | **No** — `VALIDATION_ERROR` (additional properties) |
| Wet uplift (WFPS ≥ 0.85) reachable | **No** — max WFPS at field capacity 0.578 |
| Compaction reaches harvest value | **Yes** (source-verified) — `soilGradingQualityFactor` multiplies `settledValueFactor` |
| Cell infiltration modifier reaches field water | **No** — grid raster only; reaches yield only via grid `qDay` |
| Paired compaction counterfactual lens | **No** — no dedicated spec in `COUNTERFACTUAL_SPECS` |

## Report contents

- [verification.md](verification.md) — anchors, files, lat.md references, probe transcript and test run
- [01-orientation.md](01-orientation.md) — `get_field_status`, `get_observation`, `get_soil_report` reads
- [02-wet-window-decision.md](02-wet-window-decision.md) — `manage_work_windows`, trafficability gate, forced-pass cost, mid-order pause
- [03-compaction-debit.md](03-compaction-debit.md) — `compactionUplift`, stamped weight, persistence
- [04-relief.md](04-relief.md) — tillage, deep ripping, freeze-thaw, rooting
- [05-consequence.md](05-consequence.md) — `compactionYieldFactor`, harvest value, cell infiltration
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes

## Method and evidence classes

- `runtime-probed` — executed through `createRun` + `createSession` + `invokeTool` on the public dispatcher surface with `seed: '1'`; the probe file and its JSON output live in `probes/`.
- `source-verified` — traced every cited symbol and caller in current `src/`.
- `unit-tested` — ran the focused compaction/tillage tests under `tests/unit/engine/`.
- `derived` — conclusions from the combination of probe output and source.
- `not-verified` — could not be exercised through the public surface (e.g. deep-rip order creation).
