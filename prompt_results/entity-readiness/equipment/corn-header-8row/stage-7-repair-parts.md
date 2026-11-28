# Stage 7 — Repair and parts

**Entity:** `corn_header_8row` · **Verdict: Mostly functional** (CH-05 documentation drift)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `repair_machine` (`machinery-repair.ts:41-295`) registered via `repairToolEntries` (`tools/registry/machinery.ts:1640`) | source-verified |
| Handler | `repairDowntimeDays` (`machinery.ts:824`; callers `machinery-repair.ts:256`, `shop.ts:262`) | source-verified |
| Engine mutation | condition restored via `withRecomputedResale:453`; grounded cleared; parts/labour debited once | source-verified |
| Availability / recovery | broken header reaches repair; second claim fails safely | source-verified |
| Observation / ledger | `observe-alerts.ts`; `ledger.ts#postLedgerEntry:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Repair path for combine-mounted header | `repairToolEntries` → `repair_machine` (`machinery-repair.ts:41`) | source-verified | Exposed | PASS |
| Downtime from persisted damage | `machinery.ts:824` | source-verified | Effective | PASS |
| Parts + labour posted once | repair handler + `postLedgerEntry` | source-verified | Settled | PASS |
| Cited `repairStructureToolEntries` is header path | `machinery-repair.ts:561` filter alias | source-verified | Exposed | FAIL (CH-05) |

**Gates:** Exposed PARTIAL · Reachable/Executed/Effective/Observable/Settled/Repeatable PASS.

**Findings:** CH-05 (Low).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
