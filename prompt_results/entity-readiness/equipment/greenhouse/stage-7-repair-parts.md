# Stage 7 — Repair and parts

**Entity:** protected-cultivation structures · **Verdict: Partial (G2-03)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `repair_structure` (`machinery-repair.ts:424`) | source-verified |
| Registration | `repairToolEntries:44`, `registry/machinery.ts:1547` | source-verified |
| Engine mutation | `state.structures` condition restore / storm damage clear (`:297-395`) | source-verified |
| Ledger / NAV | parts + labour posted once | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Protected structure repair provider-visible | `machinery-repair.ts:424` | source-verified | Exposed | PASS |
| Repair restores condition once | `machinery-repair.ts:297-395` | source-verified | Effective | PASS |
| Faulted greenhouse reaches repair | availability predicate + enabling tool | source-verified | Reachable | PASS |
| `repairStructureToolEntries` is a filter alias | `machinery-repair.ts:572` | source-verified | Documentation | PARTIAL (G2-03) |

**Gates:** functional gates PASS; documentation alias PARTIAL.

**Findings:** G2-03 (Low).

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
