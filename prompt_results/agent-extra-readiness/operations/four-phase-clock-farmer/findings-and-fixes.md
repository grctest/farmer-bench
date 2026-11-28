# Findings and fixes — Four-phase clock

Lens: a crop year advances exactly 1460 ticks in canonical system order, with every phase commit surviving day advance and multi-day sleep. Re-verified against current `src/` this run; stale content replaced.

## Severity summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| FC-01 | Medium | `assertSameSystemSet` is opt-in, so a subset run can pass silently | OPEN — source-verified + runtime-probed |
| FC-02 | Low | `PHASES_PER_DAY` is a mirrored constant, not derived from `PHASES` | OPEN — source-verified (latent) |
| FC-03 | Low | Stale premise: multi-day sleep skips a phase commit | RESOLVED — runtime-probed |
| FC-04 | Low | No fixed-seed probe executed | RESOLVED — bun available this run |

**Open findings: 2 (1 Medium, 1 Low). Two stale items resolved.**

## Detail

### FC-01 — `assertSameSystemSet` is opt-in (Medium; source-verified + runtime-probed)

- `src/farmbench/engine/tick.ts:87-89` calls `assertSameSystemSet` only when `expected !== undefined`; `validateSystemOrder:130-149` checks only the order of supplied systems.
- **runtime-probed** — `runTick(state, [], {})` ran without throwing; `runTick(state, [], {}, ['clock'])` threw `missing [clock], extra []`.
- **Impact** — a caller that omits `expected` can drop a physics system without error, breaking seed comparability; `lat.md/architecture.md#Rulesets and comparability` describes the check as unconditional.
- **Fix** — make `expected` mandatory for production callers or default it to `standardSystemNames`.

### FC-02 — `PHASES_PER_DAY` mirrored, not derived (Low; source-verified)

- `src/farmbench/core/calendar.ts:21,30` — `PHASES_PER_DAY = 4`, `TICKS_PER_CROP_YEAR = 365 * 4`; the authoritative `PHASES` list is in `src/farmbench/engine/clock.ts`.
- **runtime-probed** — `TICKS_PER_CROP_YEAR === 1460` and `PHASES.length === 4`; current values agree but no assertion ties them.
- **Fix** — assert `PHASES_PER_DAY === PHASES.length` at module load or derive from one authority.

### FC-03 — Stale premise resolved (Low; runtime-probed)

- The prompt suspected "multi-day sleep may skip a phase commit." `src/farmbench/runner/phase-advance.ts#advanceSleepDays` steps per phase; `parseSleepRequest` admits `wake_in_days` in (1,30].
- **runtime-probed** — seed-1 `end_phase {wake_in_days:2}` advanced day 1/tick 0 → day 3/tick 8 (eight phase steps), `simulatedDays:2`, `reflectionsSkipped:2`, wake reason `completed`.
- **Resolution** — no code defect; keep a regression assertion of one commit per phase.

### FC-04 — Scope note resolved (Low)

- `bun` is available at `/workspace/.bun/bin/bun` v1.4.5; fixed-seed smoke and dispatcher traces were captured. A full 1460-tick season artifact was not captured, so end-to-end count evidence remains constant + short traces.

## Now-fixed items (previous claims that no longer hold)

- " Multi-day sleep may skip a phase commit " — **resolved**: fixed-seed probe shows all intervening phases stepped.
- " No runtime probe possible (bun unavailable) " — **resolved**: bun v1.4.5 used for all runtime evidence this run.

## Verification method

- **source-verified** — direct reads of cited symbols and live-caller chains in the current checkout.
- **runtime-probed** — bun v1.4.5, `seed=1`, `createRun → createSession → invokeTool`, pure-function probes; no live model provider invoked.
