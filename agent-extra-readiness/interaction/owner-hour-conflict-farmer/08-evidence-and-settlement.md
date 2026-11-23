# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year plus the healthy-versus-injured probe show a real hour/wage/refusal delta at settlement, or is the owner-hour bound cosmetic?

## Observed 365-day evidence (all `--seed 1`)

| Observable | Value | Source |
|---|---|---|
| No-op year ticks | 1460 (365 × 4 phases) | `bun run farmbench run --seed 1`: `steps:1460` |
| Terminal NAV | 20,052,656 cents | same run |
| Terminal state hash | `5be0f980e8e0ecbefa2941d9593bd600d82b64c43999657100ffaf1e6ca979fa` | same run |
| Smoke clock after 4 phases | day 2, morning, ticks 4 | `bun run farmbench smoke --seed 1` |
| Healthy booking | `OK`, gross 7000c, recorded 6000c, cash +6000c | probe `healthyBaseline` |
| Injured-seam booking | `CAPACITY_EXCEEDED`, 0h available, cash delta **0** | probe `injured` |
| Ill-lifecycle booking | `OK`, recorded 6000c, cash delta **+6000c** | probe `illLifecycle` |
| Schema-driven booking (no wage arg) | `OK`, recorded 2000c, **0 wage** | probe `schemaDrivenBooking` |
| Night settlement under illness | `custom_work` +6000c and `ancillary.incomeCents:6000` survive; `householdSeam.offFarmIncomeCents:0` before and after; `ownerAvailable` flips to false | probe `illNightSettlement` |
| Convalescent owner (capacity 0.29) | 12h `OK` (+6000c), 13h refused | probe `convalescentHourBoundary` |

## What works

- The world and clock are real: 1460 ticks in the no-op year matches `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` × `src/farmbench/engine/clock.ts#PHASE_WINDOWS`; smoke advances exactly four phases. The audit is not operating on a stub horizon.
- Settlement is a real double-entry movement: `src/farmbench/tools/registry/finance.ts:1930-2015` posts `cash`/`custom_work`/`fuel`/`labor`/`repairs`/`contractor_expense`/`losses` lines and re-derives `finance.cashCents` from `accountBalanceCents`. The healthy probe shows ledger cash, `custom_work` account and `ancillary.incomeCents` all moving together.
- The injury-seam delta is genuine: identical booking, `ownerHoursAvailable` drops 12 → 0, wage helper drops 5000 → 0, result flips `OK` → `CAPACITY_EXCEEDED`, and ledger delta drops +6000c → 0. That is the cross-domain effect the lens was looking for.
- The phase cap and dominance notice settle: a 7000c gross is capped at 6000c in the morning and emits `ANCILLARY_DOMINANCE` (`finance.ts:2016-2033`), so off-farm work cannot dominate a phase even when the hour guard is bypassed.

## What is broken or missing for an AI agent

- **The injured-versus-ill delta proves the bound is only partially live.** Injury seam → refusal/no cash; identical `ill` lifecycle → `OK`/+6000c. Because the standard opening has no owner-lifecycle seam (`lat.md/community-welfare.md#Succession:27-29`) and illness is Night-rolled at 0.2% (`owner-lifecycle.ts:225-232`), the broken branch is reachable in a long season without any tool call by the agent.
- **The Night "zero off-farm income" hook does not touch the settled cash.** `src/farmbench/engine/labor-system.ts#applyHouseholdNight:442-447` claims to "zero off-farm income while the owner is unavailable", and lines 487-514 call `ownerOffFarmIncomeCents` (`household-system.ts:40-48`) on `householdSeam.offFarmIncomeCents`. But `record_ancillary_income` writes `extendedSystems.ancillary` (`finance.ts:2034-2045`) and never writes the household seam. Probe: after a full day under illness, `householdSeam.offFarmIncomeCents` is 0 both before and after while `custom_work` is +6000c and `ancillary.incomeCents` is 6000. The zeroing is a disconnected advisory counter, not a settlement reversal.
- **No year-level instrument exposes the delta.** The no-op run reports NAV/hash but no owner-hours or off-farm-wage counter; `buildObservation` omits the owner view until injury already exists (stage 1), so neither the agent nor an auditor can see that a nightly illness changed the off-farm budget.
- **Profitability is out of scope but still a boundary.** `README.md:3-7` states the scripted reference year is not reliably profitable; this audit does not claim that booking off-farm work makes the farm profitable, only that the bound should be live.

## Fix

1. Unify availability at the settlement boundary: call `isOwnerUnavailable(seam, lifecycle)` in `finance.ts:1806`, so an ill owner gets the same 0-hour/`CAPACITY_EXCEEDED`/no-cash result as an injured owner; wire `ownerLaborFactor` into the hour budget for partial capacity.
2. Either route `record_ancillary_income` cash through the household off-farm counter (write `householdSeam.offFarmIncomeCents` at `finance.ts:2034-2045` and reverse/flag it in `applyHouseholdNight:487-514`) or remove the misleading "zeroes off-farm income" comment in `labor-system.ts:442-447`.
3. Emit a compact `offFarm` settlement line in `buildObservation` (available hours, wage rate, booked/forfeited wage this phase, owner condition) so a 1460-tick run leaves an observable healthy-versus-unavailable delta; add a `--seed 1` regression that drives illness through `advanceOwnerIllnessNight` and asserts no off-farm cash posts.

## Evidence citations

`src/farmbench/tools/registry/finance.ts:1930-2045`; `src/farmbench/engine/labor-system.ts#applyHouseholdNight:442-447,487-514`, `#runNightDomainPasses:542`; `src/farmbench/engine/household-system.ts#ownerOffFarmIncomeCents:40-48`; `src/farmbench/engine/owner-lifecycle.ts#advanceOwnerIllnessNight:225-232`; `src/farmbench/engine/observe.ts#buildObservation:1291-1323`; `--seed 1` probes `healthyBaseline`, `injured`, `illLifecycle`, `illNightSettlement`, `convalescentHourBoundary`, `seed1-run.out`; `lat.md/community-welfare.md#Succession:25-29`, `README.md:3-7`.
