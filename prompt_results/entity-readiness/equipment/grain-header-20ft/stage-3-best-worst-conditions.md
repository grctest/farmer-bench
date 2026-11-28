# Stage 3 — Best and worst conditions

**Entity:** `grain_header_20ft` · **Verdict: Mostly functional** (GH-03 narrowed)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence is **source-verified**.

## Full trace

| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `harvest_field` work order (`tools/registry-work-order-harvest.ts`); quality/status reads (`get_field_status`) | source-verified |
| Handler | `registry-work-order-harvest.ts:340`, `registry-work-order-activation.ts:923` | source-verified |
| Engine mutation | `harvest.ts#combineLossFromSettings:248` (lodging additive, capped 6%); `machinery-system.ts#applyCombineLoss:1205` | source-verified |
| Weather source | `lodgingPercentFromWeather` (`yield.ts`) called `crop-completion.ts:1860-1873`; `soilTrafficabilityReason` in `machinery-system.ts` | source-verified |
| Observation (now fixed) | `observe-alerts.ts:1081-1104` emits `crop:lodging:<field>` before commitment; `observe.ts#buildObservation:2377` | source-verified |
| Invariant | `assertStateInvariants` (`tick.ts:103`) | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Weather/trafficability reaches work-order gate | `crop-completion.ts`, `machinery-system.ts` | source-verified | Effective | PASS |
| Lodging raises measured bushels lost | `harvest.ts:248-297` | source-verified | Effective | PASS |
| Pre-commit wet/lodged alert | `observe-alerts.ts:1081-1104` | source-verified | Observable | PASS (**fixed since stale audit**) |
| Stand condition is persisted on field | not present on effect data | source-verified | Effective | FAIL (GH-03 residual) |

**Gates:** Exposed PASS · Reachable PASS · Executed PASS · Effective PARTIAL · Observable PASS · Settled PASS · Repeatable PARTIAL (GH-03).

**Findings:** GH-03 (Medium, narrowed) — only the persisted-stand-condition half remains; carry `lodgingPct` into `effectData` so alert and loss share one value.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
