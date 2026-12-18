# Gate 9 - Settled and durable

**Verdict: PASS WITH CAVEATS**

Settlement posts once under dispatcher idempotency and ledger once keys, notice ids are unique by construction, and NAV/standing reconcile to the ledger. The caveat is that the notice stable-id invariant runs only under an environment flag and against a synthetic event key, so duplicate event-key notices are not actually guarded in a default run (OBS-01).

## Chain under test

A settlement-bearing call repeated in the same round, then replayed through the idempotency map and a committed snapshot. The notice emitted alongside must not gain a suffixed twin.

## Trace tuple

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | Any settlement tool (`sell_spot`, `pay_payroll`, `file_tax_return`, ...); schemas from `exportToolSchemas` | source-verified (export path); committed-artifact (per-tool schemas) |
| Registration/availability predicate | `availableToolsForState` | source-verified (`registry.ts:1054-1088`) |
| Handler | Domain handler returns a `ToolInvocationResult`; the dispatcher commits it | source-verified (`dispatcher.ts:1536-1640`) |
| Engine mutation | Committed only after `assertStateInvariants` and `assertNoCatalogReferences` (`dispatcher.ts:1618-1640`) | source-verified |
| Scheduler/Night caller | Phase commit persists day log, snapshot, transcript and grid in one transaction | committed-artifact (`lat.md/persistence.md`) |
| Persisted state | Ledger postings with monotonic `POST-` ids; notices with stable ids | committed-artifact (`lat.md/finance.md#Ledger`); id helpers source-verified |
| Observation/alert | `src/farmbench/core/ids.ts#stableNoticeId` returns the event key verbatim; `#uniqueNoticeId` suffixes `-2`, `-3` on collision through `#uniqueId` | source-verified (`ids.ts:271-280,315-360`) |
| Recovery action | Retry of the identical call hits the idempotency cache and returns the stored envelope | source-verified (`dispatcher.ts:1039-1043`) |
| Buyer/disposal gate | Unchanged by replay; gates read state | source-verified |
| Ledger/NAV settlement | `postLedgerEntry` rejects unbalanced entries and assigns monotonic ids; `computeNav` reads the same balances | committed-artifact (`lat.md/finance.md#Ledger`, `lat.md/scoring.md`); `SCORING_POLICY_HASH` documented |
| Exact source symbols | `idempotencyKey`, `invokeTool`, `invokeToolDispatch`, `postLedgerEntry`, `stableNoticeId`, `uniqueNoticeId`, `noticeDedupReport`, `assertNoticeStableIdReemission`, `FARMBENCH_VALIDATE_SUMMARY` | source-verified |
| Evidence class | source-verified for id/idempotency/invariant code; committed-artifact for store and ledger internals | - |

## Proof

- The dispatcher's idempotency key binds content, phase, day and year; a replay returns the cached envelope without invoking the handler (`dispatcher.ts:921-940,1039-1043`), and `end_day`/sleep clears the map only when the clock actually moves (`dispatcher.ts:1501-1507,1658-1663`).
- Raw provider `callId` replays live in a separate namespace so they cannot collide with content keys (committed-artifact `lat.md/design-decisions.md`).
- `uniqueNoticeId` guarantees uniqueness against the current list (`ids.ts:271-280,345-360`); `stableNoticeId` is the dedupe convention (`ids.ts:315-330`).
- `noticeDedupReport` groups ids by event key (trailing `-<digits>` stripped) and reports suffixed twins (`invariants-notice-dedup.ts:12-52`).

## Gaps

- **OBS-01 (Medium)** - `src/farmbench/engine/tick.ts:110-115` calls `assertNoticeStableIdReemission` only when `FARMBENCH_VALIDATE_SUMMARY=1`, and passes the synthetic key `SUMMARY-${yearIndex}-${day}-${phase}`. `assertNoticeStableIdReemission` tests that one event key against the notice list (`invariants-notice-dedup.ts:55-95`), so it detects a `SUMMARY-...-2` twin but never inspects the event keys of the notices that were actually persisted. With `uniqueNoticeId` suffixing on collision, a producer that re-emits an event while the old notice is still present can persist a twin, and a default run will not fail. `lat.md/compliance-trade.md` states the invariant "rejects a suffixed twin when summary validation is enabled" - true only for the synthetic key.
