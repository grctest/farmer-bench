# Findings and fixes — weather spray-stop breaches

Re-audit of prompt 53 after remediation. Lens: rain and wind spray stops, breach pricing
and drift physics. This is a **static** audit: `lat.md` docs, `README.md` and `src/` were read
and searched with grep/glob. **No runtime probe was run** — no tests, no check chain and no
365-day season simulation.

**Verdict: READY-WITH-GAPS.** The stop comparison, breach settlement (violation + drift
complaint + 3,000-cent rebook debit) and the drift-deposition complaint path are real. The
stop is still opt-in twice over (the rule itself and the strict pause), post-spray rainfast
wash-off is unwired, the penalty is flat, and the new `get_spray_stop_status` preview exposes
exact future weather (High) while its provider schema cannot carry the arguments it
advertises.

## Resolved since previous audit

- **No previous finding is fully resolved.** F1, F2, F3, F5 and F6 are still present; F4 is
  partially resolved.
- **F4 (no paired stop-vs-continue lens) — partially resolved.** A persona lens named
  `weather-spray-stop-breaches-farmer` now exists in `COUNTERFACTUAL_LENSES`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1074-1080`, committed in
  `docs/reference/scripted-year-baseline.json`) with arms `label-kept`/`breached` and yields
  160/70. But `cropLens` (`:529-543`) patches crop yield directly; it forces no weather day
  and prices no stop/breach/standing path, so it is a tautological proxy rather than a test of
  the mechanic.
- **Prompt-claimed "stopRule/breach preview gap is resolved" — partially resolved.**
  `get_spray_stop_status` (`src/farmbench/tools/registry/observability.ts:2815-2898`) really
  compares a supplied rule against a requested day. But its provider schema omits `stopRule`
  and `completionDay` (N2), it leaks exact future weather (N1), it is not quoted at booking,
  and the `spray_field` booking response still carries no stop-rule margin.
- The prompt's remaining caveat is confirmed: automatic pause is strict-ticket-policy only,
  no post-spray washoff is wired, and the breach penalty is flat.

## Disposition of the previous findings

| Finding | Disposition | Current evidence |
|---|---|---|
| F1 Automatic stop-rule pause is opt-in | **Still present** | `src/farmbench/engine/scheduler/index.ts#strictStopRuleBreach` (`:618-638`) requires `order.strictTicketPolicy === true`; `src/farmbench/tools/registry-work-orders.ts#withStrictTicketPolicy` (`:145-164`) stamps it only when `ticketPolicy === 'strict'` (`:2306`), and `#strictPolicyFromInput` (`:127-143`) defaults to `advisory`. |
| F2 No post-spray rainfast / wash-off | **Still present** | `src/farmbench/engine/application-constraints.ts#rainfastMet` (`:292-299`) is only read at booking (`:538`, `:1493`). `src/farmbench/engine/crop-interventions.ts#sprayRainWashoffFactor` (`:304-322`) has no caller, and `sprayCoverageEfficacy`'s `washoffFactor` (`:235-251`) is never supplied at `src/farmbench/engine/crop-operations.ts:1081-1087`. |
| F3 Flat breach penalty | **Still present** | `src/farmbench/engine/spray-ticket-terms.ts#SPRAY_STOP_COST_HOURS` is 2 (`:48`) and `SPRAY_STOP_HOURLY_COST_CENTS` is 1,500 (`src/farmbench/engine/crop-operations.ts:129`), posted flat at `:1246-1302`. `SPRAY_TICKET_REWORK_HOURS_CAP` (`spray-ticket-terms.ts:51`) caps only the uncalled vague-ticket draw (`:220-236`), not the stop cost that `lat.md/compliance-trade.md:37` says it caps. |
| F4 No paired stop-vs-continue lens | **Partially resolved** | Persona lens exists (`lifecycle-drivers-environmental.ts:1074-1080`) but is a direct yield patch via `cropLens` (`:529-543`); no forced weather day and no NAV/stop-cost metric. |
| F5 Stop decision ignores drift deposition | **Still present** | `spray-ticket-terms.ts#sprayStopBreach` (`:260-277`) compares only wind/rain cutoffs and does not import `driftDepositionFactor`; deposition is used only downstream for complaints and efficacy (`crop-interventions.ts:287-322`). |
| F6 Stop weather is daily, not per-pass | **Still present** | `spray-ticket-terms.ts#weatherForSprayStop` (`:245-257`) reads `dailyWeather(seed, day)` totals; there is no phase/round coordinate. |

## Open findings

No Critical findings. Severity order: High, Medium, Low.

### N1 [High] `get_spray_stop_status` is an exact future-weather oracle

- **Where:** `src/farmbench/tools/registry/observability.ts:2845-2864` (unbounded
  `completionDay` fed to `weatherForSprayStop`), `src/farmbench/engine/spray-ticket-terms.ts:245-257`,
  `src/farmbench/engine/weather.ts:419-426`.
