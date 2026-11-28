# Stage 3 — Best and worst conditions

**Entity:** `barn` / `machine_shed` · **Verdict: Functional** (BS-01 storm nuance)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `protect_assets`, `repair_structure`, structure status | source-verified |
| Handler / Night | `events.ts:623`; `infrastructure-assets.ts#applyStructureWeatherDamage:751` | source-verified |
| Engine mutation | `infrastructure-assets.ts:822` condition decay, `:894` storm lay-up stamp; `machinery-system.ts:1548` cold-path shed check | source-verified |
| Observation | `observe-alerts.ts` condition/storm/flood notices; `observe.ts:2377` | source-verified |
| Ledger / invariant | `ledger.ts:141`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Storm/flood reach both structures via live callers | `infrastructure-assets.ts:751,1070`; `registry/infrastructure.ts:802` | source-verified | Effective | PASS |
| Failed capacity removes 20 head | `infrastructure-assets.ts:665,675` | source-verified | Effective | PASS |
| Observation publishes condition/exposure/enabling repair | `observe-alerts.ts`, `observe.ts:2377` | source-verified | Observable | PARTIAL (no protection-lost notice, BS-01) |
| Sound vs storm-broken weathers differently | `infrastructure-assets.ts:822` | source-verified | Effective | PASS |

**Gates:** Exposed/Reachable/Executed PASS · Effective PARTIAL · Observable PARTIAL · Settled/Repeatable PASS.

**Findings:** BS-01 (Medium, narrowed).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
