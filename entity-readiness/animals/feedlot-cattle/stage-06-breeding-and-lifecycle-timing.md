# Stage 6 — Breeding and lifecycle timing (too early / too late)

**Stage verdict: Partially functional.** Feed conversion and the 1.5 kg/day ceiling are live, but the 380 kg start is not the live tick's start (250 kg), and the 0.8/0.6 phase-gain penalty is a feed-time, caller-supplied argument that never reaches the nightly cattle discipline.

## Evidence matrix

| Claim | Evidence class | Source | Finding |
|---|---|---|---|
| `SPECIES_GROWTH_CURVES.feedlot`: 380 wean / 650 market / 180 d / 1.5 kg/day / FCR 6 | source-verified | `src/farmbench/engine/livestock-growth.ts:52-63` | — |
| `weightAtAgeKg('feedlot',180) = 650` | source-verified (arithmetic) | `livestock-growth.ts:142-166` (progress=1 → growth=1) | — |
| Live tick start weight = 250 (weanWeightKg), not 380 | source-verified | `livestock.ts:57-60` `CALIBRATED_START_WEIGHT_KG`; `livestock-tick.ts:410-411` `herd.avgWeightKg ?? START_WEIGHT_KG`; `buyLivestock` never sets `avgWeightKg` | FL-03 |
| Status start weight = 380 (`COHORT_START_WEIGHT_KG`) | source-verified | `livestock-health.ts:178-182`, used at `:250-251` | FL-03 |
| `cattlePhaseForAgeDays` bands ≤90/≤365/>365 | source-verified | `livestock-ration.ts:122-129` | — |
| `cattlePhaseGainFactor` 0.8/0.6 consumed at feed | source-verified | `tools/livestock/registry-livestock.ts:467-473` | — |
| Phase penalty consumed in nightly cattle discipline | source-verified (absence) | `herdDiscipline` checks phase only for `broiler` `livestock-husbandry.ts:219-231`; engine has no `cattlePhase*` import | FL-04 |
| Feedlot `daysSinceBirth` persists/advances | source-verified (absence) | `buyLivestock` sets it only from catalog `purchase_age_days` (absent for feedlot) `registry-livestock-sales.ts:1209-1219`, `:1314`; tick increments only if defined `livestock-tick.ts:661-664` | FL-04 |
| `advanceHerdDetail`/detail curve live in standard | source-verified (absence) | `resolveLivestockDetail` rejects non-herd under `standard` `engine/run-config.ts:165-177`; detail applied only when `livestockDetail !== 'herd'` `livestock-tick.ts:1226` | FL-11 |

## Full trace

- **Public tool / exact schema.** `manage_livestock action:feed {components, phase, rationId, quantityKg}`, `manage_livestock action:growth_curve` (readout), `buy_livestock {species, head}`. Schema keys `phase`, `components`, `rationId` admitted (`input-schema-fallbacks.ts:283-286`).
- **Registration / availability.** Single registrations; phase `M/A/E`; requires herd.
- **Dispatcher path.** Standard chain; `phase` is a caller string validated against `FEED_PHASES` (`registry-livestock.ts:431-436`).
- **Handler.** `gainCreditedKg = creditedKg × phaseGainFactor` (`registry-livestock.ts:470-473`) where `expectedCattlePhase = cattlePhaseForAgeDays(herd.daysSinceBirth ?? 0)` (`:467-469`); result reports `feedPhase`, `expectedFeedPhase`, `phaseGainFactor` (`:634-641`).
- **Engine mutation.** `finalizeHerdTick` computes feed gain with FCR 6 (`livestock-tick.ts:407-415`, ratio from `CALIBRATED_GROWTH_RATIO` `livestock.ts:52-55`), capped by `cohortGrowthPotentialKg` (`livestock-health.ts:208-221`) which uses `dailyGainCeilingKg` 1.5 kg/day (`livestock-growth.ts:169-180`). `avgWeightKg = min(cap=650, start + gain)` (`livestock-tick.ts:423-426`).
- **Scheduler / Night caller.** `createLivestockSystem` standard tick (`systems.ts:184-186`); gain applied every tick, discipline overhead nightly.
- **Persisted state + invariants.** `herd.avgWeightKg`, `daysSinceBirth`, `feedLot.phase`, `conditionScore`, `feedReserveKg`; invariants enforce finite head/reserves (`invariants.ts:910-915`).
- **Observation / alert.** `get_herd_status` reports `avgWeightKg`, `daysSinceBirth`, `cullClass`, growth curve readout; feed result reports expected vs declared phase.
- **Ledger / NAV.** Feed consumption posting `livestock-tick.ts:491-511`; weight reaches carcass value at sale (`markets.ts:1070-1077`); NAV via `herd.valueCents` and feed reserve value.
- **Exact symbols.** `SPECIES_GROWTH_CURVES` `engine/livestock-growth.ts:37`; `weightAtAgeKg` `:142`; `cattlePhaseForAgeDays`/`cattlePhaseGainFactor` `engine/livestock-ration.ts:122/131`; feed handler `tools/livestock/registry-livestock.ts:467`; `herdDiscipline` `engine/livestock-husbandry.ts:202-231`; `CALIBRATED_START_WEIGHT_KG` `engine/livestock.ts:57`; `COHORT_START_WEIGHT_KG` `engine/livestock-health.ts:178`.
- **Evidence class:** source-verified + source-derived arithmetic. No runtime probe.

## Source-derived arithmetic (seed-independent)

- Live tick start for a newly bought pen: `avgWeightKg` absent → `250 kg`.
- Maximum gain: `min(1.5 kg/day, FCR-limited feed)`; catalog 10 kg/day at FCR 6 = 1.667 kg/day > ceiling, so 1.5 kg/day binds.
- Days to 650 kg from 250 kg = `(650−250)/1.5 ≈ 267 days`, inside 365 but **outside the advertised 180-day finish**.
- From 380 kg = `270/1.5 = 180 days` — the documented figure only holds for the status-side start constant, which the live tick never uses.
- `daysSinceBirth` undefined → `cattlePhaseForAgeDays(0) = 'starter'` for all 1460 ticks; `grower`/`finisher` never assigned to a bought pen under `standard`.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Phase argument admitted by schema. |
| Reachable | Partial | `finisher` unreachable for a bought pen; phase penalty only if caller declares phase. |
| Executed | Partial | Gain executes; phase penalty not in nightly cattle path (FL-04). |
| Effective | Partial | Weight rises, but advertised 380→650/180 d doesn't hold (FL-03). |
| Observable & recoverable | Pass | Growth curve/phase readouts; two start constants disagree. |
| Settled & durable | Pass | Weight persists across ticks/year boundary. |
| Repeatable & economical | Partial | Second pen repeats same start/phase behavior. |
