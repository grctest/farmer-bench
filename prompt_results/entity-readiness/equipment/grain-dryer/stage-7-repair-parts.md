# Stage 7 — Repair and parts

**Entity:** `grain_dryer` / `DryerState` · **Verdict: Mostly functional** (GD-04)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `repair_structure` / `service_automation` (`machinery-repair.ts:41,297-395`; `automation-assets.ts:468`) | source-verified |
| Handler / mutation | `infrastructure-assets.ts:509` clears damage at full condition; automation service restores `conditionPct=100` | source-verified |
| Availability / recovery | faulted dryer reaches repair; second claim fails safely | source-verified |
| Observation / ledger | `observe-alerts.ts`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Reachable repair with matching schema | `repairToolEntries:41`; `registry.ts:578,736` | source-verified | Exposed | PASS |
| Restores condition / clears fault for price + delay | `infrastructure-assets.ts:509`; `automation-assets.ts:468` | source-verified | Effective | PARTIAL (GD-05 no dryer condition roll) |
| Parts + labour posted once | `postLedgerEntry` | source-verified | Settled | PASS |
| Cited slice is a separate registration | `machinery-repair.ts:561` filter alias | source-verified | Exposed | FAIL (GD-04) |

**Gates:** Exposed PARTIAL · Reachable/Executed PASS · Effective PARTIAL · Observable/Settled/Repeatable PASS.

**Findings:** GD-04 (Low); GD-05 carries.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
