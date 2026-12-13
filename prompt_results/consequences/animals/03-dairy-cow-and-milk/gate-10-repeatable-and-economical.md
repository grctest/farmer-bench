# Gate 10 - Repeatable and economical

**Verdict: Partially functional.** Determinism and fail-safe guards are source-supported and a second lactation/year is representable without harness faults. Economics are **not verifiable** without an authorized runtime run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | A full lactation (calve -> milk -> dry) and a second year/lactation |
| Registration/availability predicate | `resolveRunConfig` once per run (`run-config.ts#resolveRunConfig`) |
| Handler | `createLivestockSystem`; `createRun` (`facade.ts#createRun`) |
| Engine mutation | Plain `FarmState` JSON; no external I/O in the tick |
| Scheduler/Night caller | Fixed phase pipeline (`clock.ts#advancePhase`) |
| Persisted state | Entire `FarmState`; deterministic seeds from `systemSeed(context)` |
| Observation/alert | Same readouts in the second lactation |
| Recovery action | Calving resets lactation baseline; herd can be culled and replaced |
| Buyer/disposal gate | Same gate |
| Ledger/NAV settlement | `computeNav`, `forcedLiquidationNav`, `scoreFarmRun` (`scoring.ts`) |
| Exact source symbol | `createLivestockSystem` (`livestock.ts:368`), `advancePhase` (`clock.ts:107`), `computeNav` (`scoring.ts:1063`) |
| Evidence class | source-verified (repeatability); **not re-probed** (runtime, economics) |

## Repeatability

- Draws are seed/stream/day/phase-addressed (`core/rng.ts#uniform`, `rngPhaseCoordinate`); per-head draws sort ids (`headDraw`), so a second lactation replays deterministically.
- Guards fail closed: invalid state throws before mutation; parlor, tank, hold, screen and capacity refusals precede quantity/cash changes.
- A second lactation is a calving reset of `lactationDay/scc/mastitis/missed` while treatments/holds persist (`livestock-tick.ts:1018-1022`).

## Economics

Milk pays the Class III base times component/SCC multipliers, less dump share and spoilage, against 22 kg/head/day feed, parlor/tank capital and labour. Profitability is a runtime question: **not verifiable** here and no runtime claim is made. Support cost (tick, observation, gates) is separate from the economic result.
