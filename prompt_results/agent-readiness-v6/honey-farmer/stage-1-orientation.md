# Stage 1 — Orientation (honey)

**Stage verdict:** Partially functional.

**Scope:** `get_apiary_quality`, `get_bee_treatment_guard`, `manage_bees inspect`, `get_observation`, `get_profit_levers`: colony strength, mite/withdrawal state, split readiness, winter risk, bloom calendar, buyer standing and enabling tools.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries`, `src/farmbench/tools/livestock/bees.ts#beesToolEntries` | source-verified | Apiary read/quality tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Read-only tools. |
| Handler | `src/farmbench/engine/bees.ts#deriveSplitReady` (211), `#deriveWinterRisk` (222) | source-verified | Readiness projections. |
| Engine mutation | `src/farmbench/engine/observe-views.ts:1450,1780` | source-verified | Apiary slice/alerts. |
| Scheduler / Night caller | `src/farmbench/engine/bees.ts#createApiarySystem` (708) | source-verified | Night colony system. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-foundation.ts:456` | source-verified | Colony-id uniqueness invariant. |
| Observation | `src/farmbench/engine/observe-views.ts:1451` | source-verified | `colonyId` and quality published. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | No orientation posting. |

## Positive path

`get_apiary_quality` and `get_observation` expose colony condition, mite load, smoke taint, siting hazard, queen status, split readiness, winter risk and withdrawal notices with enabling tools such as `manage_bees action:treat` and `action:feed`.

## Negative / guard path

Bloom-calendar and buyer-standing reads are source-verified but not runtime-probed; no full-functional claim is made. Colony id reuse (HNY-01) can corrupt later observations after any loss.

## Findings

- HNY-01 (Critical) affects orientation after colony loss — [findings-and-fixes.md](findings-and-fixes.md).
