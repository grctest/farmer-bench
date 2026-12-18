# Findings and fixes - frost chain (re-audit)

Lens: stand kill, harvest-grade gates, forecast arming, protection capacity and
the structural buffer. Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. This re-audit ran **no runtime probe** - no
`bun test`, no full check chain and no 365-day simulation. Every item below is
therefore **source-verified** against current `src/` unless labelled otherwise.
The previous report's items are cited as **historical** where its claim is being
re-judged.

## Disposition of the previous audit's findings

| Id | Previous title | Disposition | Evidence |
|---|---|---|---|
| H1 | Guard stamped for the resolving night, agronomy reads the previous night's guard | **Still present** | `water-operations.ts#advanceWaterOpsNight` stamps `frostGuardOrdinal: now` (line 535); `agronomy.ts` compares `=== yearIndex * 365 + day - 1` (lines 1864-1868, 2109-2113) |
| M1 | Guarded frost still applies an unconditional quality penalty | **Still present (broader)** | `agronomy.ts` lines 2020-2032 multiply `thermalQuality * frostSurvivalFactor * gradedFrostFactor`; the survival factor applies on every guarded tick, even with no frost |
| M2 | `frostHarvestGateForField` has no production caller | **Still present** | Repo-wide grep finds only the definition at `water-operations.ts` line 810; no `src/` or test caller |
| M3 | Frost arm records are never pruned | **Resolved** | `retainedFrostArms` prunes at arm and night (`water-operations.ts` lines 345-351, 470-478); `MAX_FROST_ARM_RECORDS = 24` (line 78); invariant cap (`invariants-extra.ts` line 1340); test `tests/unit/engine/water-operations.test.ts` line 120 |
| M4 | Protection is not severity-toned | **Partially resolved** | `frostProtectionOutcome` now returns 0.85 at `<= 0 C` and 0.7 above 0 C (`water-rights.ts` lines 1436-1440), but nothing scales below 0 C or against hardiness |
| L1 | Hardiness and structural buffer not published in the crop/field guide | **Still present** | No `hardiness`/`FROST_CROP_HARDINESS_C`/`frostBufferC` in `observability.ts`, `observe.ts` or `observe-views.ts` field reads |
| L2 | Frost override is under-priced at planting | **Partially resolved** | `FROST_RISK` now returns `failedStandRisk` (`registry-work-order-planting.ts` line 1560), but the realized `frostStandFailed` draw stays in `effectData` and is not returned |

## Resolved since the previous audit

- **M3 - frost arm records are pruned.** `retainedFrostArms`
  (`water-operations.ts` lines 346-351) keeps only arms whose target ordinal is
  today or later; both `armFrostProtection` (line 390) and
  `advanceWaterOpsNight` (line 470) apply it, a `MAX_FROST_ARM_RECORDS = 24`
  cap is enforced at arm time (lines 411-423), the state invariant mirrors 24
  (`invariants-extra.ts` line 1340), and a test arms 30 consecutive nights
  (`tests/unit/engine/water-operations.test.ts` lines 120-135).
- **C-04 - per-night arm capacity (cross-audit id).** `MAX_FROST_ARMS_PER_NIGHT = 4`
  (`water-operations.ts` line 76) is enforced per target night (lines 392-410)
  and surfaced in `manage_water_ops action:status` (`registry/water-operations.ts`
  lines 365-373).
- **C-05 - one hardiness table (cross-audit id), as a shared-read claim.**
  Planting (`frostPlantingGate`), protection (`frostProtectionEligibility`),
  kill (`crop-kill-gates.ts#hardinessThresholdC`) and harvest
  (`frostHarvestGate`) all read `frostHardinessForCrop`; both harvest call
  sites pass `frostBufferC(field)` (`registry-work-order-harvest.ts` lines 539
  and 878). The table's *coverage* is still incomplete - see N1, which is why
  this is resolved only as "no forked table".

## Open findings

Severity-ranked. "Inherited" means the previous audit found it; "new" means this
re-audit found it.

### High

#### H1. (Inherited) The paid guard protects the night after the night it is priced against

