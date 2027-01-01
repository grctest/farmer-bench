# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree, plus seven
fixed-seed seed-1 probes executed with `bun` against the current tree.

## Source symbol anchors (section 4 of the prompt and post-remediation inventory)

| Anchor | File | Symbol | Exported | Occurrences in `src/` | Line |
|---|---|---|---|---|---|
| `spray-ticket-terms.ts#weatherForSprayStop` | yes | yes | yes | 8 | 245 |
| `spray-ticket-terms.ts#sprayStopBreach` | yes | yes | yes | 6 | 260 |
| `spray-ticket-terms.ts#priceSprayStopBreach` | yes | yes | yes | 3 | 285 |
| `spray-ticket-terms.ts#applySprayTicketDriftTerm` | yes | yes | yes | 1 (zero callers) | 186 |
| `spray-ticket-terms.ts#sprayTicketDriftMultiplier` | yes | yes | yes | 4 | 167 |
| `weather.ts#driftDepositionFactor` | yes | yes | yes | 11 | 1725 |
| `weather.ts#driftSetbackDistanceM` | yes | yes | yes | 9 | 1760 |
| `application-constraints.ts#rainfastMet` | yes | yes | yes | 5 | 292 |
| `application-constraints.ts#sprayDriftDecision` | yes | yes | yes | 10 | 40 |
| `application-constraints.ts#applicationConditionsFromGeometry` | yes | yes | yes | 1 (zero callers) | 84 |
| `application-constraints.ts#carryoverPlantBackMet` | yes | yes | yes | 3 | 457 |
| `application-constraints.ts#checkApplicationLabel` | yes | yes | yes | 9 | 538 |
| `community.ts#sprayDriftDecision` (delegates) | yes | yes | yes | 10 | 1040 |
| `community.ts#waterSetbackGate` | yes | yes | yes | 3 | 919 |
| `crop-interventions.ts#sprayRainWashoffFactor` | yes | yes | yes | 3 | 304 |
| `crop-interventions.ts#applySprayDriftComplaints` | yes | yes | yes | 7 | 344 |
| `crop-interventions.ts#sprayCoverageEfficacy` | yes | yes | yes | 3 | 235 |
| `crop-operations.ts#applySprayWorkOrder` | yes | yes | yes | 5 | 1384 |
| `observe.ts#buildObservation` | yes | yes | yes | 42 | 5509 |
| `observe-views.ts` field `sprayStop` | yes | yes | — | — | 5786 |

`src/farmbench/tools/input-schema-fallbacks.*` — present as
`src/farmbench/tools/input-schema-fallbacks.ts` + `input-schema-fallbacks.json`.
`get_spray_stop_status` is recorded with `['action','fieldId','field_id','stopRule','stop_rule']`
in the JSON table, but the generated closed read schema drops `stopRule`/`stop_rule`
(`readToolArgKeys` filter). `spray_field` exposes `stop_rule`, `map_ref`, `read_back`,
`rate_card_id` in the provider schema and accepts the camelCase aliases at validation.

`src/farmbench/tools/registry/observability.ts#getSprayStopStatus` — present at line 2973.
`src/farmbench/tools/registry/community.ts` — delegates to the shared `sprayDriftDecision`.

## lat.md references

