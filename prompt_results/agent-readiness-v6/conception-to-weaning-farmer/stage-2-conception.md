# Stage 2 — Conception

Target run context: seed `1`, ruleset `realism_v1`, opening scenario
`buildStartingState` (no cattle until `buy_livestock`), horizon 365 days.
Evidence class: **source-verified**; no runtime probe.

## Scope

`manage_livestock action=breed` accepts `method=natural|ai`, semen/heat/tank
inputs, sire data, technician, and `gestationDays`; `schedule_sync_protocol`
accepts `ovsynch`, `presynch`, `co_synch` and resolves timed AI on its published
7–14-day AI date at Night. Trace readiness, seeded conception, fees, failed
conception, tank use, and interaction with natural service on the same herd.

## Evidence matrix

| Requirement | Public tool/action + schema | Registration / availability | Handler | Engine mutation | Night/scheduler caller | Persisted state / invariants | Observation/alert | Evidence |
|---|---|---|---|---|---|---|---|---|
| Breed action | `manage_livestock action=breed` (+ `method`, `sireId`, `semenSku`, `heatDetection`, `nitrogenTankLevelPct`, `technicianId`, `gestationDays`, `sireBirthWeightKg`, `breedingSpecies`) | order 81, phase `M/A/E`, `available(state.livestock.length>0)`, prerequisite `livestock` | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock` | species gate → `breedingReady` → `conceptionProbability` → seeded `uniform('livestock', ...)` draw → `ledger`/`finance` on AI fee → sets `breeding:{status:'bred',daysBred:0}` → appends scheduled `parturition` row (`forecastOnly`) → optionally appends genetics ledger record for catalog sire | `advanceHerdGestation` in `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (Night) advances `daysBred` | `breeding`, `breedingInputs`, `scheduled` (`BREED-<id>-<year>-<day>`, `forecastOnly`), optional `genetics.records`; invariants: `assertHerdDepth` validates breeding-independent fields; `assertStateInvariants` requires unique scheduled ids | response returns `conceptionProbability`, `sireBirthWeightKg`, `dystociaSeverity`, `ignoredArgs` for overrides; `get_herd_status.breeding`; observation `calvingDue` | source-verified |
| Readiness gate | same | same | `breedLivestock` | `breedingReady` checks `status==='open'`, age ≥ `BREEDING_WINDOWS[species].minAgeDays`, condition ≥ 2.5; returns `BREEDING_NOT_READY` non-destructively | — | reads `herd.daysSinceBirth ?? minAgeDays`; `conditionScore ?? conditionScoreFromHealth(health)` | `BREEDING_NOT_READY` payload carries `reason`, `ageDays`/`conditionScore` | source-verified |
| AI conception | same | same | `breedLivestock` | `conceptionProbability({semenSku,heatDetection,nitrogenTankLevelPct,tMaxC,rhPct})`; fee posted from `veterinary`/`cash` before roll; tank −5%; `CONCEPTION_FAILED` still persists `breedingInputs` but leaves herd open | — | `ledger`/`finance.cashCents` reconciled via `accountBalanceCents`; `breedingInputs.nitrogenTankLevelPct` (clamped 0..100) | response `conceptionProbability`, `tMaxC`, `feeCents`; failure note | source-verified |
| Natural conception | same | same | `breedLivestock` | `conceptionProbability({semenSku:'standard', heatDetection:'none', nitrogenTankLevelPct:100, ...})` + seeded draw on `natural_conception` coordinate; `CONCEPTION_FAILED` is non-destructive | — | `breedingInputs` written only when inputs differ from legacy default | response `conceptionProbability` | source-verified |
| Caller `gestationDays` ignored | same | same | `breedLivestock` | gestation = `BREEDING_WINDOWS[expected].gestationDays`; supplied `gestationDays`/`sireBirthWeightKg` collected as `ignoredBreedingArgs` | — | — | `ignoredArgs` echoed | source-verified |
| Sire EPD / birth weight | same (`sireId`) | same | `breedLivestock` | `sireGrowthEpdKg` from catalog reference animals; `epdAdjustedBirthWeightKg`; catalog sire appended to `state.genetics` (`appendGeneticsRecord`) | — | `genetics.records` bounded (`GENETICS_LEDGER_CAP=400`) | `sireBirthWeightKg`, `sireWeightSource` | source-verified |
| Sync protocol | `schedule_sync_protocol` (`herdId`, `protocolId`) | `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries` order 94.9, phase `M/A/E`, domain `livestock`, in `LIVESTOCK_ONLY_TOOLS` | inline invoke → `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol` | `SYNC_PROTOCOLS` (`ovsynch` 10d/32000c/1.05, `presynch` 14d/26000c/1.0, `co_synch` 7d/38000c/1.1); refuses a second unfinished protocol; charges `veterinary`/`cash`; stores `advancedReproduction.protocols` | `advanceReproductionNight` from `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (Night) | `SyncProtocolRecord` (`startedDay`, `aiDay`, `aiYearIndex`, `completed`, `succeeded`) bounded by `FOUNDATION_BOUNDS.maxSyncProtocols`; `assertAdvancedSystemsState`/`assertHerdDepth` | `get_advanced_reproduction_status`; `advancedReproductionAlerts` merged in observation tail | source-verified |
| Timed-AI resolution | — | — | — | `advanceReproductionNight`: at/after `aiDay`, rolls `uniform('breeding.conception', protocol.aiDay, ...)` `< chance * efficacy`; sets `breeding:{status:'bred',daysBred:0}` only if `stillOpen`; marks protocol completed | Night | nothing scheduled; birth then runs through `advanceHerdGestation` | `get_advanced_reproduction_status.pending`; alerts | source-verified |
| Sync vs natural interaction | — | — | — | natural/AI `breed` writes `breeding.status='bred'`; timed AI checks `stillOpen` so it cannot overwrite an existing breeding; the protocol is still marked completed | — | `breeding` is single-authority | — | source-verified |

## Schema parity gaps (source-verified)

`exportToolSchemas()` builds a closed fallback schema
(`src/farmbench/tools/registry.ts#fallbackInputSchema`) from
`fallbackArgKeysFor('manage_livestock')`. The provider-visible properties do
**not** include `heatDetection`, `nitrogenTankLevelPct`, `technicianId`,
`sireBirthWeightKg`, `gestationDays`, or `breedingSpecies`, even though
`validateToolArgs` (via `ALL_TOOL_ARG_KEYS`) and `breedLivestock` accept them.
The provider can see `method` (CROSSFIX), `sireId`, `semenSku`, `headCount`,
but not the heat/tank/technician levers that change conception probability.
**F-03 (Medium).**

`SCHEDULE_SYNC_PROTOCOL` description says "Timed AI resolves on the next
Night", while the code resolves at `startedDay + daysToAi` (7/10/14 days).
**F-04 (Medium).** The real behaviour matches the design doc; only the
description is wrong.

## Functional gates

| Gate | Result |
|---|---|
| Exposed | `breed`: yes; `schedule_sync_protocol`: yes (single entry, phase `M/A/E`, no placeholder/shadow); schema parity partial (F-03) |
| Reachable | yes after purchase; readiness/condition/cash gates are specific and non-destructive |
| Executed | yes (source) — dispatcher → handler → engine mutation; fee ledger and tank state persist |
| Effective | yes — seeded conception changes `breeding.status`, `breedingInputs`, `genetics` |
| Observable and recoverable | yes — failure codes (`BREEDING_NOT_READY`, `CONCEPTION_FAILED`, `INSUFFICIENT_FUNDS`, `PRECONDITION_FAILED`) name the cause; status read shows pending protocol |
| Settled and durable | fees post once via balanced ledger; state survives the next tick |
| Repeatable / economical | second service allowed after re-open; costs are engine-owned, not caller-set |
