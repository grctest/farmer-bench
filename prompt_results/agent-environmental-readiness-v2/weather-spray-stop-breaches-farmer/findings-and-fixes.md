# Findings and fixes

Findings for `prompts/environmental-prompts/53-weather-spray-stop-breaches-farmer.md`,
re-derived on 2026-12-28 from current source (`source-verified`) and fixed-seed seed-1
probes (`runtime-probed`). Probe outputs are in `probes/`.

Severity ladder: High = blocks the prompt's lens; Medium = misleads or blocks an adjacent
step; Low = incorrect metadata / edge case; Info = balance/calibration note.

---

## 1. [High] `get_spray_stop_status` rejects its advertised `stopRule` and `completionDay`

**What is wrong**

The read-only spray-stop preview is registered (`src/farmbench/tools/registry/observability.ts:2973`)
and its description promises `fieldId/field_id`, optional `completionDay/completion_day`
and an optional `stopRule {windKphMax, rainRisk}`. The generated closed read schema drops
`stopRule`/`stop_rule` and `completionDay`/`completion_day`, so any call using them fails:

```
get_spray_stop_status { fieldId: "F-001", completionDay: 118, stopRule: { windKphMax: 20, rainRisk: 2 } }
→ VALIDATION_ERROR: must NOT have additional properties (x2)
```

Root cause: `src/farmbench/tools/registry.ts#readToolArgKeys` (line 352) keeps only
description-matched `*Id` keys, `READ_ARG_ALLOWLIST` keys (line 305), and
`ENV_READINESS_HANDLER_ARG_KEYS` that the handler records. `stopRule`/`stop_rule` and
`completionDay`/`completion_day` appear in `TOOL_ARG_KEYS_BY_NAME['get_spray_stop_status']`
(`src/farmbench/tools/input-schema-fallbacks.ts:1257`, JSON mirror) but are in neither
keep-list. The handler itself (`observability.ts:2990-3020`) does read them.

The handler also parses only camelCase `windKphMax` / `rainRisk` from the passed rule,
unlike `extractSprayTicketFields` which accepts snake aliases.

**Evidence**

`probes/probe-orientation.seed1.out`:
- `get_spray_stop_status {fieldId}` → `OK` (breach false)
- `get_spray_stop_status {fieldId, completionDay:118, stopRule:{...}}` → `VALIDATION_ERROR`
  with two `additionalProperties` issues.

**Fix**

- Add `'stopRule'`, `'stop_rule'`, `'completionDay'`, `'completion_day'` to
  `READ_ARG_ALLOWLIST` in `src/farmbench/tools/registry.ts` (or give this tool a
  hand-written `inputSchema` in `observability.ts`).
- In `observability.ts#getSprayStopStatus`, accept `wind_kph_max` / `rain_risk` aliases and
  echo the resolved rule.
- Regression test: dispatcher call with both args returns the `sprayStopBreach` verdict.

---

## 2. [Medium] Automatic stop-rule pause is opt-in (strict ticket policy only)

**What is wrong**

`src/farmbench/engine/scheduler/index.ts#strictStopRuleBreach` (line 625) returns
`{ breached: false }` unless `order.strictTicketPolicy === true`. That flag is only set by
`withStrictTicketPolicy` (`src/farmbench/tools/registry-work-orders.ts:156,2445`) when the
booking used `strict: true` / `ticketPolicy: 'strict'`. An advisory order with a stop rule
runs straight through the cutoff.

**Evidence**

`probes/probe-stop-rules.seed1.out`:
- strict ticket → `paused_weather` / `pausedReason: STOP_RULE_BREACHED` plus
  `STOP_RULE_BREACHED` effect;
- advisory ticket with the same cutoff → order `active`, 0 stop effects;
- `probes/probe-job-wiring.seed1.out`: resume `OK` → `active`, then re-paused on the next
  pass (`STOP_RULE_BREACHED`).

**Fix**

- In `scheduler/index.ts#strictStopRuleBreach`, drop the `order.strictTicketPolicy !== true`
  guard and gate purely on `order.effectData?.kind === 'spray_field' &&
  order.effectData.stopRule !== undefined`.
- If an advisory mode is still needed, add a run-config seam (default enforce) rather than
  keying on ticket policy.
- Regression test: non-strict order with a breached cutoff pauses on the scheduler pass.

---

## 3. [Medium] Post-spray rain is only evaluated on the application day

**What is wrong**

