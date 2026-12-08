# Findings and fixes (V32)

Fixed setup: seed 42, current ruleset, `standard diversified farm`, 365 days.
Runtime: not re-probed.

Counts: Critical 0, High 1, Medium 1, Low 3.

## High

### H1 (FB32-H1) — Rock-trap avoidance has no public tool to engage the trap

- Evidence class: source-verified.
- File/symbol: `RockTrapState` `src/farmbench/engine/state/land-state.ts:82`;
  reader `src/farmbench/engine/crop-completion-harvest.ts:859-861,1137`.
- Why: `rockIngestionOutcome` (`src/farmbench/engine/harvest.ts:517-528`) shrugs
  rock only when `trapEngaged` is true, but a repo-wide grep finds no handler,
  registry entry, or engine writer that sets `machine.rockTrap.engaged` or the
  order's `rockTrapEngaged`. The persona's "rock avoidance" lever is therefore
  only reachable if the opening scenario happened to ship an engaged trap;
  otherwise the agent always eats 25,000 cents + 2 days downtime on stony
  ground. A helper with no live caller is not an implemented loop.
- Exact fix: add a `rockTrap` action to `configure_machine`
  (`src/farmbench/tools/registry/machinery-configure.ts`) that sets
  `machine.rockTrap = { ...machine.rockTrap, engaged }` after checking the
  bound machine's catalog capability, and include `rockTrapEngaged` in the
  harvest effect when the bound machine is so configured; extend
  `src/farmbench/tools/registry/machinery-configure.ts` schema and the
  foundation invariant (`src/farmbench/engine/state/invariants-foundation.ts:373-380`).
- Positive regression: configure a combine with an engaged trap, harvest a
  field with `stoneLoad > 0`, expect `rockIngestionOutcome.damageCostCents === 0`
  and no `outOfService`.
- Negative regression: same field with the trap disengaged still posts 25,000
  cents and 2 days downtime; a machine without trap capability is refused.
- Re-verified: `RockTrapState` is declared at
  `src/farmbench/engine/state/foundation-seams.ts:519` and referenced as
  `machine.rockTrap` at `land-state.ts:82`; the precedence read is
  `crop-completion-harvest.ts:857-864` and the potato-bruise read at `:1136-1139`
  uses only `harvestMachine?.rockTrap?.engaged`, not the effect/param
  precedence. No tool or engine writer sets `rockTrap.engaged` or
  `rockTrapEngaged` (grep over `src/farmbench/tools` and `src`), so H1 stands.
  The proposed fix should also route `:1137` through the same precedence chain.

## Medium

### M1 (FB32-M1) — Cart/crew/straw logistics are advisory records with no production caller

- Evidence class: source-verified. (Recorded here only where it touches harvest
  execution; the logistics persona owns V33.)
- File/symbol: `starvationRisk` only read by `harvestLogisticsAlerts`
  `src/farmbench/engine/harvest-logistics.ts:227-241`; `strawFate` only stored
  (`src/farmbench/engine/state/field-state.ts:55`) and echoed by
  `src/farmbench/engine/observe-views.ts:2037`.
- Why: no scheduler/Night/residue caller consumes them, so they cannot change
  throughput, yield, or nutrient return.
- Exact fix: either wire `starvationRisk` into the combine throughput in
  `src/farmbench/engine/scheduler/` and `strawFate` into
  `residueKgHaForHarvest` (`src/farmbench/engine/crop-completion.ts`), or mark
  the fields advisory in their schema descriptions.
- Positive regression: a 100 bu cart lowers combine effective throughput.
- Negative regression: a full-capacity cart leaves throughput unchanged.
- Re-verified: `starvationRisk` is computed at
  `src/farmbench/engine/harvest-logistics.ts:95-104` and read only by
  `harvestLogisticsAlerts` (`:227-241`, filter at `:235`); `strawFate` is stored
  at `src/farmbench/engine/state/field-state.ts:55` and only echoed
  (`observe-views.ts:2037`, `tools/registry/harvest-logistics.ts:117-121`). No
  production caller consumes either (source-verified); the cited fix target
  `residueKgHaForHarvest` exists at `crop-completion.ts:533`.

## Low

### L1 (FB32-L1) — Prior-audit note V32-01 is stale against source

- Evidence class: source-verified.
- File/symbol: schema `src/farmbench/tools/registry/field-work.ts:647-660`;
  activation `src/farmbench/tools/registry-work-order-activation.ts:957-976`.
- Why: settings are admitted at validation and revalidated at binding, so the
  "unreachable at validation" claim no longer holds.
- Exact fix: update the remediation note to "resolved".
- Positive regression: a harvest order with `fanRpm: 1300` is accepted and
  settles rotor loss.
- Negative regression: `fanRpm: 1600` is refused `COMBINE_SETUP_OUT_OF_BOUNDS`.
- Re-verified: schema `field-work.ts:647-660`, activation bounds
  `registry-work-order-activation.ts:960-976` (source-verified).

### L2 (FB32-L2) — Two error codes for one out-of-bounds condition

- Evidence class: source-verified.
- File/symbol: `COMBINE_SETTINGS_OUT_OF_BOUNDS`
  `src/farmbench/tools/registry-work-order-harvest.ts:94` vs
  `COMBINE_SETUP_OUT_OF_BOUNDS` `:127` (the original `:126` was off by one;
  corrected at re-verification) and activation
  `src/farmbench/tools/registry-work-order-activation.ts:966`.
- Why: agent-facing inconsistency for the same failure class.
- Exact fix: use `COMBINE_SETTINGS_OUT_OF_BOUNDS` in all three sites.
- Positive regression: one code returned for every out-of-bounds setting.
- Negative regression: in-bounds call returns OK.

### L3 (FB32-L3) — Rotor/sieve settings have no upper bound

- Evidence class: source-verified.
- File/symbol: `combineSettingsInBounds` `src/farmbench/engine/harvest.ts:416-432`
  (ignores `rotorSpeedRpm`/`sieveOpeningMm`); schema
  `src/farmbench/tools/registry/field-work.ts:656-660`.
- Why: finite but huge values are accepted; effects are capped (rotor 25%,
  cracked 0.5) so no money mint, but the envelope is asymmetric with
  concave/fan/speed.
- Exact fix: add published maxima to `combineSettingsInBounds` and the schema.
- Positive regression: `rotorSpeedRpm: 1100` accepted.
- Negative regression: `rotorSpeedRpm: 1e6` refused with a bounds code.
- Re-verified: `combineSettingsInBounds` (`harvest.ts:416-432`) still checks only
  cylinder/fan/ground speed; schema `field-work.ts:656-660` still has
  `minimum: 0` with no maximum; effect caps at `harvest.ts:405-406`
  (source-verified).

## Enhancement pass summary

| Finding | Disposition | Fix assessment |
| --- | --- | --- |
| H1 (FB32-H1) | Confirmed (High) | Needs improvement: also route `crop-completion-harvest.ts:1137` through the same precedence chain |
| M1 (FB32-M1) | Confirmed (Medium) | Valid as written; `residueKgHaForHarvest` exists at `crop-completion.ts:533` |
| L1 (FB32-L1) | Confirmed (Low) | Valid; remediation note update only |
| L2 (FB32-L2) | Corrected (Low): `COMBINE_SETUP_OUT_OF_BOUNDS` at `:127`, not `:126` | Valid as written |
| L3 (FB32-L3) | Confirmed (Low) | Valid as written |

Counts unchanged: 0 Critical, 1 High, 1 Medium, 3 Low; 0 new findings.
