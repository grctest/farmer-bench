# Stage 2 — Acquisition: cash, lease, lead time and used condition

**Entity:** `flower_cutter` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Cash price debited once | `equipment-acquisition.ts#buyMachine` | source-verified | Settled | PASS |
| 7-day lead, unique asset | `equipment.json:764`; `registry/machinery.ts` lead gate | source-verified | Executed | PASS |
| Lease charges hire figure through ledger | `equipment-acquisition.ts#leaseMachineCostCents` | source-verified | Settled | PASS |
| Used condition lowers price/rate, raises hazard | `resaleValueAtCondition:400`, `breakdownHazard:266` | source-verified | Effective | PASS |
| Late-order rejection | `registry/machinery.ts` `LEAD_TIME_EXCEEDS_HORIZON` | source-verified | Recoverable | PASS |

**Full trace:** `buy_machine` → handler → `buyMachine` → ledger → state. **Gates:** all PASS. **Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