- Evidence: `water-operations.ts#armFrostProtection` books an arm for
  `targetDay` (default `clock.day`, line 366). At Night D,
  `advanceWaterOpsNight` prices the outcome from
  `dailyWeather(seed, arm.targetDay)` (lines 489-490) and stamps
  `frostGuardOrdinal: now` (line 535). Agronomy runs before labor in the tick
  order (`labor-system.ts` line 546 is the Night caller), and reads
  `guardedLastNight = frostGuardOrdinal === yearIndex * 365 + day - 1`
  (`agronomy.ts` lines 1864-1868 and 2109-2113). `frostGuardActiveOn` documents
  the same previous-night convention (`water-rights.ts` lines 2097-2111).
- Impact: an arm bought for night D is never read by any day-D kill check; it
  becomes `guardedLastNight` on day D+1 while its survival factor was computed
  from day D's temperature. An agent that arms from the forecast for a cold
  night can pay 18,000 cents and still lose the stand on that night, and the
  guard it does get is priced against the wrong night's low.
- Fix: make the guard predicate phase-aware and shared. Add
  `frostGuardActiveForTick(guardOrdinal, clock)` returning `guard === now` on
  the night tick and `guard === now - 1` on day ticks, stamp arms with the
  target night ordinal, and resolve `frostProtectionOutcome` against the same
  night the guard will be read on. Add a test that arms on day D and asserts
  `guardedLastNight` is true in the Night-D kill gate.

#### N1. (New) Hardiness table omits corn, soybean and sorghum, so every frost gate silently passes the three biggest crops

- Evidence: `weather.ts#FROST_CROP_HARDINESS_C` (lines 55-83) lists 19 keys
  but none of `corn`, `soybean` or `sorghum`, although all three are in
  `catalog/schemas.ts#CROP_IDS` (lines 44-62). `isFrostTenderCrop` is a key test
  (`weather.ts` lines 98-100), and `FROST_TENDER_CROPS` is `Object.keys(...)`
  (`water-rights.ts` lines 1297-1299). Consequences: `frostPlantingGate`
  returns `gated: false` (`water-rights.ts` lines 1329-1336),
  `frostHarvestGate` returns `gated: false` (`weather.ts` lines 1477-1484),
  `frostProtectionEligibility` refuses with `CROP_NOT_FROST_TENDER`
  (`water-rights.ts` lines 1414-1416), and an arm naming corn can never earn a
  survival guard (`water-operations.ts` lines 493-494). Meanwhile the kill gate
  does run for them at the 0 C default (`crop-kill-gates.ts#hardinessThresholdC`
  lines 44-46), so a -3 C night kills corn while the planting/harvest/protection
  tools report no frost risk. `corn_early` is 2 C while `corn` is 0 C, an
  inconsistent threshold for the same species.
- Impact: the frost chain is bypassed for the three most planted crops; an
  agent gets a green light to plant or harvest into a killing forecast and
  cannot buy protection.
- Fix: add explicit entries for `corn`, `soybean` and `sorghum` (2 C, matching
  `corn_early` and the tender-annual band) and a load-time assertion that every
  `CROP_IDS` member has a hardiness entry. Add a unit test iterating `CROP_IDS`
  so a new crop cannot ship without one.

#### N8. (New) Two arms for one field on one day collide on record id and fail the Night invariant

- Evidence: `FrostArmRecord.id` is `FROST-${clock.yearIndex}-${clock.day}-${fieldId}`
  (`water-operations.ts` line 428) and does not include the target day.
  `ALREADY_CONTAINED` only blocks a second arm for the *same* target ordinal
  (lines 392-397), so arming for today and then for tomorrow on the same field
  is accepted (capacity and cash permitting). `assertWaterOpsState` rejects
  duplicate frost-arm ids (`invariants-extra.ts` lines 1357-1360), and the
  invariant runs at the Night close (`state/invariants.ts` line 202).
- Impact: a legal, plausible tool sequence (pre-arm tomorrow while arming
  tonight) throws a `TypeError` at the Night invariant gate, which surfaces as a
  harness failure rather than an agent mistake.