- **Why:** `dailyWeather(seed, day)` is the seeded truth, not a forecast. Any day 1–365 can be
  requested and the returned `breached`/`reasons` can be binary-searched over a supplied
  cutoff to recover exact wind and precipitation. The tool is `phase: '*'` and read-only
  (`observability.ts:2819-2822`), so a profit-maximizing agent can plan every spray around
  perfect future weather, bypassing the skill-limited forecast design in
  `lat.md/weather.md#Forecasts`. The root README promises "no free oracle".
- **Fix:** bound `completionDay` to `state.clock.day` (or the booked order's due day); for
  future days use `forecastWeatherWithConfidence` behind `get_weather_forecast` and return the
  p10/p50/p90 band, not truth. Reject a future `completionDay` with a validation code.
- **Evidence:** source-verified.

### N2 [Medium] `get_spray_stop_status` advertises arguments its provider schema cannot carry

- **Where:** `src/farmbench/tools/registry/observability.ts:2824` (description promises
  `completionDay` and `stopRule`) versus
  `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (`:1401-1420`); there is no
  `TOOL_ARG_KEYS_BY_NAME` entry for the tool and neither `stopRule` nor `completionDay` is in
  `COMMON_TOOL_ARG_KEYS` (`:1199+`).
- **Why:** `fallbackArgKeysFor` yields only the generic key set (there is no per-tool
  entry), and `readToolArgKeys` then keeps only id-like or allowlisted arguments
  (`src/farmbench/tools/registry.ts:346-389`), so the provider schema carries `fieldId` but
  not the rule or the day. Native tool-callers therefore cannot see or send the two arguments
  the preview exists for; only `fieldId` works.
- **Fix:** add
  `get_spray_stop_status: ['completionDay', 'completion_day', 'stopRule', 'stop_rule']` to
  `TOOL_ARG_KEYS_BY_NAME`, add the same keys to `READ_ARG_ALLOWLIST`
  (`src/farmbench/tools/registry.ts:304-328`; read-tool schemas drop non-id arguments), and
  keep `stopRule`'s typed object fragment (`input-schema-fallbacks.ts:1679-1695`).
- **Evidence:** source-verified.

### N3 [Medium] `get_spray_stop_status` input handling can crash the harness or silently weaken the verdict

- **Where:** `src/farmbench/tools/registry/observability.ts:2832-2856`;
  `src/farmbench/engine/weather.ts:424-426`; `src/farmbench/engine/spray-ticket-terms.ts:260-277`;
  `src/farmbench/tools/registry-types.ts#numberArg` (`:405-412`).
- **Why:** `completionDay` 366 or larger reaches `dailyWeather` and throws `RangeError`,
  classified as a harness fault rather than an agent error; 0 and negative values silently
  fall back to today. `stopRule` values are accepted on `typeof === 'number'`, so NaN,
  Infinity and negatives pass (a negative cutoff always breaches); a string `stopRule`, which
  the schema allows, is ignored. When `context.seed` is undefined the tool returns
  `breached: false` even with a rule (`:2854-2856`).
- **Fix:** validate `completionDay` as a safe integer in `1..365` and cutoffs as finite
  non-negative numbers, returning `VALIDATION_ERROR` with the field; parse string rules with
  `parseSprayStopRule` or refuse them; return a `WEATHER_UNAVAILABLE` code instead of a false
  negative when no seed is available.
- **Evidence:** source-verified.

### N4 [Medium] Stop-rule weather is blind to the climate regime and persisted microclimate

- **Where:** `src/farmbench/engine/spray-ticket-terms.ts#weatherForSprayStop` (`:245-257`)
  versus `src/farmbench/engine/weather.ts#weatherForStateRead` (`:2125-2162`),
  `#resolveWeatherForDay` (`:2052-2122`), `#REGIME_SOLAR_WIND` (`:2170-2182`) and
  `#weatherForField` (`:991-...`); the label gate uses
  `src/farmbench/engine/crop-operations.ts#sprayDecisionWeather` (`:848-860`).
- **Why:** `weatherForSprayStop` calls `dailyWeather` plus `fieldWeather` with no climate and
  no field profile. Field status and observation resolve regime-aware weather, and the label
  checker uses the field's persisted microclimate profile. Wet/cool regimes raise wind
  15–20 %, and a persisted elevation changes field precipitation by up to ±50 %
  (`weather.ts:940`), so the stop preview/pause can disagree with the weather the agent sees
  and with the label gate it is supposed to protect.
- **Fix:** give `weatherForSprayStop` the same authority inputs as `weatherForField`
  (`seed`, `climate`, `yearIndex`, `day`, field profile) and route the scheduler and
  `get_spray_stop_status` through it.
- **Evidence:** source-verified.

### N5 [Medium] Two drift-risk tolerances, and buffer mitigation only in the advisory

- **Where:** `src/farmbench/engine/application-constraints.ts#DRIFT_RISK_TOLERANCE` 0.35
  (`:29`, used by `#sprayDriftDecision` `:40-66`), `src/farmbench/engine/community.ts#SPRAY_DRIFT_RISK_TOLERANCE`
  0.25 (`:1033-1052`), `src/farmbench/tools/registry/field-work.ts:392-416`,
  `src/farmbench/engine/observe-views.ts:3719-3763`,
  `src/farmbench/tools/registry/community.ts:1953`.
- **Why:** `spray_field` and the observation use the 0.35 default while `get_drift_risk` uses
  0.25. For risk in (0.25, 0.35] one surface says HOLD while the booking proceeds. The
  advisory also prices a caller `bufferM`, while `spray_field` calls `driftComplaintRisk`
  without the ticket buffer, so a planned buffer can show PROCEED while booking refuses (or
  the reverse). `lat.md/community-welfare.md:19` claims one shared tolerance authority.
- **Fix:** export one tolerance constant and use it at every call site; pass the ticket
  buffer into the booking drift check so the mitigation the advisory prices is the one the
  gate applies.
- **Evidence:** source-verified.

### N6 [Medium] `waterSetbackGate` is advisory-only and contradicts the enforcing label buffer

- **Where:** `src/farmbench/engine/community.ts#waterSetbackGate` (`:913-951`), published by
  `get_drift_risk` (`src/farmbench/tools/registry/community.ts:1961-1964`);
  `src/farmbench/engine/application-constraints.ts#bufferMet` (`:331-344`) with label
  `bufferM` values 10–20 m (`:703-759`); `src/farmbench/tools/work-order-label-checks.ts:396-397`.
- **Why:** the readout calls anything under 30 m a `WATER_SETBACK_VIOLATION`, but the spray
  gate checks only the product label buffer (10–20 m) against the nearest sensitive
  neighbour or field water distance. Nothing reads `WATER_SETBACK_MIN_DISTANCE_M`. A field
  25 m from water is flagged as violating yet books normally.
- **Fix:** either add the 30 m water setback to `checkStandardSprayBlocks` /
  `checkZoneSprayBlocks` and block with `WATER_SETBACK_VIOLATION`, or make the readout report
  the same label buffer and drop the violation code.
- **Evidence:** source-verified.

### N7 [Medium] One worked-through stop breach creates two separately fined violations

- **Where:** `src/farmbench/engine/spray-ticket-terms.ts:318-321`;
  `src/farmbench/engine/crop-operations.ts:1260-1277`;
  `src/farmbench/engine/compliance.ts#recordSprayStopBreachViolations` (`:878-899`, called at
  `:322`); `INSPECTION_FINE_CENTS` (`:812-838`);
  `src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight` (`:14-110`).
- **Why:** settlement records a `spray_drift` violation, then the `SPRAY_STOP_BREACH` notice
  is swept into a second `spray_stop_breach` violation. Each draws its own inspection and fine
  (7,500 + 6,000 base, escalating separately) on top of the 3,000-cent rebook debit. The
  comment at `compliance.ts:875` says one violation per field and day is intended.
- **Fix:** record one kind per event: either drop the `spray_drift` record in
  `priceSprayStopBreach` and let the notice-derived `spray_stop_breach` be authoritative, or
  make `recordSprayStopBreachViolations` skip a day/field that already carries a `spray_drift`
  entry.
- **Evidence:** source-verified.

### N8 [Medium] The whole stop/breach path is optional ticket metadata

- **Where:** `src/farmbench/engine/spray-ticket-terms.ts:264-265` (`sprayStopBreach` returns
  no breach without a rule), `:434-475` (rule parsing), `:522-524` (blank tickets book and
  run untouched); `src/farmbench/tools/registry-work-orders.ts:2079-2098`;
  `src/farmbench/engine/scheduler/index.ts:624-628`.
- **Why:** with no `stopRule`, `sprayStopBreach` never breaches, `strictStopRuleBreach`
  returns immediately, and no rebook debit, violation or drift complaint is priced. The label
  supplies no default cutoff. A profit-seeking agent can omit the field and never face the
  mechanic.
- **Fix:** derive a default stop rule from the label for every spray order (wind from
  `label.maxWindMph` converted to kph, rain from a published mm) unless the ticket overrides
  it; treat an absent rule on a labelled product as `INCOMPLETE_TICKET` regardless of policy.
- **Evidence:** source-verified.

### N9 [Low] Documented spray-term helpers are dead code

- **Where:** `src/farmbench/engine/spray-ticket-terms.ts#applySprayTicketDriftTerm`
  (`:186-213`) and `#sprayTicketReworkHours` (`:220-236`) have no production caller (only
  `sprayTicketDriftMultiplier` is used, `crop-operations.ts:1224`);
  `src/farmbench/engine/application-constraints.ts#applicationConditionsFromGeometry`
  (`:84-98`) has no caller; `src/farmbench/engine/crop-interventions.ts#sprayRainWashoffFactor`
  (`:304-322`) has no caller.
- **Why:** `lat.md/compliance-trade.md:45` names `applySprayTicketDriftTerm` as a live charging
  path, and the vague-ticket rework draw and post-spray wash-off exist only as uncalled
  helpers, so the docs overstate what runs.
- **Fix:** wire them into settlement (drift term through one call site, wash-off into
  `sprayCoverageEfficacy`) or delete them and update `lat.md/compliance-trade.md`.
- **Evidence:** source-verified.

### N10 [Low] `get_spray_stop_status` gives a partial, partly misleading verdict

- **Where:** `src/farmbench/tools/registry/observability.ts:2865-2894`;
  `src/farmbench/engine/work-windows.ts#assessWorkWindow` (`:189-200`).
- **Why:** the result carries the formatted rule and breach reasons but no observed
  wind/precipitation values, so the agent cannot see the margin. On breach it points at
  `manage_work_windows` rather than an order/stop verb (`resume_work_order`,
  `activate_work_order`) or `spray_field`. It also passes `field.trafficable` as the outdoor
  positional argument, so `sprayTrafficable` stays true and the published spray window reads
  open on a non-trafficable field.
- **Fix:** publish `{windKph, precipMm, cutoffs, margin}`; set `enablingTool` to the order verb
  (or `spray_field`); call `assessWorkWindow(state, field.trafficable, { sprayTrafficable:
  field.trafficable })`.
- **Evidence:** source-verified.

### N11 [Low] Rainfast dry-hours is a synthetic 0/48 proxy

- **Where:** `src/farmbench/tools/work-order-label-checks.ts:104` and `:357`
  (`precipMm > 0 ? 0 : 48`); `src/farmbench/engine/observe.ts:386-401` (hard-coded 24).
- **Why:** hours since rain is not tracked. A shower two hours ago across midnight reads as
  48 dry hours, and any rain today reads 0 even if it fell 20 hours ago. Label
  `rainfastHours` are 2–6, so the proxy changes bookings.
- **Fix:** persist the last-rain tick per field (or read the weather day history) and compute
  real hours since rain; publish the same value in observation.
- **Evidence:** source-verified.

### N12 [Medium] The documented standard label mode is unreachable; the default resolves strict

- **Where:** `src/farmbench/tools/work-order-label-checks.ts#strictLabelPolicy`
  (`:311-322`, returns true when unset), used at `:433-434` and `:465-479`;
  `lat.md/tool-domains.md:45`; `src/farmbench/tools/registry/field-work.ts:375`.
- **Why:** no public tool or run config sets `labelPolicy`, so `RAINFAST`, `WIND_SPEED`,
  `INVERSION`, `POLLINATOR` and `MAX_RATE` hard-block by default. The tool description and
  lat.md say standard mode prices these as warnings, and an agent cannot opt into standard.
- **Fix:** default to `'standard'` when unset (strict only when requested or run-configured)
  and expose `labelPolicy` on `spray_field`; or update the description and docs if
  strict-by-default is intended.
- **Evidence:** source-verified.

## Verified working

- **source-verified** stop cutoffs are compared against seeded field weather with named
  `wind`/`rain` reasons (`spray-ticket-terms.ts:245-277`).
- **source-verified** a worked-through breach records a violation, routes drift complaints
  with the ticket multiplier, posts a 3,000-cent rebook debit and emits one
  `SPRAY_STOP_BREACH` notice (`spray-ticket-terms.ts:285-336`;
  `crop-operations.ts:1220-1302`).
- **source-verified** the notice feeds a persisted `spray_stop_breach` violation
  (`compliance.ts:878-899`).
- **source-verified** drift deposition is real geometry and drives complaint probability and
  efficacy loss (`crop-interventions.ts:264-322`, `:344-438`).
- **source-verified** ticket precision halves/quarters complaint odds
  (`spray-ticket-terms.ts:167-183`).
- **source-verified** the strict ticket policy really pauses at dispatch, activation and each
  working tick (`scheduler/index.ts:618-651`, `:1071-1083`, `:1418-1437`).
- **source-verified** `rainfastMet` blocks a booking inside the rainfast window
  (`application-constraints.ts:292-299`, `:538`, `:1493`).
- **source-verified** `get_spray_stop_status` is registered read-only at phase `*`
  (`observability.ts:2815-2822`, `:2903-2922`).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = none (this audit ran nothing); **historical** = CHANGELOG/lat.md past
change.
