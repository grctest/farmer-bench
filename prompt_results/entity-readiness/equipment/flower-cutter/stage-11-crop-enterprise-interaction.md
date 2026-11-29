# Stage 11 — Interaction with the crop and enterprise served

**Entity:** `flower_cutter` · **Verdict: Functional (FC-01/FC-04 carry)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Cut books grade/stem-lot state | `crop-completion.ts#applyCropWorkOrderCompletion`, `crop-operations.ts#applyFieldOperationCompletion` | source-verified | Effective | PASS |
| Grade effect survives tick into sale | `flower-quality.ts`, `tick.ts#runTick` | source-verified | Durable | PASS |
| Observation reports bloom/rain/labour/next tool | `observe.ts#buildObservation` | source-verified | Observable | PASS |
| Out-of-scope/after-window cut refused | `machine-capability.ts:652-695` | source-verified | Effective | PASS |
| Flower-cut work order schedulable | `work-orders.ts:17-46` | source-verified | Reachable | FAIL (FC-01) |

**Full trace:** work order → scope gate → cut completion → grade → sale. **Gates:** Reachable PARTIAL. **Findings:** FC-01 (High), FC-04 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
