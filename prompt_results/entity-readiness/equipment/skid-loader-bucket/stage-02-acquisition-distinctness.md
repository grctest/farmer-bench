# Stage 2 — Acquisition and distinctness

**Entity:** `skid_loader_bucket` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| New/used/lease at published prices | `equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents` | source-verified | Effective | PASS |
| Used mint 58/2000 h | `equipment-acquisition.ts` used-mint branch | source-verified | Effective | PASS |
| Cannot be acquired as free label on loader | id-keyed acquisition, cash debit | source-verified | Reachable | PASS |
| Unique asset id | `machinery.machines` id uniqueness | source-verified | Settled | PASS |

**Full trace:** `buy_machine` → handler → `buyMachine` → ledger cash/equipment pair → NAV. **Gates:** all PASS. **Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