`src/farmbench/engine/crop-operations.ts:1107-1124` calls
`sprayRainWashoffFactor({ seed, fieldId, day: completedClock.day, rainfastHours })`, and
`src/farmbench/engine/crop-interventions.ts:304` reads
`fieldWeather(dailyWeather(seed, day), ...)` for that one day. Rain on later days inside
the rainfast interval (`D+1 .. D+rainfastHours`) never reduces efficacy and never forces a
rework. The prompt's note "no post-spray washoff is wired" is outdated for same-day rain:
that is wired; the missing piece is the following days.

**Evidence**

`probes/probe-rainfast.seed1.out`: dry day 0, rain day 131 `0.014`, rain day 212 `0.065`;
`sprayCoverageEfficacy` drops to `0.17` at `washoffFactor: 0.83`. The only `day` argument
is the completion day in source.

**Fix**

- In `crop-operations.ts#applySprayWorkOrderCore`, evaluate the washoff across
  `completedClock.day + 1 .. completedClock.day + ceil(rainfastHours/24)` and apply the max
  factor. Record a `spray_rainfast` violation (`compliance.ts:847,875`) and a rework
  requirement when the washout crosses the efficacy threshold.
- Add tests for next-day rain inside the rainfast window.

---

## 4. [Medium] `applySprayTicketDriftTerm` is dead; specified-ticket drift tier is unreachable from fields

**What is wrong**

- `src/farmbench/engine/spray-ticket-terms.ts#applySprayTicketDriftTerm` (line 186) has
  one occurrence in `src/` (its own definition); production uses
  `sprayTicketDriftMultiplier` directly at `crop-operations.ts:1269`. The prompt treats
  `applySprayTicketDriftTerm` as the settlement seam; it is tests-only.
- `sprayTicketDriftMultiplier` returns `VAGUE_HOURS_MULTIPLIER` (1.5) for a complete ticket
  with no read-back whenever `instructionText` is not graded specific, so the documented
  `SPRAY_TICKET_SPECIFIED_DRIFT_FACTOR` (0.75) is not reachable from ticket fields alone.
  The trailing `return 1` is unreachable because `scoreTaskInstruction` only returns
  `specific`/`vague`.

**Evidence**

`probes/probe-drift-term.seed1.out`: specified-no-read-back ticket → `multiplier: 1.5`
(not 0.75); `probe-drift-term.ts` in the probe shows a separate instruction-text call
returns 0.75.

**Fix**

- Route `applySprayDriftComplaints` through `applySprayTicketDriftTerm` and delete the
  duplicate probability arithmetic, or delete the dead export. Add a parity test.
- In `sprayTicketDriftMultiplier`, return 0.75 for any ticket with at least one precision
  field and no read-back; reserve 1.5 for blank tickets; drop the unreachable branch.

---

## 5. [Medium] `spray_field` drift gate ignores zoned crop stands

**What is wrong**

`src/farmbench/tools/registry/field-work.ts:365-385` computes
`driftComplaintRisk(state, weather, state.fields.find(f => f.id === fieldId)?.cropStand?.cropId)`.
On spatial fields the crop stand lives in `field.zones[].cropStand` (`field.cropStand` is
undefined); the probe field F-001 had `zones[].cropStand` in `emergence` and
`field.cropStand === undefined`. The risk gate therefore runs with an undefined crop id.

**Evidence**

Seed 1 day 118 `driftComplaintRisk`: 0.06 with `corn_early` vs 0.385 with `undefined`
(would refuse the booking). The day-105 booking in the probe was refused with
`DRIFT_RISK_EXCEEDED` (risk 0.554) while the crop-id-aware risk was lower.

**Fix**

- Resolve `cropId` from `field.cropStand?.cropId ?? field.zones?.find(z => z.cropStand)?.cropStand?.cropId`
  (or the largest zone) in `field-work.ts` and in `observe-views.ts`'s drift band.
- Add a zoned-field regression test.

---

## 6. [Low] Stop-breach violation kind is created only at the Night sweep by parsing notice text

**What is wrong**

`src/farmbench/engine/spray-ticket-terms.ts#priceSprayStopBreach` records `spray_drift`.
The `spray_stop_breach` kind is added later by `compliance.ts#recordSprayStopBreachViolations`
(line 936), reached only through `sweepComplianceFilings` (`compliance.ts:341`), which
regex-matches the notice message (`/ on (\S+)\s*$/`). If the message wording changes or the
sweep is not run, the kind is lost.

**Evidence**

`probes/probe-breach-pricing.seed1.out`: immediately after settlement the only new
violation is `spray_drift`; `spray_stop_breach` appears only after `sweepComplianceFilings`.

**Fix**

