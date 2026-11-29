# Stage 10 — Winter lay-up and cold start

**Entity:** `flower_cutter` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Lay-up charges fee and changes stored state | `machinery-system.ts#applyMachineLayUp` | source-verified | Effective | PASS |
| Cold-exposure cap per night/year | `machinery.ts#machineColdExposureLossPct` | source-verified | Effective | PASS |
| `coldStartFailureRisk` applies penalty | `machinery.ts#coldStartFailureRisk` | source-verified | Effective | PASS |
| Un-lay-up/cold-start retry non-destructive | tool transitions | source-verified | Recoverable | PASS |

**Full trace:** `lay_up_machine` → state/ledger → cold-start gate on next use. **Gates:** all PASS. **Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
