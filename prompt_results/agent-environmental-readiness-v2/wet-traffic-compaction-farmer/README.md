# Prompt: The wet-traffic-compaction farmer

Audit report for [`prompts/environmental-prompts/61-wet-traffic-compaction-farmer.md`](../../../prompts/environmental-prompts/61-wet-traffic-compaction-farmer.md), re-derived on 2026-12-29 against the current tree with fixed-seed runtime probes plus source verification.

## Verdict

**Agent-ready — the wet-traffic compaction loop is live on the default shipped surface.**

All sixteen findings in [findings-and-fixes.md](findings-and-fixes.md) are implemented and verified at the root cause (2026-12-30). The bounded model (`compactionUplift`, `compactionAfterPass`, `compactionYieldFactor`, `soilGradingQualityFactor`) and the trafficability gate remain coherent as pure functions, and the defects that previously left the loop dead are closed:

- `machinePhysicsForOrder` resolves the last bound machine and the catalog implement-weight floor, so a live till pass writes compaction (`0.2814` on the seed-1 wet probe);
- zoned plant and zoned till completions write a single field-level compaction debit (the shipped opening field is zoned);
- the wet-uplift branch is reachable from a valid `SoilState` (PAW fraction drives the same threshold as the trafficability gate; field capacity now yields `wetBase 0.15`, `uplift 0.1764`);
- the deep-rip branch (`deep_till`) is creatable through the public `start_work_order` schema and permitted on `no_till`;
- an agent that obeys the trafficability gate receives a clean `PRECONDITION_FAILED` / `WORK_WINDOW_CLOSED` refusal instead of a `HARNESS_ERROR`;
- `get_soil_report` and `get_field_status` publish the compaction projection, and `manage_work_windows` reports spray trafficability.

- Evidence class: **runtime-probed** (seed `1`, public dispatcher) + **source-verified** + **unit-tested**.
- Runtime probe: `probes/probe-wet-traffic-compaction.seed1.ts` → `probes/probe-wet-traffic-compaction.seed1.out` (historical audit capture).
- Implementation re-check: targeted dispatcher evidence is recorded in [verification.md](verification.md) and the Implementation status table in [findings-and-fixes.md](findings-and-fixes.md).
- No live model provider was invoked.

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors cited by prompt | 5/5 resolve, exported and called |
| Cited source files | 6/6 present |
| lat.md references cited by prompt | 5/5 resolve |
| Runtime probes run (seed 1) | 8 dispatcher scenarios + pure-function checks |
| Wet field refused without override | Yes — `start_work_order` returns `PRECONDITION_FAILED` / `WORK_WINDOW_CLOSED` (`reason: TRAFFICABILITY`) |
| Trafficability decision has a cost | Yes — forced pass wear ×3.75 and fuel +25% at field capacity |
| Live till pass writes compaction | **Yes** — `0.2814` (seed-1 wet probe) |
| Live zoned planting writes compaction | **Yes** — `0.3264` on the shipped zoned field |
| Deep-rip order creatable through public tool | **Yes** — `OK`, `effectData.kind: 'deep_till'` |
| Wet uplift reachable | **Yes** — PAW fraction drives the threshold; field capacity yields `wetBase 0.15`, `uplift 0.1764` |
| Compaction reaches harvest value | **Yes** (source-verified) — `soilGradingQualityFactor` multiplies `settledValueFactor` |
| Cell infiltration modifier reaches field water | **Yes** — scalar `updateSoilWithFlux` mirrors `1 - 0.5 * compaction01` |
| Paired compaction counterfactual lens | **Yes** — `COUNTERFACTUAL_SPECS` includes `wet-traffic-compaction-farmer` |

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
