# Stage 7 — Repair and parts

**Entity:** `barn` / `machine_shed` · **Verdict: Mostly functional** (BS-02)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `repair_structure` (`machinery-repair.ts:297-395`) via `repairToolEntries:41` registered `tools/registry/machinery.ts:1640` | source-verified |
| Handler / mutation | `infrastructure-assets.ts:509` restores condition and clears `stormDamagePct` only at full; cash posted once | source-verified |
| Availability / recovery | storm-broken barn reaches repair; second claim fails safely | source-verified |
| Observation / ledger | `observe-alerts.ts`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Reachable repair with matching schema | `repairToolEntries:41`; `registry.ts:578,736` | source-verified | Exposed | PASS |
| Partial repairs proportional, clear damage only at full | `infrastructure-assets.ts:509` | source-verified | Effective | PASS |
| Parts + labour posted once | `postLedgerEntry` | source-verified | Settled | PASS |
| Cited slice is a separate registration | `machinery-repair.ts:561` filter alias | source-verified | Exposed | FAIL (BS-02) |

**Gates:** Exposed PARTIAL · other gates PASS.

**Findings:** BS-02 (Low).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
