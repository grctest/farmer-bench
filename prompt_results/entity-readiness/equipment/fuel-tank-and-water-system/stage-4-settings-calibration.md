# Stage 4 — Settings and calibration

**Entity:** `fuel_tank` / `water_system` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `refuel`, `schedule_fuel_delivery`, `manage_water_ops` | source-verified |
| Handler | `machinery.ts#dieselQuoteCentsPerL:1152`; `machinery-logistics.ts:762,1019` | source-verified |
| Engine mutation | delivery queue + tank cap | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| 120¢/L, 15¢/L delivery, 2%@500, 5%@1000 | `fuel-pricing.ts`, `machinery.ts:1152` | source-verified | Effective | PASS |
| +20¢/L elevator premium | `machinery.ts` premium constant | source-verified | Effective | PASS |
| 5 L reserve cannot be caller-consumed | `machinery.ts:1121,1232` | source-verified | Effective | PASS |
| Caller cannot self-assign bulk tier | quote derives tier from litres in state | source-verified | Reachable | PASS |

**Gates:** all PASS.

**Findings:** None.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
