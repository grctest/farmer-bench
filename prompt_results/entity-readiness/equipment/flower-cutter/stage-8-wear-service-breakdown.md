# Stage 8 — Wear, service and breakdown

**Entity:** `flower_cutter` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Per-period wear persists hours/condition | `machinery.ts#applyMachineWear:232` | source-verified | Effective | PASS |
| Service clock counts down truthfully | `machinery.ts#machineHoursUntilService` | source-verified | Observable | PASS |
| `runScheduledMaintenance` debits cost | `machinery-system.ts#runScheduledMaintenance` | source-verified | Settled | PASS |
| `breakdownHazard` on live tick with alert | `machinery.ts:266`, `machinery-system.ts:373` | source-verified | Effective | PASS |

**Full trace:** Night tick → wear → service/breakdown → ledger/alert. **Gates:** all PASS. **Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
