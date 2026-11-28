# Stage 4 — Settings and calibration

**Entity:** `corn_header_8row` · **Verdict: Mostly functional** (CH-01)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `configure_machine`; `harvest_field` (groundSpeedKph, concave/fan) | source-verified |
| Handler / gate | `harvest.ts#combineSettingsInBounds:309` via `registry-work-order-harvest.ts:340`, `registry-work-order-activation.ts:923` | source-verified |
| Engine mutation | `machinery.ts#combineRotorLossPct:1374`; `machinery-system.ts#applyCombineLoss:1205` | source-verified |
| Persisted config | `COMBINE_SETTING_WINDOWS` constant (`machinery.ts:1353`) | source-verified |
| Observation / ledger | `tools/registry/machinery.ts` status; `ledger.ts#postLedgerEntry:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Out-of-window settings increase loss | `machinery.ts:1374-1398` | source-verified | Effective | PASS |
| Non-combine mount rejected | `machinery.ts:701` | source-verified | Reachable | PASS |
| One loss debit per lot | `machinery-system.ts:1205,1247` | source-verified | Settled | PASS |
| Published window = live gate | constant `4-20/600-1200/≤8` vs gate `0-30/400-1500/2-12` | source-verified | Observable | FAIL (CH-01) |

**Gates:** Exposed/Reachable/Executed/Effective PASS · Observable PARTIAL · Settled PASS · Repeatable PARTIAL.

**Findings:** CH-01 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
