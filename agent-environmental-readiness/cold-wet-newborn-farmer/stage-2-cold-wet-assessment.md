# Stage 2 — Cold-wet assessment (`assessColdWetNewborn`)

**Question:** are wet-cold conditions actually detected, do risk flags surface, and does the assessment mutate risk state?

## What works

- `assessColdWetNewborn` is **real, exported, and wired** (`src/farmbench/engine/livestock-ration.ts:930-985`; [[lat.md/livestock-systems#Nutrition and growth]], [[lat.md/nutrient-herd-detail#Body condition and hazards]]). It computes exposure as `shelterFactor × wetFactor × coldFactor × rainFactor` (`:951-964`) where shelter `barn=0 / shelter=0.25 / windbreak=0.55 / open=1` (`:951-958`), dry bedding `0.4` vs damp `1` (`:959`), cold bands from `tMin ≥10 → 0` through `<−10 → 1` (`:960`), and rain `0 mm → 0.3 / <5 mm → 0.6 / ≥5 mm → 1` (`:961`). `exposure < 0.1` returns `SHELTER_OK` (`:965-973`); otherwise `COLD_WET_RISK` with `healthPenalty = exposure×2` (`:977`), `newbornLossShare = min(0.3, exposure×0.3)` (`:978-980`), `outputMultiplier = 1 − min(0.3, exposure×0.25)` (`:981-982`).
- **Real inputs.** `herdDiscipline` calls it at `src/farmbench/engine/livestock-husbandry.ts:306-312` with `weatherForRunDay(...).tMinC/precipMm` (`:124-134`, real seeded weather), `herd.shelterKind`, a `beddingDry` derived from `care.lastBeddingYearIndex/lastBeddingDay` (`:293-303`), and `newborn = daysSinceBirth !== undefined && ≤ 7` (`:304-305`). This is not a no-op or notice-only path — see stage 6.
- The curve behaves sanely: `barn` zeroes exposure regardless of rain/cold, so a protected herd is genuinely safe; `open` + damp bedding + sub-zero + rain yields `exposure ≈ 0.7–1.0` and the full loss/penalty bands.

## What is broken or missing for an agent

- **The assessment is opt-in and inverted (F-01).** The whole cold-wet block is gated by `if (herd.shelterKind !== undefined)` (`livestock-husbandry.ts:292`), and `herdDiscipline` early-returns for any herd with no management seam (`:121`; `herdUnderManagement` at `:37-59`). A neglected herd with newborns but no shelter/bedding record gets **no cold-wet evaluation and no loss**. Declaring `shelterKind: 'open'` (a priced write, `registry-livestock-followups.ts:811-814,832`) is what *turns on* the risk. Neglect is strictly safer than naive engagement — the opposite of "punish neglect".
- **No risk flag reaches the agent before losses land (F-02).** The result is consumed silently inside `herdDiscipline`; its `note` is folded into a `HUSBANDRY_DISCIPLINE` notice emitted at Night (`livestock-tick.ts:369-380`), with no `COLD_WET_RISK` field in `HerdObservation` (`observe.ts:193-210`) and no enabling tool mapping (`observe.ts:2165-2179`). The agent never sees a "cold wet risk" status while it still has interactive phases to respond in.
- **`precipMm` is a single daily value, not an accumulative wetness state.** `dailyWeather` (`weather.ts:103-148`) produces a wet-day amount from a monthly normal × rain intensity (`:121-126`); there is no multi-day soaking / wind-driven-chill accumulator feeding the assessment, so "wet cold" is a same-day snapshot rather than a persistent exposure ([[lat.md/weather#Daily weather]]).
- **`newborn` is a herd-level flag, not a cohort.** It is true for the whole herd once `daysSinceBirth ≤ 7`, so the loss share is later applied to total head (F-03, stage 6). No per-cohort newborn state exists in the standard path ([[lat.md/livestock#Detail levels]]).

## Fix

Evaluate cold-wet exposure for every herd with a newborn flag, defaulting an unset `shelterKind` to `'open'` (and an unset bedding record to damp) so neglect is *not* the safe choice; keep legacy-identical behaviour only for herds with no newborns. Publish `coldWetExposure`/`coldWetRisk` and the `COLD_WET_RISK` note as an interactive observation/alert with `enablingTool: 'manage_livestock'` (`action: 'shelter'`/`microclimate`) and `husbandry_task` (`task: 'bedding'`) before Night. Add a bounded wet-cold accumulator on the herd seam and test a cold/wet seeded day against a sheltered control.

**Verdict for this stage:** detection math is live and correct in isolation, but it is gated off by default and invisible to the agent — the central readiness failure. See [findings-and-fixes.md](findings-and-fixes.md) F-01, F-02, F-03.
