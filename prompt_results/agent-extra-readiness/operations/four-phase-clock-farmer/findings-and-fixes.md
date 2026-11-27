# Findings and fixes — Four-phase clock

Lens: a crop year advances exactly 1460 ticks in canonical system order, with every phase commit surviving day advance and multi-day sleep.

## Severity summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| FC-01 | Medium | `assertSameSystemSet` is opt-in, so a subset run can pass silently | Source-verified |
| FC-02 | Medium | `PHASES_PER_DAY` is a mirrored constant, not derived from `PHASES` | Source-verified |
| FC-03 | Low | Stale claim: multi-day sleep does not skip a phase commit | Source-verified (claim corrected) |
| FC-04 | Low | No fixed-seed 365-day trace was captured in this environment | Scope note |

## Detail

### FC-01 — `assertSameSystemSet` is opt-in, so a subset run can pass silently (Medium; Source-verified)

**Evidence:**

- `src/farmbench/engine/tick.ts:80-89` — `runTick` calls `assertSameSystemSet(systems, expected)` only when `expected !== undefined`.
- `tick.ts:113-127` — `assertSameSystemSet` throws exact missing/extra names; `validateSystemOrder` (`tick.ts:130-149`) only checks order of systems actually supplied.
- `lat.md/architecture.md#Rulesets and comparability` claims `runTick` throws on system-set divergence.

**Impact:**

- A caller that omits `expected` can drop a physics system without any error, breaking seed comparability.

**Fix:**

- Make `expected` mandatory for all production callers or derive the expected set from `standardSystemNames` when omitted.

### FC-02 — `PHASES_PER_DAY` is a mirrored constant, not derived from `PHASES` (Medium; Source-verified)

**Evidence:**

- `src/farmbench/core/calendar.ts:12-30` — `TICKS_PER_CROP_YEAR = DAYS_PER_CROP_YEAR * PHASES_PER_DAY` with `PHASES_PER_DAY = 4`.
- `src/farmbench/engine/clock.ts:4, 60-65, 100-131` — the authoritative four-phase list and `advancePhase` live in a different module.
- Runtime-probe: `TICKS_PER_CROP_YEAR === 1460`.

**Impact:**

- Changing the phase list in `clock.ts` would not change the tick base, so golden horizons could silently desync.

**Fix:**

- Derive or assert `PHASES_PER_DAY === PHASES.length` at module load, keeping the layer boundary by a published invariant check.

### FC-03 — Stale claim: multi-day sleep does not skip a phase commit (Low; Source-verified (claim corrected))

**Evidence:**

- Prompt section 4 suspected "multi-day sleep may skip a phase commit".
- `src/farmbench/runner/phase-advance.ts:275-348` — `advanceSleepDays` calls `advanceInteractivePhase` per phase; guard `wakeInDays * MAX_END_DAY_TRANSITIONS`.
- `phase-advance.ts:210-253` — `advanceInteractivePhase` calls `advanceSessionPhase`; `phase-advance.ts:98-159` — `advanceSessionPhase` calls `endPhase` then `commitSessionPhase`.

**Impact:**

- Every slept phase still settles and commits; reflection windows are suppressed and counted, not skipped as settlement.

**Fix:**

- Correct the audit premise and add a regression test asserting one commit per phase across a 3-day sleep.

### FC-04 — No fixed-seed 365-day trace was captured in this environment (Low; Scope note)

**Evidence:**

- `bun` is not on PATH; `farmbench run --seed 1` was not executed.
- `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears` requests `years * 1460` steps (documented in `lat.md/runner-internals.md#Scripted dispatch`).

**Impact:**

- Tick/phase trace claims are source-verified, not runtime-probed.

**Fix:**

- Capture a `--seed 1` trace in a bun-enabled environment and reconcile tick counts at each phase boundary.

## Verification method

- **Source-verified**: direct reads of the cited `src/` symbols and their live-caller chains; line numbers refer to the current checkout.
- **Runtime-probed**: Node 26 native TypeScript stripping (`node --input-type=module`, with a `bun:sqlite` loader shim where the import graph required it). No live model provider was invoked; no fixed-seed `farmbench` dispatcher run was performed because `bun` is not on PATH in this environment.
- Probes used deterministic in-process inputs only; the seed is not a factor in these pure-function probes.
