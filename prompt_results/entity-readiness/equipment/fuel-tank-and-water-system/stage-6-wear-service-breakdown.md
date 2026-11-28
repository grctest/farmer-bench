# Stage 6 — Wear, service and breakdown

**Entity:** `fuel_tank` / `water_system` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `service_automation`, `repair_structure`, structure status | source-verified |
| Handler / Night | `infrastructure-assets.ts#applyStructureWeatherDamage:751`; `events.ts:623` | source-verified |
| Engine mutation | `infrastructure-assets.ts:822` condition decay; failed water gates supply (`water-operations.ts:201`) | source-verified |
| Observation | `observe-alerts.ts` failure codes; `observe.ts:2377` | source-verified |
| Ledger / invariant | `ledger.ts:141`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Condition decays from weather/use | `infrastructure-assets.ts:822`; `events.ts:623` | source-verified | Effective | PASS |
| Storm damage reaches tank/water system | `infrastructure-assets.ts:751` | source-verified | Effective | PASS |
| Failed water stops stock water | `water-operations.ts:201` + livestock gates | source-verified | Effective | PASS |
| Service actions reachable with cost/time | `repair_structure`, `service_automation` | source-verified | Executed | PASS |
| Failed utility observable with code | `observe-alerts.ts` | source-verified | Observable | PARTIAL (FW-02) |

**Gates:** Exposed/Reachable/Executed/Effective PASS · Observable PARTIAL · Settled/Repeatable PASS.

**Findings:** FW-02 (carries).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
