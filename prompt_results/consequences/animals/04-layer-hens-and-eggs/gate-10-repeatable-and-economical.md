# Gate 10 - Repeatable and economical

**Verdict: Partially functional.** Determinism and fail-safe guards are source-supported and a second lay cycle/molt is representable. Economics are **not verifiable** without an authorized runtime run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | A full lay cycle, a forced molt, then a second year |
| Registration/availability predicate | `resolveRunConfig` once per run (`run-config.ts#resolveRunConfig`) |
| Handler | `createLivestockSystem`; `createRun` (`facade.ts#createRun`) |
| Engine mutation | Plain `FarmState` JSON; no external I/O |
| Scheduler/Night caller | Fixed phase pipeline (`clock.ts#advancePhase`) |
| Persisted state | Entire `FarmState`; deterministic seeds from `systemSeed(context)` |
| Observation/alert | Same readouts after the molt |
| Recovery action | Molt resets persistency; flock can be culled and replaced |
| Buyer/disposal gate | Same gate |
| Ledger/NAV settlement | `computeNav`, `forcedLiquidationNav`, `scoreFarmRun` (`scoring.ts`) |
| Exact source symbol | `createLivestockSystem` (`livestock.ts:368`), `advancePhase` (`clock.ts:107`), `startForcedMolt` (`poultry.ts:587`) |
| Evidence class | source-verified (repeatability); **not re-probed** (runtime, economics) |

## Repeatability

- Draws are seed/stream/day/phase-addressed; per-head draws sort ids first (`headDraw`). No wall clock or provider is read.
- Guards fail closed: `collect_eggs` refuses a second same-day claim, a molt refuses `ALREADY_MOLTING`, and invalid quantities throw before mutation.
- A second lay cycle after molt is representable: `moltDay` clears after `MOLT_RECOVERY_DAYS = 45` and shell quality recovers by 4 (`poultry.ts:845-860`).

## Economics

Egg value is the catalog dozen price times shell/housing multipliers times volume; costs are feed, chores, housing and labour. Profitability over a season is a runtime question: **not verifiable** here and no runtime claim is made. Support cost (tick, observation, gates) is separate from the economic result.
