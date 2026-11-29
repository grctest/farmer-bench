# Stage 9 — Repair and parts

**Entity:** `flower_cutter` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| `repairQuoteCents` / `repairDowntimeDays` bands | `machinery.ts:855`, `machinery-system.ts` | source-verified | Effective | PASS |
| `repairToolEntries` full/express/yard paths | `machinery-repair.ts#repairToolEntries:44` | source-verified | Exposed | PASS |
| Rejected quote consumes nothing | tool early returns | source-verified | Recoverable | PASS |
| Restored condition/hours match quote | repair handler | source-verified | Settled | PASS |

**Full trace:** `repair_machine` → quote → ledger → restored machine state. **Gates:** all PASS. **Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
