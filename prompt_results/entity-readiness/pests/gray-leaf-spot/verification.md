# Verification - `gray_leaf_spot` (Gray leaf spot)

Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a second year is assessed by source arithmetic only). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** = direct read of current `src/`; **committed-artifact** = dated `lat.md/`/`CHANGELOG.md` claim, not proof of today's behaviour; **not re-probed** = runtime status. A helper with no live caller is **not** an implemented loop, and runtime success is never inferred from source-only wiring.

## Symbol check table

| Check | Current source symbol | Evidence class | Result |
|---|---|---|---|
| profile and host/stage gate | pests.ts#PEST_PROFILES:127-141; #profileForCropState:264 | source-verified | PASS |
| degree-day / wetness math | pests.ts#pestDegreeDaysForDay:445; #leafWetnessHours:473; #diseaseInfectionPressure:504 | source-verified | PASS |
| live pressure to persisted state | agronomy.ts:513,1471-1473; crop-zones.ts:1500 | source-verified | PASS |
| threshold and treatment gates | pests.ts#economicThresholdPressure:642; field-work.ts#spray_field:181; application-constraints.ts:733 | source-verified | PASS |
| profile cost posts to cash | pests.ts:127-141 vs field-work.ts:181 | source-verified | OPEN (V-02) |
| loss reaches lot | crop-completion.ts:2160-2171,2331 | source-verified | OPEN (V-05) |
| advisory helpers correctly labelled | pests.ts:543,682; lat.md/precision-agronomy.md:45 | committed-artifact | PARTIAL (V-01/V-03) |
| dispatcher / profitability | not run | not re-probed | Not verifiable |
| V-01 | Prompt/design 'advisory-only' premise is stale for several h | source-verified | OPEN (High) |
| V-02 | 3000¢/acre profile treatment cost is not the spray cash char | source-verified | OPEN (High) |
| V-03 | Degree-day helper pair is dead; the profile DD band itself i | source-verified | OPEN (Low) |
| GL-01 | Beneficial release for a foliar disease is advisory-only | source-verified | OPEN (Low) |
| V-04 | Fixed alert crop value misprices the economic threshold | source-verified | OPEN (Medium) |
| V-05 | Wetness threshold is partly consumed; settlement does not pe | source-verified | OPEN (Medium) |

## Evidence classes used

- **source-verified** - direct read of the current `src/farmbench` file named in the row; arithmetic derived from it never claims runtime success.
- **committed-artifact** - a dated `lat.md/`, `CHANGELOG.md` or prior-pack statement; corroborates intent or a fix, not today's dispatcher behaviour.
- **not re-probed** - runtime status for every dispatcher, `bun test`, check-chain and live provider claim.

## Execution limits and non-claims

No public-dispatcher probe was authorized; no test suite, check chain or model provider was run. Every PASS is a source-wiring or arithmetic result. No profitability figure, yield saving, lot id or cash posting is claimed as an observed runtime outcome. Resolved items were re-derived from current source and are not counted as open gaps.
