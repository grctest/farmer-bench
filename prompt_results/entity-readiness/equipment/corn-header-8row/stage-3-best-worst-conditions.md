# Stage 3 — Best and worst conditions

**Entity:** `corn_header_8row` · **Verdict: Mostly functional** (CH-03 narrowed)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `harvest_field`, `get_field_status` | source-verified |
| Handler | `registry-work-order-harvest.ts:340`; `registry-work-order-activation.ts:923` | source-verified |
| Engine mutation | `harvest.ts#combineLossFromSettings:248` (lodging additive capped 6%); `machinery-system.ts#applyCombineLoss:1205` | source-verified |
| Weather source | `lodgingPercentFromWeather` (`yield.ts`) via `crop-completion.ts:1860-1873`; trafficability in `machinery-system.ts` | source-verified |
| Observation (fixed) | `observe-alerts.ts:1081-1104` pre-commit lodging alert; `observe.ts#buildObservation:2377` | source-verified |
| Invariant | `invariants.ts` via `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Weather/trafficability/lodging reach loss | `harvest.ts:248`; `crop-completion.ts:1860` | source-verified | Effective | PASS |
| Pre-commit wet/lodged alert | `observe-alerts.ts:1081-1104` | source-verified | Observable | PASS (**fixed**) |
| Stand condition persisted on field | absent from effect data | source-verified | Effective | FAIL (CH-03 residual) |

**Gates:** Exposed/Reachable/Executed PASS · Effective PARTIAL · Observable/Settled PASS · Repeatable PARTIAL.

**Findings:** CH-03 (Medium, narrowed).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
