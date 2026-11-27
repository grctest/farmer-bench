# Stage 6 — Breeding and lifecycle timing (including too early / too late)

**Evidence class: `source-verified`. Runtime: `not re-probed`.**

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `manage_livestock action:breed|parturition|pregnancy_check|assist_birth`, `schedule_sync_protocol`, `transfer_embryo`, `get_genetics_status`. |
| Reachable | PASS | Herd-gated; readiness gate returns `BREEDING_NOT_READY` / `REBREEDING_TOO_SOON`; cash needed for AI/vet. |
| Executed | PASS | `breedLivestock` sets `breeding.status='bred'`, `daysBred=0`, schedules parturition; `advanceHerdGestation` increments nightly and calves at term. |
| Effective | PARTIAL | Age/BCS gate and gestation are real; **sire EPDs do not shift calf birth/wean weight or grade**; caller-controlled `gestationDays`/`sireBirthWeightKg`. |
| Observable / recoverable | PASS | `BREEDING_NOT_READY`, `CONCEPTION_FAILED`, `NOT_DUE`, `REBREEDING_OVERDUE`, `DYSTOCIA`; `get_genetics_status`. |
| Settled / durable | PASS | `herd.breeding` and `daysBred` persist across ticks and phase/year boundaries; genetics ledger capped at 400. |
| Repeatable / economical | UNVERIFIED | No probe; 283 d and 343 d are both within one 365-day season by arithmetic (see note). |

## Full trace

| Trace element | Reality (source symbol, file:line) |
|---|---|
| Public tool / exact schema | `manage_livestock action:breed` args `method:'natural'|'ai'`, `semenSku`, `heatDetection`, `nitrogenTankLevelPct`, `sireId|sire_id`, `sireBirthWeightKg|sire_birth_weight_kg`, `gestationDays`, `breedingSpecies` — `tools/livestock/registry-livestock-husbandry.ts:212-352`; `parturition` — `:1379-1493`; `get_genetics_status` — `tools/livestock/registry-livestock-depth.ts`. |
| Registration / availability | `manage_livestock` availability — `tools/livestock/livestock.ts:18-21`; sync/embryo tools in `LIVESTOCK_ONLY_TOOLS` — `tools/registry.ts:485-516`. |
| Dispatch | `invokeTool` — `runner/dispatcher.ts:798`; `validateToolArgs` — `runner/tool-validation.ts:39`. |
| Handler | `breedLivestock` — `registry-livestock-husbandry.ts:213-596`; `parturitionLivestock` — `:1380-1493`; `pregnancyCheckLivestock` — `:599-620`. |
| Engine mutation | `BREEDING_WINDOWS.cow = {minAgeDays:450, minConditionScore:2.5, gestationDays:283}` — `engine/livestock-breeding.ts:36-41`; `breedingReady` `:44-58`; `advanceGestation` `:61-79`; `advanceHerdGestation` `:233-292` (nightly); `REPRODUCTION_CURVES.cow = {gestationDays:283, voluntaryWaitDays:60, targetCalvingIntervalDays:343, litterSize:1}` — `engine/livestock-growth.ts:359-385`. |
| Scheduler / Night caller | `advanceHerdGestation` called from `advanceHerdForTick` — `engine/livestock-tick.ts:579-583`; calving head gain `:584-591`; `birthGain` stacks with losses `:1157-1163`; birth/death movements `:1174-1218`; `applyDetail` at `:1220-1258` only for `cohort`/`individual` detail. |
| Persisted state + invariants | `herd.breeding`, `daysBred`, `daysSinceBirth`, `newbornHead`, `colostrum`, `genetics.records`; `GENETICS_LEDGER_CAP = 400` — `livestock-cohorts.ts` (`lat.md/livestock-systems.md:17`); invariants — `state/invariants-advanced-systems.ts:880` and `state/invariants-livestock.ts:77-110`. |
| Observation / alert | `REBREEDING_OVERDUE` — `livestock-tick.ts:469-490`; parturition due date in `get_herd_status` / `get_farm_status` — `tools/registry/foundation.ts:502-511`, `observe-views.ts:1587-1599`; `observe-alerts.ts:1111`. |
| Ledger / NAV | AI fee 1500/3500/6000¢ — `registry-livestock-husbandry.ts:400-427`; vet/pregnancy check 1500¢ — `:607-615`; assisted birth fee — `:763-771`; newborn head flows into herd value/NAV via `weanedHerdNavCents` (`livestock-value.ts:183-192`). |

