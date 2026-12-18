# Stage 2 — Dynamics and live callers

Verdict: **fully functional** (with drift caveat WS-02, Low). Evidence class:
**source-verified**. No runtime probe.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed (E) | pass | Helper exported via `public/engine.ts`, `public/engine-production.ts`, `api-manifest.json`. |
| Reachable (R) | pass | Night system runs on every field carrying soil state. |
| Executed (X) | pass | `agronomy.ts#createAgronomySystem` is a live TickSystem in `engine/systems.ts`. |
| Effective (F) | pass | `field.weedSeedbank` and `herbicideCarryover` mutate persisted state; yield reads it. |
| Observable/recoverable (O) | pass | `weedRisk`, `weedManagementAlerts`. |
| Settled/durable (S) | pass | 0..1 clamp in helper + invariant on tick. |
| Repeatable/economical (P) | n/a | stage 8. |

## Evidence matrix

| Claim | Exact symbol / path | Evidence class |
|---|---|---|
| Growth `(escaped ? 0.06 : 0.01)×days` | `engine/soil.ts#advanceWeedSeedbank` L1276 | source-verified |
| Control `−0.18` term exists | `engine/soil.ts#advanceWeedSeedbank` L1277 | source-verified |
| Cover `−0.05×days` | `engine/soil.ts#advanceWeedSeedbank` L1278 | source-verified |
| Clamp 0..1, days validation | `engine/soil.ts#advanceWeedSeedbank` L1272–1279 | source-verified |
| Live Night writer | `engine/agronomy.ts#createAgronomySystem` L1481–1492, persist L1571–1572 | source-verified |
| Cadence 4 ticks/day → 1 day/tick-equivalent | `engine/agronomy.ts#AGRONOMY_TICKS_PER_DAY = 4` L444; `days: 1 / 4` L1491/L1496 | source-verified |
| Escape suppressed after control for 21 days | `engine/agronomy.ts#weededRecently` L451–474, `#WEED_CONTROL_FRESHNESS_DAYS = 21` L442; used L1473–1486 | source-verified |
| `controlled: true` only in advisory projection | `engine/soil.ts#projectWeedSeedbank` L1325–1331; grep: no other `controlled: true` caller | source-verified |
| Live control settlement path | `engine/crop-operations.ts#applyFieldOperationCompletion` L1800/L1816 via `application-constraints.ts#mechanicalSeedbankAfter` L1072–1084; `engine/spatial-nutrients-spray-health.ts#applySprayToZones` L872 | source-verified |
| Carryover decay live writer | `engine/agronomy.ts#createAgronomySystem` L1493–1497 via `soil.ts#decayHerbicideCarryover` L1338–1354 | source-verified |
| Public export | `public/engine.ts#advanceWeedSeedbank` L270; `public/engine-production.ts` L67; `api-manifest.json` L263 | source-verified |

## Complete trace

- **Public tool/action + schema:** no single "advance seedbank" agent tool — the
  dynamic is a system effect, not an action. The agent-facing surface is
  `get_field_status` / `get_observation` (reads) and `start_work_order` plus
  `activate_work_order` (control trigger, stage 4). Helper schemas are exported
  through `public/engine.ts`.
- **Registration/availability predicate:** `createAgronomySystem` is assembled
  by `engine/systems.ts#createStandardSystems`; runs on all fields.
- **Handler / engine mutation:** per field/tick,
  `current = field.weedSeedbank ?? 0.15`; `escaped = cropStand exists && !weededRecently && stage !== 'failed'`;
  `coverCrop = cropId in {cover_mix, alfalfa}`; `days = 1/4`; result written to
  `fields[i].weedSeedbank` at L1571. `herbicideCarryover` decayed on the same
  cadence and persisted at L1572. The comment at L1478–1480 states dynamics run
  on every field including unmanaged stands.
- **Scheduler/Night caller:** the agronomy system's `run` is invoked by
  `engine/tick.ts#runTick` (L102–104) through the standard system set;
  `context.completedClock` supplies day/phase.
- **Persisted state/invariants:** `assertFieldChemicalState` validates 0..1 on
  every tick (stage 1).
- **Observation/alert:** `stage`, `seedbank` and the advisory projection are in
  `weedRisk` (stage 6).
- **Ledger/NAV settlement:** none for the growth term; the resulting seedbank
  feeds `engine/yield.ts#soilMemoryYieldFactor` (L380–381) at harvest, so an
  unmanaged escape has a real yield consequence.
- **Drift caveat (WS-02, source-verified):** the `−0.18` control term is not
  applied by the Night writer — that call passes `controlled: false`. Control is
  realised as the one-shot `mechanicalSeedbankAfter` reduction at work-order
  completion plus the 21-day escape suppression. Do not report this as a dead
  helper: growth, cover, clamp and carryover decay are live.
- **Exact source symbol:** `engine/soil.ts#advanceWeedSeedbank`,
  `engine/agronomy.ts#createAgronomySystem`, `#weededRecently`,
  `engine/crop-operations.ts#applyFieldOperationCompletion`.
