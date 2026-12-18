# Findings and fixes — greenhouse climate IPM

Verdict **READY-WITH-GAPS**: the protected-cultivation seam is created, advanced and settled
from state on every Night tick (including owner-only farms), but the tool surface cannot
address a field or tune the climate, a climate-managed house pays two energy charges, and the
degree-hour reset left its pressure scale uncalibrated.

This is a static audit of this checkout. **No runtime probe was run** in this re-audit (no
tests, check chain or season simulation), per the operator constraints. Evidence labels:
**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.

## Remediation notes check

The prompt's post-remediation notes were verified against current `src/`:

- **source-verified** the named symbols exist and are consumed: `MIN_SUPPRESSION`
  (`src/farmbench/engine/beneficials.ts:63`, used at `:298` and `:378`),
  `pestAdvisoryPressure` (`src/farmbench/engine/pests.ts:1027`, called from
  `src/farmbench/tools/registry/field-work-advisory.ts:165`) and `solarGddModifier`
  (`src/farmbench/engine/phenology.ts:1186`, used by `effectiveGddForDay` at `:1178`).
- **source-verified** the shared Night caller is real: `advanceGreenhouseNight` runs from
  `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:544`) for both labour and
  owner-only farms (`:623-644`, `:1173-1181`).
- **source-verified** weather-blended humidity and the settlement factor exist
  (`src/farmbench/engine/greenhouse-climate.ts:228-248`, `:255-279`) and the factor reaches
  crop quality (`src/farmbench/engine/agronomy.ts:1743-1750`).
- **The note "none of the five findings was resolved" is stale.** F3 is resolved in the
  working tree (`greenhouse-climate.ts:507-510`) and F1 has a partial remediation (unpaid
  notice, no heat accrual) that still leaves humidity advancing for free. The note's
  "energy fails open" caveat is therefore still correct for humidity, and the "no paired
  lens" caveat is still correct.

## Disposition of the previous findings

| Id | Severity | Title | Disposition |
|---|---|---|---|
| F1 | Medium | Night climate energy fails open when cash is short | **Partially resolved** |
| F2 | Medium | No paired climate/IPM lens | **Still present** |
| F3 | Medium | Degree-hours never reset | **Resolved** |
| F4 | Low | Sticky count is capped and untyped | **Still present** |
| F5 | Low | Heat carry is heat-mode only | **Still present** |

## Resolved since the previous audit

- **F3 [Medium] Degree-hours never reset** — resolved. `advanceGreenhouseNight` now writes
  `degreeHours: energy.paid ? Math.max(0, inside - 10) : climate.degreeHours`
  (`src/farmbench/engine/greenhouse-climate.ts:507-510`), so the value is a per-night heat
  integral instead of a season accumulator. **committed-artifact** the unit test
  `degree-hour pressure tracks the latest night, not the season`
  (`tests/unit/engine/greenhouse-climate.test.ts:106-131`) pins the intent. Caveat: the
  pressure scale was not recalibrated for the new magnitude (M3 below).

## Open findings (severity-ranked)

Critical: none. 14 open findings below (2 High, 7 Medium, 5 Low).

## High

### H1 [High] `manage_greenhouse` provider schema drops the field id and climate knobs (new)

- **Where:** `src/farmbench/tools/registry/greenhouse.ts:40-285` (no `inputSchema`),
  `src/farmbench/tools/registry.ts:281-287`, `:392-413`, `:435-465`,
  `src/farmbench/tools/input-schema-fallbacks.ts:1401-1420`,
  `src/farmbench/providers/prompt.ts:185`.
- **Why:** for a schema-less mutation, the provider properties are `COMMON_TOOL_ARG_KEYS`
  filtered by `mutationToolArgKeys` against words in the tool description. The description
  (`greenhouse.ts:48-49`) never says "field", "setpoint" or "humidity", so `field_id`,
  `setpointC` and `targetHumidityPct` are absent from the provider schema even though the
  handler reads all three (`greenhouse.ts:90-96`) and dispatch validation accepts them
  (`setpointC`/`targetHumidityPct` are in the generated `all` key set behind
  `VALIDATION_ARG_KEYS`, `registry.ts:638-653`). The text cheat-sheet lists only
  `beneficialId` (`prompt.ts:185`). Every mutating action needs `fieldId`, and
  `action=climate` always resets setpoint to 18 °C and target humidity to 70%
  (`greenhouse.ts:95-96`).
