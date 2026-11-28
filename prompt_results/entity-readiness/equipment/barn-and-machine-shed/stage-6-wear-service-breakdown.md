# Stage 6 — Wear, service and breakdown

**Entity:** `barn` / `machine_shed` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `service_machine`, structure status, `repair_structure` | source-verified |
| Handler / Night | `machinery-system.ts:373-421`; `infrastructure-assets.ts:822`; `events.ts:623` | source-verified |
| Engine mutation | `machinery.ts#applyMachineWear:232`, `#breakdownHazard:266`, `#machineGrounded:578`; structure condition decay `infrastructure-assets.ts:822` | source-verified |
| Capacity removal | `scheduler/capacity.ts:149,216,257`; `scheduler/index.ts:1437` | source-verified |
| Observation / ledger | `observe-alerts.ts` failure codes; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Both structures age from weather/use | `infrastructure-assets.ts:822`; `events.ts:623` | source-verified | Effective | PASS |
| Stored machine condition governed by shelter | `machinery-system.ts:1548,1688`; `infrastructure-assets.ts:870+` | source-verified | Effective | PARTIAL (BS-01 storm) |
| Drawn-out machine follows wear/hazard/grounding | `machinery.ts:232,266,578` | source-verified | Effective | PASS |
| Failed structure observable with code | `observe-alerts.ts` | source-verified | Observable | PASS |

**Gates:** Exposed/Reachable/Executed PASS · Effective PARTIAL · Observable/Settled/Repeatable PASS.

**Findings:** BS-01 (carries).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
