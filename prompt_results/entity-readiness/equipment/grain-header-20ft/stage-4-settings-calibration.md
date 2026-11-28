# Stage 4 — Settings and calibration

**Entity:** `grain_header_20ft` · **Verdict: Mostly functional** (GH-01)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence is **source-verified**.

## Full trace

| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `configure_machine` (settings), `harvest_field` (`groundSpeedKph`, concave/fan fields) | source-verified |
| Handler / gate | `harvest.ts#combineSettingsInBounds:309` called at `registry-work-order-harvest.ts:340` and `registry-work-order-activation.ts:923` | source-verified |
| Engine mutation | `machinery.ts#combineRotorLossPct:1374`; `machinery-system.ts#applyCombineLoss:1205` (single lot debit) | source-verified |
| Persisted config | `COMBINE_SETTING_WINDOWS` is a constant (`machinery.ts:1353-1359`), not persisted | source-verified |
| Observation | settings observable via `tools/registry/machinery.ts` status view | source-verified |
| Invariant / ledger | `assertStateInvariants` (`tick.ts:103`); `ledger.ts#postLedgerEntry:141` | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Out-of-window concave/fan/speed increases loss | `machinery.ts:1374-1398` | source-verified | Effective | PASS |
| Non-combine mount rejected | `machinery.ts#checkMachineConfigure:701` | source-verified | Reachable | PASS |
| One loss debit per lot | `machinery-system.ts:1205,1247` | source-verified | Settled | PASS |
| Published window = live gate | constant `4-20 / 600-1200 / ≤8` vs gate `0-30 / 400-1500 / 2-12` | source-verified | Observable | FAIL (GH-01) |

**Gates:** Exposed PASS · Reachable PASS · Executed PASS · Effective PASS · Observable PARTIAL · Settled PASS · Repeatable PARTIAL (GH-01).

**Findings:** GH-01 (Medium) — persist one window shared by the gate and the loss curve.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
