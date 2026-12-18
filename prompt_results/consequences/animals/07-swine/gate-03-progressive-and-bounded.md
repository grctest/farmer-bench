# Gate 3 - Progressive and bounded

Prompt `07-swine` | Evidence: **source-verified** | No runtime probe.

## Trace tuple

- **Public tool/action**: repeated `manage_livestock` feed/water omissions, `buy_livestock`
  overstock, disease exposure, `send_to_processing`.
- **Schema**: see gate 1.
- **Availability**: livestock domain.
- **Handler/engine**: `livestock-tick.ts#advanceHerdForTick`,
  `livestock-tick-helpers.ts#settleMortality`, `livestock-husbandry.ts#herdDiscipline`,
  `livestock-ration.ts#heatIntakeFactor`/`#assessCreepZone`,
  `livestock-reserves.ts#dailyMortality`/`#conditionDrift`.
- **Scheduler/Night caller**: Night branch of the livestock tick.
- **Persisted state**: `head`, `healthPct`, `conditionScore`, `tickMortalityDebt`, `manureKg`,
  `disease.withinHerdPrevalencePct`.
- **Observation**: `HERD_PREVALENCE`, `HERD_ATTRITION`, reserve alerts, `get_herd_status`.
- **Recovery action**: feed/water, warmth, treat/vet, thin through `sell`/`cull`.
- **Buyer/disposal gate**: sale gate.
- **Ledger/NAV settlement**: mortality write-offs (`livestock-value.ts#applyMortalityWriteDown`),
  feed debits.

## Published clamps (source-verified)

- Mortality debt is clamped to `[-0.999, 0.999]` and settled as integer head in
  `settleMortality`; head loss is capped at `headAfterFox`.
- Overstock is capped at `2` (`((density-0.85)/0.15)*2`), contributing at most `1` health/day and
  `0.005/365` mortality/day.
- Within-herd prevalence mortality is capped by `WITHIN_HERD_MORTALITY_CAP` (0.0005/day).
- Thermal intake floor is `0.35` (`heatIntakeFactor`); heat mortality bands are bounded in
  `thermalBandsForDay`.
- Disease prevalence is bounded 0..100 and severity decays 0.01/night to a 0.1 floor.
- Per-head within-herd contact is capped at `WITHIN_HERD_CONTACT_CAP` (2).

## Gate verdict

**PARTIAL.** The mortality, disease, thermal and density legs are explicitly clamped and
integer-settled, and mortality debt persists rather than resetting.

Not bounded (source-verified):
- **Creep loss is repeated, not one-shot.** `herdDiscipline` applies
  `assessCreepZone(...).pigletLossHead` on every Night where `creepDue` holds. After a manual
  `parturition`/`assist_birth` resets `daysSinceBirth` to 0, `creepDue` stays true for 21 nights
  and a cold creep zone removes `ceil(10*0.25) = 3` head each night (about 63 head), plus the
  cold-wet leg for 7 nights - far beyond the 10-pig litter (SW-02).
- **First-farrow creep loss is sized by the whole herd.** On the farrow tick
  `newbornHeadFor(herd, herd.head)` falls back to `herd.head`, so a 100-head herd loses
  `ceil(100*0.25) = 25` head for a 10-pig litter (SW-01).
- **The swine manure pool has no upper bound or pressure consequence.** `updateLivestock`
  accrues `daily_manure_kg_per_head/4` per tick with no clamp or penalty; only an explicitly
  registered `manureStorage` facility can overflow, and overflow discards the excess mass after a
  one-time fine (SW-12).
