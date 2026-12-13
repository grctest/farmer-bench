# Stage: vaccine fridge cold chain (outage -> excursion -> efficacy)

Design intent: `lat.md/livestock-systems.md#Herd-work days` and
`lat.md/livestock-systems.md#Herd-work days#Vaccine efficacy after fridge excursions` state that
`advanceHerdWorkNight` warms the fridge without power, that an excursion is counted at
`VACCINE_FRIDGE_EXCURSION_C` (9 C), that the target is `VACCINE_FRIDGE_TARGET_C` (4 C), and that ten
or more excursions collapse efficacy to zero.

## Attempt scenario

1. Farm runs a vaccination programme and buys vaccine.
2. A storm or `power_outage` event takes the grid down (`reportStormGridOutage` ->
   `reportGridOutage`), and the farm has no usable automatic-transfer generator (or its fuel runs
   out).
3. Several Night phases pass. The agent does not service/replace the fridge.
4. The agent runs `run_herd_diagnostic kind=vaccinate` and then reads coverage.

## Source chain (source-verified)

- Night entry point: `src/farmbench/engine/labor-system.ts#runNightDomainPasses` line 560 calls
  `advanceHerdWorkNight(next, clock, seed)` on every Night tick, for both hired-crew and
  owner-only farms (`lat.md/machinery-labor.md#Labor`).
- `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight` (line 615):
  - returns state untouched only when no `herdWork` seam exists **and** `powerAvailable(state)`;
  - otherwise calls `checkVaccineFridge`.
- `src/farmbench/engine/herd-work.ts#checkVaccineFridge` (line 591, private):
  - `powered = powerAvailable(state)`;
  - `noise = uniform(seed, 'weather', clock.day, 'fridge', 0)`;
  - `temp = powered ? 4 + round(noise*2)  (4..6)  : min(20, fridgeTempC + 4)`;
  - `excursion = temp >= VACCINE_FRIDGE_EXCURSION_C`;
  - writes `fridgeTempC: temp`, `fridgeExcursions: previous + (excursion ? 1 : 0)`.
- Power authority: `src/farmbench/engine/power-system.ts#powerAvailable` returns true with no power
  seam or a live grid; during an outage it requires `generatorUsable(state)` and
  `generatorKw * generatorInfrastructureFactor >= installedAutomationLoadKw`.
  `generatorUsable` requires a transfer switch, positive kW, positive fuel, a non-failed generator
  asset and a serviceable `generator_auto_transfer` automation asset.
- Outage clock: `src/farmbench/engine/power-system.ts#advancePowerNight` runs inside the
  scheduler's `runNightAutomations` (`src/farmbench/engine/automation.ts` line 806), which is in
  the `scheduler` slot and therefore **before** the `labor` slot
  (`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`). It decrements
  `outageDaysRemaining` and sets `gridUp` when it reaches zero, before burning generator fuel.
- Efficacy: `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` =
  `max(0, 1 - (extendedSystems.herdWork.fridgeExcursions ?? 0) * 0.1)`.
- Persistence: `herdWork` is an optional `ExtendedSystemsState` seam
  (`herd-work.ts` module augmentation). `src/farmbench/engine/state/invariants-extra.ts#assertHerdWorkState`
  (line 1026) validates session bounds/ids, `fridgeTempC` in 0..40 and `fridgeExcursions >= 0`.
  It runs from `assertStateInvariants` on Night close and persisted reads. No field bounds the
  excursion count above 0.
- Alert: `src/farmbench/engine/herd-work.ts#herdWorkAlerts` emits high-severity `herdwork:fridge`
  once `fridgeTempC >= 9`, enabling `manage_herd_work`.

## Observed state changes

| Night | Power | fridgeTempC | Excursions | Efficacy |
|---|---|---|---|---|
| 0 (opening, no seam) | on | 4 (read default) | 0 | 1.0 |
| 1 | out | 8 | 0 | 1.0 |
| 2 | out | 12 | 1 | 0.9 |
| 3 | out | 16 | 2 | 0.8 |
| ... | out | 20 (cap) | n | 1 - 0.1n |
| 10+ | out | 20 | >=10 | 0 |

If power returns, `fridgeTempC` immediately drops to 4..6 and excursions stop, but the count is
never reset. Ten excursions therefore make vaccination permanently ineffective for the rest of
the run.

## Rejection codes / score effects

- No rejection: the Night pass always "succeeds"; it posts no ledger entry (`costCents: 0`).
- No direct NAV posting. The cost is indirect through failed vaccination and later disease
  (`stage-downstream-disease-and-score.md`).
- `assertStateInvariants` can only reject a corrupt fridge (negative excursions, temp outside
  0..40), never the excursion count itself.

## Verdict

- Efficacy decay and the 9 C threshold: **PASS** (source-verified; runtime **not re-probed**).
- Outage coupling reaches the fridge calculation: **PASS**, through `advanceHerdWorkNight` ->
  `powerAvailable`.
- Gaps: no recovery/service action resets accumulated excursions; because `advancePowerNight`
  runs before the fridge pass, a 1-day outage never warms the fridge and a 2-day outage never
  reaches the excursion threshold. These are recorded in `findings-and-fixes.md` (low severity).
