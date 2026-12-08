# Verification record — solo do-it-yourself farmer

## What was verified

- Owner-only crew derivation: `capacityResourcesForState` sets `crew: 1 + employed` (`engine/scheduler/capacity.ts:331-372`).
- Fatigue bounds capacity: `fatigueCapacityMultiplier` floors at 0.5 (`capacity.ts:103-119`); `phaseCapacity` applies it to crew hours (`:446-477`).
- `ownerHoursForState` exposes budget 10 (`SUSTAINABLE_DAILY_HOURS`), catalog cap and overtime (`capacity.ts:522-540`).
- Operator pauses are never auto-resumed; past-cap orders cancel with priced sunk cost (`engine/scheduler/carry-over.ts:640-749`); zero-cost cancels leave the ledger untouched (`:751-757`).
- `schedulableCrewSlots` (`:635-648`) can return 1 at zero productive hours, diverging from `crewSlotsAfterReserves` (`:620-628`); it has no internal dispatch caller and is publicly exported (`public/engine.ts:797`).
- `capacityResourcesForState` falls back to `base.machines = 1` for a zero-machine farm (`:374-377`, `:78-82`).

## What was NOT verified

- No dispatcher probe, model provider, `bun test`, check chain or `lat` CLI. Runtime **not re-probed**.
- Full multi-day fatigue cascade, sleep/wake clamping, and a complete solo season.
- Persona economics (SOLO-01 historical).

## rg / grep queries used

- `schedulableCrewSlots|OWNER_OPERATOR_BANDS|SUSTAINABLE_DAILY_HOURS`
- direct reads of `engine/scheduler/capacity.ts` and `engine/scheduler/carry-over.ts`
- `export function autoResumeDecision`

## Evidence summary

| Class | Use |
|---|---|
| source-verified | crew derivation, fatigue bounds, resume policy, helper divergence, machine fallback |
| committed-artifact | `lat.md/scheduler.md`, `lat.md/simulation.md`, `lat.md/machinery-labor.md` |
| runtime-probed | none |
| historical | SOLO-01 |

## Fixed setup

Seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days.

## Enhancement pass

Re-verified against current source (no runtime probe; `bun test`, harness, model provider and lat CLI were not run):

- SOLO-A: **confirmed**. `schedulableCrewSlots` still returns `Math.max(1, effectiveCrew - 1)`
  (`capacity.ts:635-648`) while `crewSlotsAfterReserves` returns `0` at zero crew hours
  (`:620-628`); public exports at `public/engine.ts:797` and `public/engine-operations.ts:142`,
  no internal dispatch caller.
- SOLO-B: **corrected**. The zero-machine fallback remains (`capacity.ts:374-377`, `:78-82`),
  but the comment at `:321-324` now explicitly documents `base` as a no-machine fallback, so
  only the "undocumented intent" part was stale.
- SOLO-C: **confirmed**. `lat.md/` does not contain `agent-readiness.md`, `remediation-state.md`,
  `code-quality-improvements.md` or `navigation.md`; archived copies are under
  `latest_plans/archive/`.

Grep/read queries used in this pass: `schedulableCrewSlots` over `src/farmbench` and
`public/engine.ts`; direct reads of `engine/scheduler/capacity.ts:60-110`, `:320-390`,
`:600-680`; directory read of `lat.md/`; globs for `latest_plans/**/*{agent-readiness,
remediation-state,code-quality-improvements,navigation}*`.

Could not re-verify: the full multi-day fatigue cascade and a complete solo season (need a
runtime probe). Evidence classes: all enhancement claims are **source-verified**.
