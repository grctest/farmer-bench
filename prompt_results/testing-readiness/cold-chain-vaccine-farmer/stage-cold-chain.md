# Stage: cold chain (excursion → efficacy)

Traces the vaccine fridge from generator power to the persisted excursion count and the derived efficacy.

## Evidence matrix

| Stage gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `manage_herd_work` tool surface (`herd-work.ts` exports); `run_herd_diagnostic` (`herd-health.ts:20-164`). | source-verified |
| Reachable | Yes | `advanceHerdWorkNight` is called on Night from `labor-system.ts:513`, inside `runNightDomainPasses` invoked at `labor-system.ts:1135`. | source-verified |
| Executed | Yes | `checkVaccineFridge` runs each Night once a seam exists or power is down (`herd-work.ts:583-597`). | source-verified |
| Effective | Yes | Unpowered fridge warms `+4 °C`/night toward `20 °C`; excursion counted at `>= 9 °C` (`herd-work.ts:560-581`). | source-verified |
| Observable / recoverable | Partial | `herdWorkAlerts` raises an excursion alert (`herd-work.ts:632-641`); there is no repair/reset path for `fridgeExcursions`. | source-verified |
| Settled / durable | Yes | `fridgeExcursions` persists on `ExtendedSystemsState.herdWork`; invariant bounds it (`invariants-extra.ts:949-955`). | source-verified |
| Repeatable / economical | Yes | Deterministic from seed and day; each Night re-warms while unpowered. | source-verified |

## Trace

- **Tool/schema:** `manage_herd_work` (`herd-work.ts`); the fridge is not created by booking (`herd-work.ts:583-594`).
- **Registration/availability:** herd-work tools are registered in the tool registry; `run_herd_diagnostic` is at `herd-health.ts:54-133`.
- **Handler:** `checkVaccineFridge` (`herd-work.ts:560-581`).
- **Engine mutation:** writes `fridgeTempC` and `fridgeExcursions` (`herd-work.ts:574-578`).
- **Scheduler/Night caller:** `labor-system.ts:513`.
- **Persisted state/invariants:** `HerdWorkState` (`herd-work.ts:74-82`); `assertHerdWorkState` (`invariants-extra.ts:949-955`).
- **Observation/alert:** `herdWorkAlerts` (`herd-work.ts:600-643`, fridge alert at `632-641`); `manage_herd_work` exposes `fridgeTempC`/`fridgeExcursions` (`tools/registry/herd-work.ts:232-233`). The foundation status no longer exposes excursions (`tools/registry/foundation.ts:362` is now `beddingDryFor`).
- **Ledger/NAV:** no direct ledger entry; efficacy feeds disease risk and therefore herd NAV indirectly.
- **Source symbols:** `herd-work.ts#advanceHerdWorkNight`, `herd-work.ts#VACCINE_FRIDGE_EXCURSION_C`, `vaccine-efficacy.ts#vaccineEfficacy`, `power-system.ts#powerAvailable`.

## Power coupling

`powerAvailable` is true when the grid is up, or when the generator is usable, fuelled, undamaged and rated above the installed automation load (`power-system.ts:215-224`, `generatorUsable` `132-152`, `generatorInfrastructureFactor` `120-131`). `checkVaccineFridge` reads exactly this function, so a generator outage (or an unusable generator) does reach the fridge calculation through the Night caller. **Stage fully functional.**

## Efficacy decay

`vaccineEfficacy` returns `max(0, 1 - excursions * 0.1)` from `state.extendedSystems?.herdWork?.fridgeExcursions` (`vaccine-efficacy.ts:6-9`). It falls `0.1` per excursion and reaches exactly `0` at ten excursions. This matches [livestock-systems#Herd-work days#Vaccine efficacy after fridge excursions](../../../lat.md/livestock-systems.md:213). **Stage fully functional for decay and floor.**

There is no service, reset or vaccine-replacement path: `fridgeExcursions` is only ever incremented (`herd-work.ts:577`), never decremented anywhere in `src/farmbench`. Once collapsed, efficacy is permanently zero for the run. Recorded as a Low recoverability finding.
