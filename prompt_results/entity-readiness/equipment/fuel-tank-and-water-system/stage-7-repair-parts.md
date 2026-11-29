# Stage 7 — Repair and parts

**Entity:** `fuel_tank` / `water_system` · **Verdict: Partial (FW-04 carries)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `repair_structure` (`machinery-repair.ts:424`) | source-verified |
| Registration | `repairToolEntries` (`machinery-repair.ts:44`), `registry/machinery.ts:1547` | source-verified |
| Engine mutation | `state.structures` condition restore (`:297-395`) | source-verified |
| Ledger / NAV | parts + labour posted once | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Tank/water repair exposed with schema | `machinery-repair.ts:424`; `registry/machinery.ts:1547` | source-verified | Exposed | PASS |
| Repair restores condition and clears damage once | `machinery-repair.ts:297-395` | source-verified | Effective | PASS |
| Second claim cannot mint condition twice | idempotency guard | source-verified | Settled | PASS |
| `repairStructureToolEntries` is a filter alias | `machinery-repair.ts:572` | source-verified | Documentation | PARTIAL (FW-04) |

**Gates:** all functional gates PASS; documentation alias PARTIAL.

**Findings:** FW-04 (Low).

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
