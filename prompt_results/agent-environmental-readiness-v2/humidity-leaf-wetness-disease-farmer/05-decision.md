# Stage 5 - Decision

**Contract:** can the agent act on disease pressure with a scouting or treatment work order that
mutates disease state?

**Result:** yes at source level. `scout_field` publishes a treatment decision with an economic
threshold, `spray_field` is gated on a fresh matching scout, and a completed fungicide cuts derived
pressure for 21 days and earns harvest-window credit. The scout's quality/expected-loss half remains
weather-blind (HL-02), and the observation alert pools guilds (HL-09). No runtime probe was run.

## Source chain

- Free walk: `scout_field` (`src/farmbench/tools/registry/field-work.ts`, entry at
  `field-work.ts:698-1027`). It validates the field and optional zone (`field-work.ts:710-728`),
  requires a stand (`field-work.ts:729-736`), computes `pestPressureComponents`
  (`field-work.ts:747-753`), selects a profile with `pestProfileForCrop` (`field-work.ts:762-764`),
  computes `fieldPestQuality` (`field-work.ts:777-805`), resolves field weather
  (`field-work.ts:807-822`), builds `pestEpidemiologyAdvice` (`field-work.ts:823-839`), applies
  seeded observation noise (`field-work.ts:840-890`), and prepends a scouting history entry with the
  treatment decision (`field-work.ts:915-940`). The result publishes per-guild observed pressure,
  `pestQuality`, `expectedLossPct`, `epidemiology` and an `advice` string
  (`field-work.ts:955-1024`).
- Paid visit: `scout_field_visit` (`src/farmbench/tools/registry/info-economy.ts:595-...`) charges
  `scoutingCostCents` and owner hours (`info-economy.ts:629-644`), builds a noisy record
  (`info-economy.ts:665-672`) and its own treatment decision (`info-economy.ts:673-700`).
- Advisory economics: `pestEpidemiologyAdvice`
  (`src/farmbench/tools/registry/field-work-advisory.ts:116-...`) derives leaf wetness and degree
  days, uses `stand.infectionPressure ?? pestAdvisoryPressure(...)` (`field-work-advisory.ts:160-172`)
  and returns `pestTreatmentDecision` (`field-work-advisory.ts:176-181`), whose
  `economicThresholdPressure` is the threshold (`src/farmbench/engine/pests.ts:1022-1059`).
- Booking gate: `sprayThresholdBlock`
  (`src/farmbench/tools/registry/field-work-resistance.ts:118-273`) requires a fresh matching scouting
  read (`field-work-resistance.ts:126-197`), refuses a below-threshold decision
  (`field-work-resistance.ts:198-221`) and a same-mode resistance limit
  (`field-work-resistance.ts:259-271`). `sprayGuild` maps `fungicide-*` to the disease guild
  (`field-work-resistance.ts:104-110`).
- Mutation: `cropWeatherStress`'s `recentFungicide` cut (`crop-zones.ts:1938-1943`) and
  `fieldPestQuality`'s `recentlySprayed` reset (`agronomy.ts:1044-1061`). Harvest credits the
  head/protectant window (`crop-completion-harvest.ts:936-1060`).

## What works

- The loop closes: pressure -> scout decision with threshold -> gate -> paid spray -> suppressed
  pressure and quality reset -> harvest window credit. An agent that never scouts is refused a
  fungicide booking on a crop with a published profile (`field-work-resistance.ts:168-180`).
- The scout publishes `economicThreshold`, `currentPressure`, `preventableLossPct`,
  `treatmentCostCentsPerAcre`, `netBenefitCentsPerAcre` and `treat` (`pests.ts:947-1019`), so the
  agent sees the economics, not just a flag.
- A below-threshold scout blocks the spray with `BELOW_ACTION_THRESHOLD` and the enabling tool
  (`field-work-resistance.ts:199-221`), which prevents blanket spraying.

## What is broken or missing

1. **HL-02 - scout components are weather-blind.** `scout_field` calls `pestPressureComponents`
   without a `weather` option (`field-work.ts:747-753`), while the agronomy tick passes
   `weather: pestWeatherInputFor(localWeather)` (`agronomy.ts:1633`). The scout's `pestQuality`,
   `expectedLossPct` and generic `advice` therefore ignore humidity/leaf wetness, even though the
   `epidemiology` block on the same card computes them from field weather
   (`field-work-advisory.ts:145-172`). On a wet day the card can disagree with itself.
2. **HL-09 - guilds are pooled in the alert path.** `pestScoutingAccumulatedPressure`
   (`pests.ts:249-275`) takes the max pressure over the last 7 days of history regardless of each
   entry's focus, and `pestObservationAlerts` (`pests.ts:634-699`) feeds that single number to
   weeds, insects and disease alike (`pests.ts:667-677`). A high weed scout can raise a disease alert
   naming a disease profile and recommending `spray_field`. `scout_field` also records one
   `pressure: max(weeds, insects, disease)` per entry (`field-work.ts:915-940`) rather than the
   per-guild values it returns.
3. **Guild matching can force repeated scouting.** The gate looks for a scout entry whose recorded
   profile guild matches the spray guild (`field-work-resistance.ts:126-151`). If `scout_field`'s
   profile selection picks a weed or insect profile because that pressure is higher, a fungicide
   booking finds no matching read and returns `SCOUT_REQUIRED`, even when the disease threshold was
   met. This is threshold logic rather than a defect, but it is not explained to the agent.
4. No decision surface for a *preventive* fungicide outside the susceptible window: the profile's
   stage gate zeroes pressure, so the scout advises hold, and the gate refuses the pass unless some
   other scout matches.

## Fix

- HL-02: pass the resolved field weather into the `pestPressureComponents` options in `scout_field`
  (`field-work.ts:747-753`), exactly as `agronomy.ts:1633` does.
- HL-09: carry `focus`/`guild` into the accumulated-pressure function and filter entries by the guild
  being evaluated; record per-guild `weeds`/`insects`/`disease` on the scouting entry instead of a
  single max.
- Explain in the `SCOUT_REQUIRED` data which guild the last scout covered, so an agent knows to scout
  the disease guild before a fungicide.

## Regression scenarios

- **Positive:** on a wet humid day, the scout card's `expectedLossPct` is higher than on a dry day
  for the same stand and stage, and a weed-focused scout with high weed pressure does not raise a
  `pest:threshold` alert for a disease profile.
- **Negative:** a dry day reproduces today's `pestQuality` and the same `economicThreshold`; a
  fungicide booked after a disease-guild scout within 45 days is still accepted, and a below-threshold
  scout still returns `BELOW_ACTION_THRESHOLD` with `enablingTool: scout_field`.
