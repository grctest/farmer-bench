# Stage 3 — Configuration and mount

**Entity:** `skid_loader_bucket` · **Verdict: Partial (SLB-02)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Bind with 0.5 h / 8 kph switch | `machinery.ts:634,639`; `checkMachineConfigure:701` | source-verified | Effective | PASS |
| Self-propelled, no separate power requirement | `equipment.json:443-445` | source-verified | Effective | PASS |
| Different-attachment job refused | `checkMachineConfigure` capability gate | source-verified | Reachable | PASS |
| Configure without `operation`/live order fails closed | `machinery-configure.ts:147-165` | source-verified | Reachable | PARTIAL (SLB-02) |

**Full trace:** `configure_machine` → `machinery-configure.ts:147-165` → `checkMachineConfigure`. **Gates:** Reachable PARTIAL; rest PASS. **Findings:** SLB-02 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
