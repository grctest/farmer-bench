# Stage 5 — Neonatal

Target run context: seed `1`, ruleset `realism_v1`, opening scenario
`buildStartingState`, horizon 365 days. Evidence class: **source-verified**;
no runtime probe.

## Scope

Use `give_colostrum` or `manage_livestock action=colostrum` / `give_colostrum` /
`feed_colostrum`, plus minerals, shelter and lambing-preparation actions. Trace
the two-day window, reserve/head integrity, missed calves, copper withdrawal,
cold/wet exposure, and Night neonatal mortality into herd state and alerts.

## Evidence matrix

| Requirement | Public tool/action + schema | Registration / availability | Handler | Engine mutation | Night/scheduler caller | Persisted state / invariants | Observation/alert | Evidence |
|---|---|---|---|---|---|---|---|---|
| Colostrum tool | `give_colostrum` (schema keys: `herdId`, `litres`, `calves`, `litresPerCalf`) | `foundation.ts#foundationToolEntries` order 132, phase `*`, **not gated by `LIVESTOCK_ONLY_TOOLS`** | delegates to `manageLivestock(state,{...input, action:'colostrum'})` | `src/farmbench/engine/livestock-nutrition.ts#giveColostrum` | direct | `herd.colostrum.reserveL`, `calvesFed`, `calvesMissed`, `lastFed*`; `assertHerdDepth` validates reserve≥0 and dates | response `fedCalves`, `missedCalves`, `litresUsed`, `colostrum` | source-verified |
| `manage_livestock` colostrum aliases | `action=colostrum\|give_colostrum\|feed_colostrum` | order 81; `colostrum` is in `MANAGE_LIVESTOCK_ACTIONS` | `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups` → `colostrumFollowup` | calls same `giveColostrum`; writes chain-audit entry (`dutyId:'breed'`, `evidenceTool:'give_colostrum'`) | direct | same as above | response + `get_herd_status.colostrum` | source-verified |
| Two-day window | — | — | `colostrumFollowup` | `COLOSTRUM_WINDOW_DAYS = 2`; `colostrumStatus` computes `ageDays` from `colostrum.lastBirth*`; window requires `0 <= ageDays <= 2`; future-dated birth stays closed; a closed window returns `VALIDATION_ERROR` non-destructively | — | birth date persisted by `recordHerdBirth` | `get_herd_status.colostrum.windowOpen`, `windowHoursLeft`, `reading`; `COLOSTRUM_WINDOW_OPEN` alert when un-fed with reserve | source-verified |
| Reserve/head integrity | — | — | `giveColostrum` | `calves` clamped by `newborns` when known; `capacityCalves` from reserve (or capped by `litres`); `litresUsed = min(available, fed*COLOSTRUM_LITRES_PER_CALF)`; never overdraws reserve; `fedCalves`/`missedCalves` persisted; `lastFed*` only on fed>0 | — | no invariant check on `newborns` vs head (bounded by `assertHerdDepth` only via non-negative ints) | `reserveL` readback | source-verified |
| Missed calves → mortality | — | — | `herdSufficiency` | `colostrumMortalityInputs(herd,clock)` → `neonatalCover = calvesFed/newborns`, `newbornShare = newborns/head`; `neonatalMortality = newbornShare*(1-neonatalCover)*0.02`; flows into `settleMortality` (`extraMortalityRate`) → `dailyMortality` | `advanceHerdForTick` calls `herdSufficiency` then `settleMortality` on Night | `tickMortalityDebt` carries fractional expected deaths; actual head loss uses `removeHeadAndValue` / `appendHerdMovement` death row | `herd.head` drop, `death` movement | source-verified |
| Dam disease × newborn | — | — | — | `advanceHerdForTick` computes `damDiseaseNeonatal = severity * newbornShare * (1-neonatalCover) * 0.02` and adds it to `neonatalMortality` in `settleMortality` | Night | same mortality settlement | same | source-verified |
| Copper withdrawal | `manage_livestock action=minerals` (`mineralBalancingDose`, `assessCopperPoisoning`) plus nightly `applyNightlyCopperDose` | order 81 | `mineralsFollowup` | `src/farmbench/engine/livestock-nutrition.ts#mineralBalancingDose` / `#assessCopperPoisoning`; `COPPER_TOXICITY_WITHDRAWAL_DAYS`; `COPPER_DOSING_PER_HEAD_CAP=100`; nightly settlement in `advanceHerdForTick` | Night | withdrawal stamps on herd; `copperAttributionCapped` | sale gate blocks during withdrawal; readout | source-verified |
| Cold / wet exposure | `manage_livestock action=shelter` (`shelterKind: open\|windbreak\|shelter\|barn`) and `action=microclimate` | order 81 | `shelterFollowup` / `microclimateLivestock` | `herdDiscipline(disciplineHerd, {calved, ...})`; `disciplineHerd` uses newborn age (from `newbornAgeDays = daysSinceCalving ?? herd.daysSinceBirth`); wet cold bedding penalises after `BEDDING_DRY_DAYS=7`; shelter fees `open 0 / windbreak 8000 / shelter 22000 / barn 60000` | Night | `shelterKind`, `healthPct`, `conditionScore`, `production` penalties | shelter readout; notices | source-verified |
| Lambing preparation | `manage_livestock action=lambing_prep\|lambing_prep` (not in `MANAGE_LIVESTOCK_ACTIONS`), `pensReady`, `iodineStocked` | action handler `lambingPrepFollowup` | `lambingPrepFollowup` | `kitReady` → 6000c fee → `state.shelter?`/readiness | — | — | — | source-verified (discoverability gap) |
| Night neonatal mortality routing (C-01 re-verify) | — | — | — | `herdSufficiency` uses `colostrumMortalityInputs` → `neonatalMortality` → `settleMortality` → `dailyMortality`; `mortalityCheck` symbol does not exist anywhere in `src/` or `tests/` (only a stale comment at `livestock-tick.ts:3`); `updateLivestockExtended` is test-only with no `src/` caller | Night | `tickMortalityDebt`; death movement | `mortality` appears in `alerts`/notices via head loss | **source-verified; C-01 resolved** |

## Discovery/observability

- `get_herd_status` exposes `colostrum.{windowOpen, windowHoursLeft, reading, reserveL, calvesFed, calvesMissed, newborns, ageDays}` for cattle species.
- `get_observation` merges the `colostrum:window:<herd>` alert naming `give_colostrum`.
- `give_colostrum` is visible even before the farm owns livestock (F-06).
- `lambing_prep` is a handler action but is **not** in `MANAGE_LIVESTOCK_ACTIONS` and not described in the tool; only reachable by guessing.

## Functional gates

| Gate | Result |
|---|---|
| Exposed | `give_colostrum` yes; `colostrum` alias yes; `lambing_prep` advertised? **no** (handler only) |
| Reachable | yes — window gate is understandable; missing reserve error is explicit |
| Executed | yes (source) — reserve consumption, missed-calf accounting, ledger chain audit |
| Effective | yes — `colostrumMortalityInputs` feeds `dailyMortality`; `assertLivestock` guards bounds |
| Observable and recoverable | yes — window/reading/alert with enabling tool |
| Settled and durable | yes — persisted `HerdColostrumState`; `newborns` resets on year rollover (`resetColostrumForYear`) |
| Repeatable | yes — each birth re-opens the window; year rollover clears stale newborn counts |