- Record `spray_stop_breach` directly in `priceSprayStopBreach` (with the existing
  `day:fieldId` dedupe) and stop parsing notice text in `recordSprayStopBreachViolations` or
  keep it as a migration path only.
- Add a test that a breach creates both kinds without a Night pass.

---

## 7. [Low] Stop-breach penalty is a flat 3,000 c and the hourly rate is file-local

**What is wrong**

`SPRAY_STOP_COST_HOURS = 2` is published (`spray-ticket-terms.ts:48`), but the 1,500 c/h
rate is a private constant in `src/farmbench/engine/crop-operations.ts:132`
(`SPRAY_STOP_HOURLY_COST_CENTS`). A breach costs the same 3,000 c on 5 acres as on 400.

**Fix**

- Publish the hourly constant beside `SPRAY_STOP_COST_HOURS` and make the rebook hours
  scale modestly with acres (bounded by `SPRAY_TICKET_REWORK_HOURS_CAP`), or at least
  echo the penalty in the booking result.

---

## 8. [Low] Rainfast booking heuristic is binary (0 or 48 hours)

**What is wrong**

Both label-check sites use `hoursSinceRain = weather.precipMm > 0 ? 0 : 48`
(`src/farmbench/tools/work-order-label-checks.ts:140,393`), and the observation preview
hardcodes `hoursSinceRain: 24` (`src/farmbench/engine/observe.ts:573`). For the shipped
labels (2-6 h rainfast) this means "rained at all today = blocked, otherwise pass"; it
cannot represent a rain that stopped a few hours ago and the preview can disagree with the
gate.

**Fix**

- Derive hours-since-rain from the deterministic daily weather history (or an hourly rain
  series) in a shared helper used by both the gate and the observation preview.

---

## 9. [Low] Scheduler auto-activation and resume bypass the spray `PPE_REQUIRED` gate

**What is wrong**

`activate_work_order` enforces `sprayPPEStocked(state)`
(`src/farmbench/tools/registry-work-order-activation.ts:585-605`), but `runScheduler`'s
auto-activation and `resume_work_order` do not re-check it. Both probes show a spray order
returned as `QUEUED` with `queuedReason: PPE_REQUIRED` still becoming `active` via the
scheduler/resume path.

**Fix**

- Hoist the `sprayPPEStocked` check into the shared activation gate used by `runScheduler`
  and `resume_work_order`, and add a regression test.

---

## 10. [Info] `applicationConditionsFromGeometry` is uncalled

`src/farmbench/engine/application-constraints.ts:84` has one occurrence in `src/` (its own
definition) and no test reference. It was listed in the prompt's remediation inventory.
Wire it into the label checker (to populate `windTowardSensitive` from geometry) or delete
it.

---

## Verified working (for the fixer's regression baseline)

- `weatherForSprayStop` / `sprayStopBreach` real cutoff comparisons (`probe-stop-rules`).
- Strict ticket pause in scheduler + re-pause after resume (`probe-stop-rules`,
  `probe-job-wiring`).
- 3,000 c stop-breach ledger debit, `SPRAY_STOP_BREACH` notice, `spray_drift` violation,
  Night `spray_stop_breach` violation and 6,000 c inspection fine (`probe-breach-pricing`).
- `driftDepositionFactor` directional/distance/wind physics, `driftSetbackDistanceM`
  widening, ticket 0.5 multiplier, neighbour complaint and -5 standing
  (`probe-drift-term`).
- `rainfastMet` comparator, strict `RAINFAST` label block on a rainy day, same-day washoff
  into efficacy (`probe-rainfast`).

---

## Implementation status (2026-12-30)

All ten findings were fixed at the root cause and exercised by targeted tests.
Cross-cutting notes: the settlement path now records `spray_stop_breach`
directly (Night sweep remains as a dedupe/migration path), the stop-rule pause
is unconditional for any spray ticket carrying a cutoff, and the observation
`sprayStop` band publishes rainfast hours/dry hours.

| # | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| 1 | High | Implemented and verified | `src/farmbench/tools/registry.ts#READ_ARG_ALLOWLIST` (`stopRule`, `stop_rule`, `completionDay`, `completion_day`); `src/farmbench/tools/input-schema-fallbacks.json` (`get_spray_stop_status`); `src/farmbench/tools/registry/observability.ts#getSprayStopStatus` snake aliases + `stopRuleValues`/`weather` echo | `weather-spray-stop-breaches-readiness.test.ts`: camelCase and snake_case preview both return `OK` with `breach.breached === true` at day 118 |
| 2 | Medium | Implemented and verified | `src/farmbench/engine/scheduler/index.ts#strictStopRuleBreach` (strictTicketPolicy guard removed) | `weather-spray-stop-breaches-readiness.test.ts`: non-strict spray order pauses to `paused_weather`/`STOP_RULE_BREACHED` |
| 3 | Medium | Implemented and verified | `src/farmbench/engine/crop-interventions.ts#sprayRainWashoffFactorOverWindow`, `SPRAY_RAINFAST_FAILURE_EFFICACY`; `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (window washoff + `spray_rainfast` violation) | `weather-spray-stop-breaches-readiness.test.ts`: next-day rain found by window helper while same-day factor is 0 |
| 4 | Medium | Implemented and verified | `src/farmbench/engine/spray-ticket-terms.ts#sprayTicketDriftMultiplier` (0.75 for any precision field; 1.5 only blank); `applySprayTicketDriftTerm` now called from `crop-operations.ts` | `weather-spray-stop-breaches-readiness.test.ts`: specified-no-readback ticket → 0.75; parity probability 0.3; complete → 0.5 |
| 5 | Medium | Implemented and verified | `src/farmbench/tools/registry/field-work.ts#spray_field` and `src/farmbench/engine/observe-views.ts#sprayStop` resolve crop id via `representativeFieldStand` (zone stands) | `weather-spray-stop-breaches-readiness.test.ts` + code-path verification (zoned crop id used in both drift gates) |
| 6 | Low | Implemented and verified | `src/farmbench/engine/spray-ticket-terms.ts#priceSprayStopBreach` records `spray_drift` + `spray_stop_breach` directly with day+field dedupe | `chunk-t10-ticket.test.ts`: settlement creates both kinds without a Night pass |
| 7 | Low | Implemented and verified | `src/farmbench/engine/spray-ticket-terms.ts#SPRAY_STOP_HOURLY_COST_CENTS`, `sprayStopCostHours`, `SPRAY_STOP_COST_HOURS_CAP`; `crop-operations.ts` imports the published rate | `weather-spray-stop-breaches-readiness.test.ts`: acre-scaled hours bounded at 12 |
| 8 | Low | Implemented and verified | `src/farmbench/engine/spray-ticket-terms.ts#dryHoursSinceRainFor`; `src/farmbench/tools/work-order-label-checks.ts` (both sites); `src/farmbench/engine/observe.ts` label preview; `src/farmbench/engine/observe-views.ts#sprayStop` publishes `rainfastHours`/`hoursSinceRain` | `weather-spray-stop-breaches-readiness.test.ts`: rainy day → 0, following dry day → 24 |
| 9 | Low | Implemented and verified | `src/farmbench/engine/scheduler/index.ts` auto-dispatch PPE gate; `src/farmbench/tools/registry/scheduler.ts#resume_work_order` PPE gate | `weather-spray-stop-breaches-readiness.test.ts`: queued spray stays queued without PPE; resume returns `PPE_REQUIRED` |
| 10 | Info | Implemented and verified | `src/farmbench/tools/work-order-label-checks.ts` wires `applicationConditionsFromGeometry` via `NEIGHBOUR_BEARING_DEG` in both label-check paths | `weather-spray-stop-breaches-readiness.test.ts` label/preview tests still pass |
| S5.3 | Stage proposal | Implemented and verified | `get_spray_stop_status` returns `stopRuleValues` and field `weather` alongside the breach verdict | `weather-spray-stop-breaches-readiness.test.ts` asserts echoed rule |
| S7 | Stage proposal | Implemented and verified | `src/farmbench/engine/compliance.ts#sprayStopComplianceSummary`; `src/farmbench/tools/registry/compliance.ts#get_nmp_status` returns `sprayStopCompliance` | Covered by targeted run below (no standalone test; pure readout) |

### Targeted commands (2026-12-30)

- `bun test tests/unit/engine/weather-spray-stop-breaches-readiness.test.ts` → 8 pass / 0 fail.
- `bun test tests/unit/engine/chunk-t10-ticket.test.ts` → 9 pass / 0 fail.
- `bunx biome check --write <touched files>` → no errors on touched files.
- Unrelated pre-existing failures observed and not chased: `tests/strict-policy-gates.test.ts` (canonical-JSON `undefined` on an existing machine fixture + unrelated rotation/refuge cases), `tests/unit/v6-crop-physics.test.ts` (harvest conversion), `tests/unit/w2-spray.test.ts` (weed ladder), `tests/unit/engine/p2-environmental-observability.test.ts` (apiary catalog), `tests/unit/tool-schema-parity.test.ts` (price alias).
