# Stage 3 — Timed AI

**Stage verdict: Partially functional.** Timed AI resolves at Night on the recorded AI date with a seeded, weather-adjusted conception draw and mutates `breeding.status:'bred'` only while the herd is still open. The mechanic is live and does not resolve on the "next Night" unconditionally. It is not fully functional because no sire/semen/nitrogen selection ever reaches the conception helper: `syncProtocolSireSelection` is inert on the live path and the returned `sireId` is discarded (ARF-M1).

## Public surface and exact schema

| Item | Value | Evidence class |
|---|---|---|
| Public action | none — Night system only (`schedule_sync_protocol` is the only external trigger) | source-verified |
| Engine function | `advanced-reproduction.ts#advanceReproductionNight(state, clock, seed, insemination?)` | source-verified |
| Conception helper | `livestock-genetics.ts#syncProtocolConception(input)` → `conceptionProbability` (`livestock-ration.ts:532`) on `RNG_STREAMS['breeding.conception']` | source-verified |
| Night caller | `labor-system.ts#runNightDomainPasses` line 532: `next = advanceReproductionNight(next, clock, seed)` — no `insemination` supplied | source-verified |

## Complete trace

- **Scheduler / Night caller:** `createLaborSystem` → `runNightDomainPasses` (519–554) calls `advanceReproductionNight` once per Night with `seed` and no insemination argument. `runNightDomainPasses` is the full nightly domain pass in canonical order; the engine's `tick.ts#runTick` choke point and `systems.ts#createStandardSystems` own the phase tick. **Live caller confirmed.**
- **Due-date logic (lines 239–273):** `now = monthDayToOrdinal(calendarDateFromRunDay(clock.day), clock.yearIndex)`; for each unfinished protocol, `due = monthDayToOrdinal(calendarDateFromRunDay(protocol.aiDay), protocol.aiYearIndex)`; `if (now < due) continue;`. So ovsynch (10 d), presynch (14 d) and cosynch (7 d) resolve only at or past their own recorded date — including across a year boundary, because `scheduleSyncProtocol` normalizes `aiDay`/`aiYearIndex`. The "next Night" wording in the tool description is loose; the source is date-driven.
- **Conception probability:** `weatherForRunDay({seed, climate, yearIndex: protocol.aiYearIndex, day: protocol.aiDay})` supplies `tMaxC` (line 275–280); `syncProtocolConception({args:{}, tMaxC, ...(insemination ?? {})}).probability` (281–285). `syncProtocolConception` (livestock-genetics.ts:877–915) calls `syncProtocolSireSelection` (852–868) with `args` + optional `insemination` and then `conceptionProbability({semenSku, heatDetection:'synchronized', tMaxC, nitrogenTankLevelPct})`. `conceptionProbability` uses `SEMEN_CONCEPTION[sku] × HEAT_DETECTION['synchronized'] × tankFactor × heatFertilityFactor(tMaxC, rhPct)`, rounded to 3 decimals; `heatFertilityFactor` is the shared THI curve also used by `livestock-breeding.ts#thiConceptionPenalty` (346–350) and `#gestationLossProbability` (357–373) — new/remediation symbols confirmed present and live on the gestation path.
- **Seeded outcome:** `phase = rngPhaseCoordinate(protocol.aiYearIndex,'night','sync_ai',herd.id)`; `draw = uniform(seed,'breeding.conception',protocol.aiDay,phase,0)`; `succeeded = draw < chance * (profile?.efficacy ?? 1)` (286–299). The draw is addressed by seed/stream/date/entity, so it is deterministic and isolated per `RNG_STREAMS` (`core/rng.ts`).
- **Breeding-state mutation (300–330):** completed flag set and `succeeded` stored. On success **only if** `candidate.breeding === undefined || status === 'open'`, sets `breeding:{status:'bred', daysBred:0, species:breedable(...) ?? 'cow'}`. A natural service in the interim is never overwritten (`stillOpen` guard) — consistent with `lat.md/livestock-systems.md#Advanced reproduction`.
- **Persistence / invariants:** `protocols[].completed/succeeded` persisted on `HerdState.advancedReproduction`; `invariants-extra.ts#assertExpansionState` validates booleans and `aiDay ∈ 1..365`.
- **Observation / alert:** unfinished protocols are surfaced by `advancedReproductionAlerts` (stage 5); after resolution the protocol drops out of the pending list and `succeeded` is readable in `get_advanced_reproduction_status`. No dedicated "AI failed" notice exists; the agent must re-read status.
- **Ledger / NAV:** no posting at AI time; the service was already paid at booking. Conception changes `breeding.status`, which feeds gestation and later NAV (stage 6/7).
- **Exact source symbols:** `advanced-reproduction.ts#advanceReproductionNight`; `livestock-genetics.ts#syncProtocolConception`, `#syncProtocolSireSelection`, `#SyncConceptionInput`; `livestock-ration.ts#conceptionProbability`, `#heatFertilityFactor`; `core/rng.ts#RNG_STREAMS`, `#rngPhaseCoordinate`, `#uniform`; `labor-system.ts#runNightDomainPasses`.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Exposed | Night-internal; external trigger is the exposed booking tool | Pass (by design) |
| Reachable | Reached from the live Night composer; no hidden opt-in needed | Pass |
| Executed | Real handler called once per Night; date gate `now >= due`; deterministic seeded draw | Pass |
| Effective | `breeding.status:'bred'`, `daysBred:0` persisted; still-open guard prevents overwrites; weather/efficacy shape the chance | Pass |
| Observable / recoverable | `completed`/`succeeded` readable; pending alert clears; failed AI has no explicit follow-up but is inferable from status | Pass (minor friction) |
| Settled / durable | State survives ticks; invariant validates fields | Pass |
| Repeatable / economical | Repeat seasons work until the protocol cap (stage 2); **no sire/semen/nitrogen path** makes the advertised semen/THI/efficacy inputs inert on the live route | **Fail — ARF-M1** |

## Note on source-derived arithmetic

With `insemination` omitted, `SyncConceptionInput` is absent, so `conceptionProbability` sees `semenSku:'standard'`, no `nitrogenTankLevelPct` (defaults 100 → `tankFactor 1`) and `tMaxC` from the AI date. Efficacy multiplies the chance by 1.0/1.05/1.1. These numbers are source-verified; they are **not** a runtime outcome claim because no fixed-seed probe was run.
