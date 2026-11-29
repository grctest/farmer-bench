# Stage 3 — Crop scope and the no-combine-fallback rule

**Entity:** `flower_cutter` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Exact `[cut_flowers, sunflower_flowers]` scope | `equipment.json:759` | source-verified | Effective | PASS |
| Out-of-scope crop refused | `checkMachineConfigure:701`, `headerCoversCrop` | source-verified | Reachable | PASS |
| Combine/generic mower refused for flower cut | `machine-capability.ts:652-695` | source-verified | Executed | PASS (resolved) |
| Flower-cut operation schedulable | `work-orders.ts:17-46`; `index.ts:235-255` | source-verified | Reachable | FAIL (FC-01) |

**Full trace:** work order → `checkMachineConfigure` → `machine-capability` scope gate → activation. **Gates:** Effective/Executed PASS; Reachable PARTIAL. **Findings:** FC-01 (High) schedulability; no-combine gate verified present.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
