# Stage 8 — Winter, cold and storm exposure

**Entity:** `fuel_tank` / `water_system` · **Verdict: Mostly functional** (FW-03)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `protect_assets`, `manage_water_ops`, `repair_structure` | source-verified |
| Handler / Night | `events.ts:623`; `infrastructure-assets.ts:751,1070`; `livestock-tick.ts:287` | source-verified |
| Freeze authority | `livestock-reserves.ts#waterFreezeFraction:100` called by `grazing.ts:382,408,471`, `livestock-husbandry.ts:493`, `water-operations.ts:217` | source-verified |
| Observation / ledger | `observe.ts:2377`; `observe-alerts.ts`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Freeze fraction rises from persisted cold | `livestock-reserves.ts:100` | source-verified | Effective | PASS |
| Heated trough / rotation avoids refusal | `grazing.ts:382,408,471` | source-verified | Effective | PASS |
| Flood protection reachable | `infrastructure-assets.ts:1070`; `registry/infrastructure.ts:802` | source-verified | Executed | PASS |
| Storm damage changes condition | `infrastructure-assets.ts:751` | source-verified | Effective | PASS |
| Freeze authority is water-operations helper | actually `livestock-reserves.ts:100` | source-verified | Observable | FAIL (FW-03) |

**Gates:** Exposed/Reachable/Executed PASS · Effective PASS · Observable PARTIAL · Settled/Repeatable PASS.

**Findings:** FW-03 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
