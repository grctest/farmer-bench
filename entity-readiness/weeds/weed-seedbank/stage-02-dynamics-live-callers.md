# Stage 2 — Dynamics and live callers — `weed-seedbank`

`advanceWeedSeedbank` is genuinely live in the nightly agronomy pass: growth `(escaped ? 0.06 : 0.01)×days`, control `−0.18`, cover `−0.05×days`, clamped 0..1. The caller passes `days = 1/AGRONOMY_TICKS_PER_DAY` with `AGRONOMY_TICKS_PER_DAY = 4`, so per-day growth is the advertised 0.06 on escaped fields.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Helper formula matches prompt | source-verified | PASS | src/farmbench/engine/soil.ts#advanceWeedSeedbank:1131-1148 |
| Live caller in `agronomy.ts` writes persisted field state | source-verified | PASS | src/farmbench/engine/agronomy.ts:871-884, 962-963, 1155-1158 |
| `days = 1/AGRONOMY_TICKS_PER_DAY`, constant is 4 | source-verified | PASS | src/farmbench/engine/agronomy.ts:882, #AGRONOMY_TICKS_PER_DAY:226 |
| `escaped` true only on a planted, unweeded, non-failed stand | source-verified | PASS | src/farmbench/engine/agronomy.ts:874-878 |
| `coverCrop` true only for `cover_mix`/`alfalfa` stands | source-verified | PASS | src/farmbench/engine/agronomy.ts:879-881 |
| Bare/unmanaged fields skip the update | source-verified | PARTIAL | src/farmbench/engine/agronomy-field-weather.ts:114-117 |

## Full trace

- **Public tool/action + exact schema.** No direct seedbank mutation tool; dynamics are a Night system effect. `start_work_order` creates the control pass that flips `controlled` via `weededRecently` (agronomy.ts:866-870).
- **Registration and availability predicate.** The agronomy system is a fixed member of the canonical system set; no tool registration is involved. `runTick` requires the exact expected system set (`validateSystemOrder`, `assertSameSystemSet`) so no caller can omit the weed dynamics.
- **Handler.** Agronomy `createAgronomySystem` field loop (agronomy.ts:751-890) computes `weedControl`, then calls `advanceWeedSeedbank`.
- **Engine mutation.** Returned value is stamped into the next field object at agronomy.ts:962-963 and :1155-1158, so it persists into the next tick.
- **Scheduler/Night caller.** `runTick` (tick.ts:80-106) advances the clock then runs systems in order; clock advances 4 phases/day (src/farmbench/engine/clock.ts:118-130), hence 4 agronomy calls/day.
- **Persisted state and invariants.** `field.weedSeedbank`; `assertStateInvariants` runs after every tick (tick.ts:102-104) but does not bound this field (invariants.ts:452-460).
- **Observation/alert.** No alert on growth; the stage band in observation is recomputed from the persisted value each day.
- **Ledger/NAV settlement.** Dynamics themselves post no cash; the value is consumed by `fieldPestQuality` (agronomy.ts:490, 525, 1060) and `soilMemoryYieldFactor` (agronomy.ts:1154).
- **Exact source symbols.** soil.ts#advanceWeedSeedbank:1131-1148; agronomy.ts#AGRONOMY_TICKS_PER_DAY:226, :866-884, :962-963, :1040-1076, :1154-1158; agronomy-field-weather.ts:114-117; tick.ts#runTick:80-106; clock.ts:118-130.
- **Evidence class.** source-verified; runtime not re-probed.

## Gate notes

Exposed n/a (system effect). Reachable PASS. Executed PASS. Effective PASS (quality penalty is live). Observable PARTIAL. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Fully functional for the live helper**; the only caveats are the unmanaged-field skip and the missing field-level bound, not a broken caller chain.
