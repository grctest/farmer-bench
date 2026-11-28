# Stage 3 — Best and worst conditions

**Entity:** `fuel_tank` / `water_system` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `refuel`, `get_water_status`, `manage_water_ops`, status tools | source-verified |
| Handler | `machinery.ts#dieselQuoteCentsPerL:1152`; `machinery-logistics.ts:762`; `water-operations.ts:201,217` | source-verified |
| Engine mutation | `machinery.ts:1280,1232`; `livestock-reserves.ts#waterFreezeFraction:100` | source-verified |
| Observation | `observe.ts:2377`; `observe-alerts.ts` reserve/freeze notices | source-verified |
| Ledger / invariant | `ledger.ts:141`; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Quote from persisted state + pricing tiers | `dieselQuoteCentsPerL:1152`; `fuel-pricing.ts:4-24` | source-verified | Effective | PASS |
| Burn honours 5 L reserve | `machinery.ts:1232` | source-verified | Effective | PASS |
| Freeze rises from persisted cold | `livestock-reserves.ts:100`; `water-operations.ts:217` | source-verified | Effective | PASS |
| Observation publishes level/reserve/price/freeze | `observe.ts:2377`, `observe-alerts.ts` | source-verified | Observable | PARTIAL (FW-02) |

**Gates:** Exposed/Reachable/Executed/Effective PASS · Observable PARTIAL · Settled/Repeatable PASS.

**Findings:** FW-02 (carries).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