- Fix: key the record by target night, e.g.
  `FROST-${targetYearIndex}-${targetDay}-${fieldId}`, or upsert on
  `(fieldId, targetOrdinal)`. Add a test that arms two different target days for
  one field and runs `assertStateInvariants`.

### Medium

#### M1. (Inherited, broader) The guard's survival factor is an unconditional quality multiplier

- Evidence: `crop-kill-gates.ts` sets `frostSurvivalFactor` from the guard
  whenever `guardedLastNight` (lines 189-195) and uses it only to suppress the
  kill (line 204). `agronomy.ts` then multiplies it into
  `thermalQuality` together with `gradedFrostFactor` (lines 2020-2032). On a
  guarded day with no frost at all, `gradedFrostFactor` is 1 and the stand still
  takes a 0.7-0.85 thermal haircut for every tick of the day; on a severe
  guarded night the kill is prevented but `gradedFrostFactor` can be 0, zeroing
  the day's quality entirely.
- Impact: paying for protection can lower the season's quality product, and a
  successful rescue still loses a day of quality. This mutes the reward for the
  correct frost decision, which is the persona's whole edge.
- Fix: separate kill prevention from residual damage. Use
  `frostQuality = guardedLastNight
    ? Math.max(gradedFrostFactor, frostSurvivalFactor)
    : gradedFrostFactor`
  in `thermalQuality` and stop multiplying the survival factor a second time;
  when `gradedFrostFactor === 1` the guard should cost nothing. Add a test that a
  guarded mild night keeps thermal quality 1 and a guarded lethal night keeps at
  least the survival floor while preventing `killCause: 'frost'`.

#### M2. (Inherited) `frostHarvestGateForField` has no production caller and block harvest is ungated

- Evidence: only the definition exists at `water-operations.ts` line 810
  (repo-wide grep). `harvest_perennial_block` in
  `tools/registry/perennial-blocks.ts`/`engine/perennial-blocks.ts#harvestBlock`
  never calls a frost gate, so a dedicated block field (no annual stand) is not
  gated at all, and `lat.md/weather.md` line 27 describes the wrapper as the
  delegated gate (a doc overclaim).
- Impact: the perennial fallback the wrapper implements is unreachable; pure
  block harvests skip the frost decision the annual path gets.
- Fix: call `frostHarvestGateForField` from the perennial block harvest tool
  (and from the annual harvest sites) with the seeded forecast, or delete the
  wrapper and move its block-crop fallback into `frostHarvestGate`. Correct
  `lat.md/weather.md` either way.

#### M4. (Inherited, partially resolved) Protection is not toned to the forecast

- Evidence: `frostProtectionOutcome` (`water-rights.ts` lines 1428-1441) pays
  the same `FROST_PROTECTION_COST_CENTS` (18,000) and gives 0.85 for any
  protected night at or below 0 C, or 0.7 above, regardless of how far below
  the crop's hardiness the forecast is. Eligibility only bounds the forecast at
  hardiness + 3 (`FROST_PROTECTION_FORECAST_BUFFER_C`, line 1406).
- Impact: a marginal -1 C night and a -8 C night cost the same and get the same
  cap, so an agent cannot tell a good buy from a hopeless one.
- Fix: derive the lift from `thresholdC - forecastMinC`, e.g. a bounded
  `lift = clamp(0.35 * (threshold - forecast) / 3, 0.1, 0.35)`, and refuse
  protection when the forecast is far below what a 3 C guard can offset (or
  disclose `hopeless: true`).

#### N2. (New) A weaker arm is consumed and paid for while a stronger guard from the previous night is active, and grants nothing

- Evidence: `advanceWaterOpsNight` keeps the old field untouched when
  `activeFactor >= survivalFactor` (`water-operations.ts` lines 524-538) but
  still marks the arm `resolved` (lines 518-522) and publishes the
  `FROST_PROTECTION_RESULT` notice (lines 504-510). The old guard is stamped
  `now - 1` and expires on the next day, so the new arm's guard is never read.