- **Fix:** give `manage_greenhouse` an explicit `inputSchema` with `fieldId`, `action`
  (enum of enable/disable/climate/scout/beneficials/service/status), `mode` (enum),
  optional `setpointC`, optional `targetHumidityPct`, `beneficialId` and `lotId`; or at
  minimum add those words to the description. Make setpoint/target optional in the handler
  so omission preserves the current values instead of resetting them.
- **Evidence:** source-verified.

### H2 [High] Protected-structure energy is charged on top of climate-mode energy (new)

- **Where:** `src/farmbench/engine/automation.ts:846-856` (calls
  `advanceProtectedNight`), `src/farmbench/engine/protected-cultivation.ts:293-319` (sums
  every structure's `energyCentsPerNight`), `src/farmbench/engine/greenhouse-climate.ts:490-499`
  (mode energy) and `:517-534` (per-structure loop skipped when the aggregate memo exists).
- **Why:** the scheduler runs before labor (`src/farmbench/engine/systems.ts:131-149`), and
  on Night `runNightAutomations` (`src/farmbench/engine/scheduler/index.ts:2307-2314`) posts
  one aggregate `Protected-structure energy` charge for *all* structures before
  `advanceGreenhouseNight` runs. The greenhouse pass then charges
  `CLIMATE_ENERGY_CENTS[mode] × greenhouseEnergyFactorForDay(...)` for the same field and
  skips its own per-structure loop because the aggregate memo exists. A one-acre greenhouse
  on vent pays 900 + 400×factor; on heat 900 + 2,400×factor. When cash cannot cover the
  aggregate, the base charge is skipped and the climate charge runs on its own (with an
  unpaid notice only if cash is also below the mode bill), so the same house can pay less
  when cash-poor. `lat.md/crops.md#Greenhouse climate and IPM` and
  `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` describe the
  two charges separately and never say they stack.
- **Fix:** one energy authority. Either move protected energy entirely into
  `advanceGreenhouseNight`, or make `advanceProtectedNight` skip structures whose field has
  `greenhouseClimate` (pass the `FarmState` through and filter at
  `protected-cultivation.ts:296-300`). Publish the combined nightly cost. Replace the
  cross-module memo check (`automation.ts` uses `includes`, `greenhouse-climate.ts` uses
  `===`) with an explicit state flag or a per-structure once-key.
- **Evidence:** source-verified.

## Medium

### M1 [Medium] Night climate energy still fails open on humidity when cash is short (F1, partially resolved)

- **Where:** `src/farmbench/engine/greenhouse-climate.ts:327-366`
  (`chargeGreenhouseEnergyOrNotice`), `:300-320` (`chargeGreenhouseEnergy`), `:503-512`
  (humidity applied regardless of `energy.paid`), `:568-609` (`scoutGreenhouse` uses the
  silent charge).
- **Why:** the remediation adds a priced `GREENHOUSE_ENERGY_UNPAID` notice and suppresses the
  degree-hour integral when the bill cannot be paid, but the target-humidity pull, the vent
  exchange and the fault bump are still written, so a cashless farm keeps free humidity
  control. The unpaid amount is not accrued to `accounts_payable`, and scouting still charges
  through `chargeGreenhouseEnergy`, which silently returns the state unchanged when cash is
  short (tool reports `costCents: 0`).
- **Fix:** accrue the unpaid bill through `payOrAccrue`
  (`src/farmbench/engine/ledger.ts:373`) instead of skipping it, or skip the whole climate
  advance when it cannot be paid; route scouting through the same notice path.
- **Evidence:** source-verified.

### M2 [Medium] No paired climate/IPM counterfactual lens (F2, still present)

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1613-1624`
  (`COUNTERFACTUAL_LENSES`); no greenhouse entry exists (the only protected-related id is
  `protected-bloom` at `:844`).
- **Why:** the value of venting vs. heating and of a beneficial release is not measured by the
  harness, so the lens's central trade-off has no counterfactual evidence.
- **Fix:** add `greenhouse_vent`/`greenhouse_closed` and `greenhouse_release`/`no_release`
  pairs with a NAV metric and regenerate the reference artifact.
- **Evidence:** source-verified (registry); committed-artifact (reference artifact).

### M3 [Medium] Degree-hour pressure scale is stale after the per-night reset (new)

- **Where:** `src/farmbench/engine/greenhouse-climate.ts:31`
  (`DEGREE_HOUR_PRESSURE_SCALE = 600`), `:271-274` (settlement pressure), `:584-587`
  (sticky-card pressure), `:507-510` (per-night integral).
- **Why:** a per-night integral is at most about 30 degree-hours, so pressure is at most
  0.05. Heat carry contributes at most 0.0125 (1.25% of the 0.25 cap) and sticky-card pressure
  adds at most 0.05 over its 0.5 base. `lat.md/crops.md#Greenhouse climate and IPM` still
  says "accumulated warm degree-hours", so the doc and code now disagree. This is collateral
  from the F3 fix, not a reversal of it.
- **Fix:** recalibrate the scale to the per-night maximum (about 30) or keep a bounded
  multi-night accumulator with a documented decay; update the lat.md sentence.
- **Evidence:** source-verified; committed-artifact (lat.md).

### M4 [Medium] Greenhouse weather is regime-blind and ignores field weather (new)

- **Where:** `src/farmbench/engine/greenhouse-climate.ts:468`, `:477` (raw
  `dailyWeather(seed, clock.day)`), `src/farmbench/engine/weather.ts:419-508` (regime is an
  optional argument), `:895-951` (`fieldWeather`), `:991-1017` (`weatherForField`), `:2125-2163`
  (`weatherForStateRead`).
- **Why:** the persisted climate regime and event uplift are not applied, and field
  microclimate is never consumed. The same Night labor pass resolves injury weather through
  `weatherForStateRead` with `state.climate` (`labor-system.ts:816-823`), so the greenhouse is
  the odd path out. A wet/drought/heat year or a heat dome leaves the house integrating the
  neutral baseline.
- **Fix:** resolve the day through `weatherForStateRead` (`seed`, `state.climate`,
  `yearIndex`, `day`, events/tick) and optionally `fieldWeather` for the field profile; pass
  the resolved weather into `greenhouseDiseaseFactorForDay`,
  `greenhouseSettlementDiseaseFactor` and `greenhouseEnergyFactorForDay` instead of each
  calling `dailyWeather`.
- **Evidence:** source-verified.

### M5 [Medium] Sticky-card scouting is a heat proxy and releases are identity-free (new)

- **Where:** `src/farmbench/engine/greenhouse-climate.ts:568-609` (scout),
  `:612-642` (release), `:214` (generic 0.15 per release),
  `src/farmbench/engine/state/field-state.ts:65-68` (records carry only ordinals),
  `src/farmbench/engine/beneficials.ts:73-84` (field records winter-kill).
- **Why:** `count = floor(noise × 40 × (0.5 + min(1, degreeHours/600)))` has no pest state
  input; a cold night collapses the count into its noise band even in an infestation, and a
  release never lowers it. The
  under-cover record cannot be attributed to an organism or guild, so the IPM release only
  generically damps humidity disease. The same purchase also keeps two clocks: the field
  record dies at the year boundary while the under-cover record persists across it. After
  the per-night reset (F3) the 20-count alert needs noise ≥ 0.91 and is impossible below
  about 10 °C inside.
- **Fix:** persist `beneficialId`/target guild on the under-cover record and scope
  suppression to it; drive the count from real pest pressure (the field
  `pestPressureComponents` path exists) or label it a heat proxy; align the two persistence
  clocks; publish count/threshold rather than the raw count.
- **Evidence:** source-verified.

### M6 [Medium] Three disease-factor authorities; the settlement value is unpublished (new)

- **Where:** `src/farmbench/engine/observe-views.ts:3708-3711` (bare stored humidity),
  `src/farmbench/tools/registry/greenhouse.ts:238-242` (weather-blended),
  `src/farmbench/engine/greenhouse-climate.ts:255-279` (weather-blended + heat carry, used by
  settlement at `src/farmbench/engine/agronomy.ts:1743-1750`).
- **Why:** the agent sees one value in the field observation, another in the status tool, and
  settlement prices a third. The stored humidity already integrates outside RH every Night
  (`greenhouse-climate.ts:484-487`), and the read paths blend outside RH in again
  (`:228-248`), so the exchange is applied twice in the status/settlement reads. The humidity
  alert (`:723`) reads stored humidity only.
- **Fix:** one published authority: expose `greenhouseSettlementDiseaseFactor` (or a clearly
  labelled decomposition) everywhere, and let either the Night integration or the read-time
  blend own the outside exchange, not both. Base the alert on the same effective humidity.
- **Evidence:** source-verified.

### M7 [Medium] No climate energy readout or fault-consequence disclosure (new)

- **Where:** `src/farmbench/tools/registry/greenhouse.ts:215-278` (status),
  `src/farmbench/engine/observe-views.ts:3696-3718` (field block),
  `src/farmbench/engine/greenhouse-climate.ts:21-25` (cost table), `:369-424` (residual).
- **Why:** neither read publishes the per-mode cost, the weather factor, the effective cost
  for tonight, or the consequence of letting a fault expire (a 1,500¢ residual debit, posted
  only when cash covers it). The unpaid-energy notice points at `action=status`, which cannot
  change the mode or show the cost. `get_protected_structure_status` publishes the structure
  profile energy but not the climate-mode table
  (`src/farmbench/tools/registry/crop-animal-expansion.ts:234-249`).
- **Fix:** project `effectiveEnergyCents`, the mode cost table and the fault expiry
  consequence into both status and the field block; point the unpaid notice at
  `manage_greenhouse action=climate`.
- **Evidence:** source-verified.

## Low

### L1 [Low] Sticky count is capped and untyped (F4, still present)

- **Where:** `src/farmbench/engine/greenhouse-climate.ts:29` (`MAX_STICKY_COUNT = 40`),
  `:33` (`STICKY_PEST_ALERT_THRESHOLD = 20`), `:588-591`.
- **Why:** the count is a scalar with no pest guild and the 40 cap means a severe infestation
  reads the same as a moderate one. The new pest profile
  (`two_spotted_spider_mite`, `src/farmbench/engine/pests.ts:368-381`) does not type the
  sticky reading.
- **Fix:** store the guild on the reading and publish pressure as count/threshold (see M5).
- **Evidence:** source-verified.

### L2 [Low] Heat carry is heat-mode only (F5, still present)

- **Where:** `src/farmbench/engine/greenhouse-climate.ts:269-270` (`heatingLoad` only when
  `mode === 'heat'`), `:476` (closed mode is `outside + 3`).
- **Why:** a hot closed or vented house accumulates degree-hours but adds no settlement
  pressure, and closed mode has no solar gain.
- **Fix:** include solar gain in the closed-mode inside temperature and apply the degree-hour
  term whenever inside exceeds the crop base, independent of mode.
- **Evidence:** source-verified.

### L3 [Low] Fault lifecycle reads are inconsistent (new)

- **Where:** `src/farmbench/engine/greenhouse-climate.ts:446-465` (fault roll keyed by
  `clock.day`, not absolute day), `src/farmbench/tools/registry/greenhouse.ts:234` (raw
  `climate.fault` in status), `greenhouse-climate.ts:369-398` (residual notice claims wear
  was booked even when cash is short), `:750-761` (scout-due and humidity alerts carry no
  enabling tool).
- **Why:** the same RNG coordinate repeats every year on the same day; status can show an
  expired fault that `activeFault` no longer honours; the residual message overclaims when the
  debit is skipped; the two alerts are non-actionable.
- **Fix:** key the roll by the absolute ordinal, project `activeFault` in status, word the
  residual notice conditionally, and attach enabling tools to the alerts.
- **Evidence:** source-verified.

### L4 [Low] `disableGreenhouseClimate` can report OK without clearing the seam (new)

- **Where:** `src/farmbench/engine/greenhouse-climate.ts:141-158`,
  `src/farmbench/engine/protected-cultivation.ts:173-202`.
- **Why:** when the field carries `greenhouseClimate` but no matching record in
  `extendedSystems.protectedStructures` (legacy or migrated state), the function passes an
  empty structure id to `clearProtectedStructureSeams`, which returns the state unchanged,
  yet the tool reports OK. The climate seam keeps drawing energy.
- **Fix:** clear the field's `protectedStructure`/`greenhouseClimate` directly when no
  structure record matches, or return `NOT_FOUND` instead of OK.
- **Evidence:** source-verified.

### L5 [Low] Energy-factor calibration is coarse (new)

- **Where:** `src/farmbench/engine/greenhouse-climate.ts:282-297` (energy factor), `:268`,
  `:291` (daily mean temperature), `:509` (fixed 10 °C degree-hour base).
- **Why:** closed mode always costs 800¢ regardless of weather; heating demand uses
  `(tMin + tMax)/2` rather than the night minimum, understating cold-night heating; and
  degree-hours use a fixed 10 °C base instead of the stand's base temperature.
- **Fix:** price closed mode from outside temperature (or a solar/heat term), use `tMinC`
  for heating demand, and pass the crop base temperature into the degree-hour integral.
- **Evidence:** source-verified.
