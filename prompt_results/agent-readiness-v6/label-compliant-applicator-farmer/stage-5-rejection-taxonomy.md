# Stage 5: rejection taxonomy

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Default refusing set | bad rate/wind/pollinator/stage | `BLOCKING_LABEL_REASONS` = 5 reasons | `isBlockingLabelReason(reason, strict=false)` | n/a | n/a | `LABEL_VIOLATION` with `blocks` | n/a | work-order-label-checks.ts:276,305 | source-verified |
| Strict refusing set | spray_field strict | `STRICT_BLOCKING_LABEL_REASONS` = 9 cuts | `isBlockingLabelReason(reason, true)` | n/a | n/a | `LABEL_VIOLATION` | n/a | work-order-label-checks.ts:291,447,482 | source-verified |
| Rate/annual/under-rate path | spray_field | Booked with warning; under-rate recorded as `spray_label` violation | `recordViolation` for each reason | Night inspection lottery | compliance violation seam | warnings in result | priced via standing/efficacy | work-order-label-checks.ts:205-213 | source-verified |
| Wind/drift/inversion/rainfast/temperature | spray_field | Computed from dailyWeather in checker conditions | Violations + warnings, not refusal | n/a | n/a | warnings | priced efficacy/standing | work-order-label-checks.ts:122-180 | source-verified |
| Pollinator/RUP | spray_field | Bloom + hives warning; `applicatorCertified` passed to checker | Priced under standard; refused under strict | Activation checks `sprayer_applicator` and `wps_handler` | certifications on worker | POLLINATOR_ADJACENCY warning with enabling tools | priced bloom hazard | work-order-label-checks.ts:141-144,217-242 | source-verified |

## Complete source trace

The prompt asks that every reason be traced to a booked/priced/rejected path rather than assumed from the pure checker. Source shows the five-reason default refusing set plus the nine-reason strict set; rate, annual-rate, under-rate, wind, drift, inversion, rainfast, temperature, pollinator, stage and RUP cuts are evaluated by `applicationViolationReasons` and recorded as violations/warnings when not refused. The RUP certification input is state-derived from the worker record (`certifications.includes("sprayer_applicator")`), and the activation layer additionally requires `sprayer_applicator` and `wps_handler` plus `spray_hand` (field-work.ts:147). The documented blocking taxonomy in `lat.md/tool-domains.md` matches source; the older four-reason claim is stale (L-05).

## Stage findings

- L-05: prior four-reason taxonomy is stale; source publishes five default reasons.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
