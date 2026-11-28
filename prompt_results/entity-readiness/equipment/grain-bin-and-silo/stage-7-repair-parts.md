# Stage 7 — Repair and parts

**Entity:** `grain_bin_hopper` / `grain_bin` / `silo` · **Verdict: Mostly functional** (GB-01)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `repair_structure` (`machinery-repair.ts:297-395`) via `repairToolEntries:41` registered `tools/registry/machinery.ts:1640` | source-verified |
| Handler / mutation | clears `stormDamagePct` only at full condition (`infrastructure-assets.ts:509`), posts cash once | source-verified |
| Availability / recovery | failed bin/silo reaches repair; second claim fails safely | source-verified |
| Observation / ledger | `observe-alerts.ts`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Reachable repair with matching schema | `repairToolEntries:41`; `registry.ts:578,736` | source-verified | Exposed | PASS |
| Restores condition, clears damage only at full | `infrastructure-assets.ts:509` | source-verified | Effective | PASS |
| Partial repairs proportional | repair handler condition gain | source-verified | Effective | PASS |
| Cash/interpreter hours posted once | `postLedgerEntry` | source-verified | Settled | PASS |
| Cited slice is a separate registration | `machinery-repair.ts:561` filter alias | source-verified | Exposed | FAIL (GB-01) |

**Gates:** Exposed PARTIAL · other gates PASS.

**Findings:** GB-01 (Low).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