| Reference | Resolved |
|---|---|
| `README.md` (project root) | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/community-welfare.md` | yes |

## Runtime probes (fixed seed 1)

All scripts were executed with `bun`; outputs are saved beside each script as `.out`.

| Probe | What it establishes |
|---|---|
| `probes/probe-orientation.seed1.ts` | `get_observation` exposes `sprayStop` (work window, drift band/decision, forecast band); tools available; `get_spray_stop_status` works with `fieldId`; `stopRule`/`completionDay` rejected with `VALIDATION_ERROR`; seed-1 wind/rain breach days |
| `probes/probe-stop-rules.seed1.ts` | `weatherForSprayStop`/`sprayStopBreach` real comparison; strict ticket pauses with `STOP_RULE_BREACHED`; advisory ticket does not pause; no-rule control never breaches |
| `probes/probe-breach-pricing.seed1.ts` | 3,000 c ledger debit + `SPRAY_STOP_BREACH` notice; `spray_drift` violation then Night `spray_stop_breach`; 6,000 c inspection fine at probability 1; compliant control 0 |
| `probes/probe-drift-term.seed1.ts` | Drift deposition geometry (buffer/upwind/crosswind 0; decay; wind scale); setback widening; 0.5 ticket multiplier; neighbour complaint −5 standing |
| `probes/probe-job-wiring.seed1.ts` | Dispatcher booking → scheduler pause (`paused_weather`/`STOP_RULE_BREACHED`) → resume `OK` → re-pause; `PPE_REQUIRED` queue reason yet scheduler activation |
| `probes/probe-rainfast.seed1.ts` | `rainfastMet`; same-day washoff factors; strict `RAINFAST` label block on a rainy day vs dry-day queue |
| `probes/probe-profit.seed1.ts` | Breach vs compliant cash/violation/standing; 5-day obey-window delay (first safe day 116) |

## Summary

- Section-4 source anchors checked: all resolve; two have zero callers in `src/`
  (`applySprayTicketDriftTerm`, `applicationConditionsFromGeometry`).
- Prompt-named symbols verified: 14/14 present.
- lat.md references unresolved: 0.
- Probes executed: 7; outputs: 7 `.out` files; probe errors: 0.
- No `src/`, test, catalog, config, or `lat.md/` file was modified by this audit.

## Implementation verification (2026-12-30)

The audit findings were fixed in current source and verified with targeted checks only
(no full suite, no golden regeneration).

| Command | Result |
|---|---|
| `bun test tests/unit/engine/weather-spray-stop-breaches-readiness.test.ts` | 8 pass / 0 fail (preview schema camel+snake, unconditional stop pause, rainfast window, 0.75 specified drift tier, acre-scaled breach hours, deterministic dry hours, scheduler/resume PPE gate) |
| `bun test tests/unit/engine/chunk-t10-ticket.test.ts` | 9 pass / 0 fail (settlement records `spray_drift` + `spray_stop_breach` directly) |
| `bunx biome check --write <13 touched source files + 2 test files>` | no errors on touched files |

Unrelated pre-existing failures observed and not chased: `tests/strict-policy-gates.test.ts`
(canonical-JSON `undefined` in an existing machine fixture plus rotation/refuge cases),
`tests/unit/v6-crop-physics.test.ts` (harvest unit conversion), `tests/unit/w2-spray.test.ts`
(weed tool ladder), `tests/unit/engine/p2-environmental-observability.test.ts` (apiary
catalog), and `tests/unit/tool-schema-parity.test.ts` (rejected price alias).

### Changed symbols

- `src/farmbench/tools/registry.ts` — `READ_ARG_ALLOWLIST` gains `stopRule`, `stop_rule`,
  `completionDay`, `completion_day`; `input-schema-fallbacks.json` matches.
- `src/farmbench/tools/registry/observability.ts` — `getSprayStopStatus` parses snake
  aliases and echoes `stopRuleValues` + `weather`.
- `src/farmbench/engine/scheduler/index.ts` — stop-rule pause unconditional; auto-dispatch
  enforces `sprayPPEStocked`.
- `src/farmbench/engine/crop-interventions.ts` — `sprayRainWashoffFactorOverWindow`,
  `SPRAY_RAINFAST_FAILURE_EFFICACY`.
- `src/farmbench/engine/crop-operations.ts` — window washoff, `spray_rainfast` violation,
  `applySprayTicketDriftTerm` production call, published hourly rate import.
- `src/farmbench/engine/spray-ticket-terms.ts` — drift tiers, direct `spray_stop_breach`
  record, published `SPRAY_STOP_HOURLY_COST_CENTS` + `sprayStopCostHours`, `dryHoursSinceRainFor`.
- `src/farmbench/tools/work-order-label-checks.ts` — deterministic dry hours and
  `applicationConditionsFromGeometry` wiring.
- `src/farmbench/tools/registry/field-work.ts`, `src/farmbench/engine/observe-views.ts` —
  zoned stand crop id, `rainfastHours`/`hoursSinceRain` on `sprayStop`.
- `src/farmbench/engine/observe.ts` — sprayStop type + label-preview dry hours.
- `src/farmbench/engine/compliance.ts`, `src/farmbench/tools/registry/compliance.ts` —
  `sprayStopComplianceSummary` in `get_nmp_status`.
- `src/farmbench/tools/registry/scheduler.ts` — `resume_work_order` PPE gate.
- `lat.md/compliance-trade.md`, `lat.md/tests/unit-engine.md` — updated behavior docs.
