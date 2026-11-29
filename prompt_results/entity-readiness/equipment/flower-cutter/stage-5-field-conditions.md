# Stage 5 — Best and worst field conditions

**Entity:** `flower_cutter` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Wear from persisted condition/weather | `machinery.ts#applyMachineWear:232`, `#weatherWearMultiplier` | source-verified | Effective | PASS |
| `machineGrounded` / trafficability gate | `machinery.ts#machineGrounded` | source-verified | Executed | PASS |
| `machineWorkRateFactor` scales cut rate | `machinery.ts` | source-verified | Effective | PASS |
| Bloom/rain/cooler reach observation | `observe.ts#buildObservation`, `observe-alerts.ts` | source-verified | Observable | PASS |

**Full trace:** weather + field state → wear/rate helpers → observation. **Gates:** all PASS. **Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