- Impact: consecutive arms where the second night is milder (0.7 vs 0.85) are
  silently wasted - 18,000 cents with a notice claiming protection.
- Fix: always stamp a due arm at Night (the outgoing guard's day is over by then), or take
  `Math.max` and re-stamp to `now`; alternatively refuse the arm at tool time
  when an active guard exists. Add a test arming two consecutive nights where
  the second outcome is weaker and asserting the second guard is live the next
  day.

#### N3. (New) Frost decisions use regional temperature while the kill gate uses the field frost floor

- Evidence: the kill gate applies the field microclimate and the clamped frost
  floor `-2.2 + frostExposureC` in `agronomy-field-weather.ts` lines 142-146.
  The planting gate reads `dailyWeather` plus only the structure buffer
  (`registry-work-order-planting.ts` lines 179-191), the harvest gate reads
  `dailyWeather` (`registry-work-order-harvest.ts` lines 519-531), and the arm
  eligibility and outcome read `dailyWeather`
  (`registry/water-operations.ts` lines 134-139; `water-operations.ts` lines
  489-490). `get_field_microclimate` does publish the field-local tMin and the
  profile (`observability.ts` lines 2375-2447), so the information exists but
  the gates do not use it.
- Impact: a field in a frost pocket can be within its kill threshold while
  planting/harvest/arming report no risk, or the reverse for a warm pocket.
- Fix: resolve the gate temperature through `weatherForField` with the field
  profile (or call the same `settleFieldWeatherAndSoil` helper) in all three
  gates, and add a test pinning gate temperature to the kill gate's
  `frostKillMinC` on the same field/day.

### Low

#### L1. (Inherited) Hardiness, the tender list and the structural buffer are not published

- Evidence: `FROST_CROP_HARDINESS_C` (`weather.ts` lines 55-83),
  `FROST_TENDER_CROPS` (`water-rights.ts` lines 1297-1299) and
  `frostBufferC`/`FROST_BUFFER_C` (`protected-cultivation.ts` lines 84-97) have
  no tool read. `get_field_status` publishes `frostDamagePct` and a
  frost-escape projection (`observability.ts` lines 711, 892-905) but not the
  active guard, hardiness or buffer; `protectedView` lists structures without
  their frost value (`observe-views.ts` lines 5832-5841). The previous stage-1
  doc's claim that the buffer is published is **historical** and wrong.
- Fix: add advisory `hardinessC`, `frostTender`, `hardinessProvisional`,
  `frostBufferC` and `frostGuard` fields to `get_crop_guide`/`get_field_status`.

#### L2. (Inherited, partially resolved) The planting override does not disclose its realized outcome

- Evidence: the `FROST_RISK` rejection returns `failedStandRisk`
  (`registry-work-order-planting.ts` line 1560), but on override the seeded draw
  is stored as `frostStandFailed` in `effectData` (lines 1576-1589) and settles
  later through `crop-completion.ts` lines 946-954 (`planterPopulationFactor`)
  or `crop-zone-commit.ts` line 824 (seed quality 0). The tool result does not
  return the realized draw.
- Fix: return `frostStandFailed` and the expected population-loss share in the
  planting result and in the field observation, so the override is priced when
  it is taken.

#### N4. (New) Frost-protection eligibility ignores stand stage

- Evidence: `frostProtectionEligibility` (`water-rights.ts` lines 1409-1425)
  reads only cropId and forecast. The tool derives the crop from the stand or
  block (`registry/water-operations.ts` lines 108-112) and never checks stage.
- Impact: an agent can spend 18,000 cents arming a failed or mature stand,
  where the kill gate cannot use the guard (`crop-kill-gates.ts` line 148 skips
  mature/failed stands).
- Fix: pass `stage` into eligibility and refuse `mature`/`failed` stands
  (`code: 'STAND_NOT_PROTECTABLE'`), surfacing the reason in the tool result.

#### N5. (New) `frostRiskFlag` is write-only state

- Evidence: written at `registry-work-order-planting.ts` lines 552 and 1689,
  `registry-work-order-harvest.ts` lines 608 and 972, `scheduler/index.ts`
  lines 1524 and 1540; typed at `field-state.ts` line 207; type-checked at
  `invariants-foundation.ts` lines 124-125. Nothing reads it in `src/`, no
  observation projects it, and nothing clears it, so it stays true for the rest
  of the run after one frost-gated order.
- Fix: either publish it as a cleared-on-settlement advisory in the field read,
  or remove the writes and the field key (the tests asserting it would go too).

#### N6. (New) Dead frost seams and unused constants

- Evidence: `frostHarvestGateForField` (see M2); `PLANTING_FROST_HARDINESS_C`
  (`water-rights.ts` lines 1305-1306) is exported but has no reader;
  `frostHardinessIsProvisional` (lines 1268-1270) has no caller;
  `frostProtectionOutcome().costCents` (`water-rights.ts` line 1439) is never
  read (the arm already paid in `armFrostProtection`);
  `FrostArmRecord.forecastMinC` (`water-operations.ts` line 95) is stored but
  the Night outcome ignores it.
- Fix: delete the unused exports, or wire them (consume `costCents` in the
  outcome readout, use `forecastMinC` as the disclosed estimate at resolution,
  publish `PLANTING_FROST_HARDINESS_C` through the crop guide).

#### N7. (New) Frost constants are unregistered and severity is measured absolutely in the planting gate

- Evidence: the hardiness table, the 18,000 cent cost, the 0.85/0.7 survival,
  the 3 C buffer and `frostKillFactor`'s 2.2 C tender slope are all code
  literals; `PROVISIONAL_REGISTER` (`catalog/provisional.ts`) has no frost
  entry, while `water-rights.ts` lines 1268-1288 own a code-only provisional
  list. `frostPlantingGate` calls a night "severe" at `effectiveForecast <= 0`
  (`water-rights.ts` line 1353) while `frostHarvestGate` measures severity
  against the crop threshold (`weather.ts` line 1502), so a barley planting at
  -4 C is "not severe" but a pumpkin at 0 C is.
- Fix: register the frost constants with source ids (or document why they are
  exempt), and make the planting severity hardiness-relative
  (`effectiveForecast <= thresholdC - 2`) to match the harvest gate.

## Checked and working (source-verified, no runtime probe)

- The kill gate is a real state mutation: a zero frost factor without a guard
  sets `killCause: 'frost'`, and agronomy writes `stage: 'failed'`,
  `dailyQuality: 0`, `deathCause: 'frost'` and caps `cumulativeQuality` at 0.02
  (`agronomy.ts` lines 1922-1935, shared with zones through
  `crop-zones.ts#advanceZoneTick` lines 726-773).
- The structural buffer is real and capped: `FROST_BUFFER_C` is 4/2.5/1.5/1 C by
  structure kind (`protected-cultivation.ts` lines 84-90) and is added at the
  kill gate (`agronomy.ts` lines 1874-1877), the planting gate (via
  `frostAdjustedForecastMinC`) and both harvest call sites.
- Arming is priced and bounded: 18,000 cents posted to `crop_protection`
  (`water-operations.ts` lines 424-448), eligibility-gated on a tender standing
  crop and forecast (`water-rights.ts` lines 1409-1425), capped at four per
  night, and resolved at Night against seeded `tMinC` into a real field state
  stamp and a notice.
- Harvest frost risk reaches settlement: `frostQualityRisk` persists on the work
  order and multiplies the harvest value factor, capped at 0.5
  (`crop-completion-harvest.ts` lines 1317-1321 and 1374).
- The planting override reaches settlement: `frostStandFailed` cuts the planter
  population factor by `failedStandRisk` (`crop-completion.ts` lines 946-954)
  and zeroes zoned seed quality (`crop-zone-commit.ts` lines 824-826).
- `MAX_FIELD_SETBACK_M = 1_000` exists and is enforced through
  `boundedFieldSetback` (`water-rights.ts` lines 1494-1501); it is outside this
  lens but the prompt's claim is accurate.
