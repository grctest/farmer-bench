# Stage 7 — Repair and parts

**Entity:** `grain_header_20ft` · **Verdict: Mostly functional** (GH-05 documentation drift)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence is **source-verified**.

## Full trace

| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `repair_machine` (`tools/registry/machinery-repair.ts:41-295`), registered via `repairToolEntries` (`tools/registry/machinery.ts:1640`) | source-verified |
| Handler | `machinery-repair.ts#invoke` uses `repairDowntimeDays` (`machinery.ts:824`, caller `machinery-repair.ts:256`, `shop.ts:262`) | source-verified |
| Engine mutation | condition restored via `withRecomputedResale` (`machinery.ts:453`); grounded cleared; parts/labour debited once | source-verified |
| Availability predicate | broken machine can reach repair; `machineGrounded` gate | source-verified |
| Observation | repair deadline/status in `observe-alerts.ts` | source-verified |
| Ledger / invariant | `ledger.ts#postLedgerEntry:141`; duplicate-claim guard in handler | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Repair path for combine-mounted header | `repairToolEntries` → `repair_machine` (`machinery-repair.ts:41`) | source-verified | Exposed | PASS |
| Downtime from persisted damage | `machinery.ts:824`; callers at `machinery-repair.ts:256` | source-verified | Effective | PASS |
| Parts + labour posted once | repair handler + `postLedgerEntry` | source-verified | Settled | PASS |
| Broken header reaches repair; second claim fails safely | handler availability + stamp guard | source-verified | Recoverable | PASS |
| Cited `repairStructureToolEntries` is the header path | it is `repairToolEntries.filter(name==='repair_structure')` (`machinery-repair.ts:561`) | source-verified | Exposed | FAIL (GH-05) |

**Gates:** Exposed PARTIAL · Reachable PASS · Executed PASS · Effective PASS · Observable PASS · Settled PASS · Repeatable PASS.

**Findings:** GH-05 (Low) — cite `repairToolEntries` → `repair_machine`; the structure slice is documentation-only.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
