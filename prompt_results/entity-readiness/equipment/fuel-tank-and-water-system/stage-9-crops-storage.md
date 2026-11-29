# Stage 9 — Interaction with crops, livestock and storage

**Entity:** `fuel_tank` / `water_system` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Machine fuel dependency | `machinery-system.ts:352,745`; `machine-capability.ts:254` | source-verified |
| Livestock water dependency | `livestock-tick.ts:287,373,402` | source-verified |
| Work-order completion | `runTick` consumes fuel/water state | source-verified |
| Ledger | `machinery.ts:1080-1093` fuel posting | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Dry tank throttles/blocks field work | `machine-capability.ts:254` | source-verified | Effective | PASS |
| Frozen water causes refusal / condition loss | `livestock-tick.ts:287` | source-verified | Effective | PASS |
| No litre both burned and resold | structure inventory removed on disposal | source-verified | Settled | PASS |
| Hauling fuel reaches delivered grain cost | `elevator.ts` haul cost path | source-verified | Effective | PASS |
| Outage specific non-destructive code | `livestock-tick.ts:402` | source-verified | Observable | PASS |

**Gates:** all PASS.

**Findings:** None.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