## Assessment of the prompt's specific questions

- **450 d / BCS 2.5 gate live?** Yes — `breedingReady` at `registry-livestock-husbandry.ts:295-332`. Note: a purchased herd with no `daysSinceBirth` assumes `readinessAge = 450` (`:284`), so an age-less bought cow is immediately breedable. `source-verified`.
- **283 d gestation / 343 d interval real?** `advanceHerdGestation` increments one day per night tick and calves at `>=283` (`livestock-breeding.ts:255-291`); rebreeding pressure uses 343 via `rebreedingStatus` (`livestock-tick.ts:469-489`). `source-verified`.
- **Sire `beef-001` EPDs shift calf birth/wean weight and grade?** **No.** `calveAnimals` sets newborn `weightKg = SPECIES_GROWTH_CURVES[species].birthWeightKg` (35 kg) — `livestock-cohorts.ts:1096-1097,1145-1156`; `expressEpd` writes only `epds:{birth_weight:epd}` into the genetics ledger (`:1135-1168`). `advanceAnimalsGrowth` uses curve ceiling + feedShare with no EPD term (`:594-613`). `selectionIndex`/`inbreedingCoefficient` (`livestock-genetics.ts:137,158`) are read by genetics advice tools, not by weight or grade. `source-verified` — **BC-03**.
- **Growth 35/250/550/650, 540 d, FCR 6, replacement 0.15, lifespan 2920?** All present in `SPECIES_GROWTH_CURVES.beef_cow_calf` — `livestock-growth.ts:88-99`. But `GROWTH_SPECIES = ['feedlot','swine','broiler']` — `livestock.ts:42` — so `growthRatio` is `undefined` for `beef_cow_calf` and the live tick never grows `avgWeightKg` (`livestock-tick.ts:984-989`, `finalizeHerdTick:404-426`). `source-verified` — **BC-04**.
- **Breeding too early fails / too late misses window?** Early fails via readiness gate; "too late" is only observable through `REBREEDING_OVERDUE`, with no economic calving-window penalty. `source-verified`.
- **Pregnancy persists across year boundary?** `herd.breeding.daysBred` is a persisted integer; `advanceHerdGestation` does not reset on year rollover; detail-level births append genetics records keyed by year/day. `source-verified`. Note: prompt's premise "283-day gestation exceeds a single season" is **arithmetically false** (283 < 365); a day-1 breeding can calve on day 284 in the same season. `source-verified` — **BC-10**.

## Findings

- **BC-03 (High)** — EPDs are ledger-only; no production effect. Fix in `engine/livestock-cohorts.ts#calveAnimals` and `#advanceAnimalsGrowth`.
- **BC-04 (High)** — `beef_cow_calf` excluded from `GROWTH_SPECIES`; live herd weight static. Fix in `engine/livestock.ts#GROWTH_SPECIES` / `CALIBRATED_GROWTH_RATIO`, plus `CALIBRATED_SPECIES_BY_ID` at `livestock-tick.ts:98-106`.
- **BC-12 (Medium)** — caller-controlled `gestationDays` and `sireBirthWeightKg`.
- **BC-09 (Medium)** — parturition scheduled item due-date rollover: `dueDay: state.clock.day + gestationDays` with `dueYearIndex: state.clock.yearIndex` (`registry-livestock-husbandry.ts:515-524`); no consumer fires it; manual `parturition` action is required.

## Regression scenarios

- Positive: breed a 450-day-old, BCS 3 beef cow with `sireId:'beef-001'` → `OK`, `breeding.daysBred=0`; after 283 night ticks `head` increases by 1, `daysSinceBirth=0`, colostrum reserve 2 L, genetics offspring row with sire. (Proposed.)
- Negative: breed at `daysSinceBirth=300` → `BREEDING_NOT_READY` with no state change; call `parturition` at day 200 → `NOT_DUE` with `dueInDays`. After fixing BC-03, a `beef-001` calf should weigh more at birth than a zero-EPD sire calf; today both are 35 kg (negative-case evidence).
