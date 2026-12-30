# Gate 9 — Settled and durable

**Verdict: Pass (source-verified).** Outcomes post once under dedup and replay, notice ids are unique, and standing/NAV reconcile against the same persisted state.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Mutations that settle (`harvest_field`, `sell_spot`, `sell_product`, `settle_elevator`, `end_phase`); read `get_nav_breakdown` |
| Registration/availability predicate | `availableToolsForState`; terminal-safe tool filter after bankruptcy |
| Handler | Engine settlement helpers called by handlers (e.g. `harvest-gates.ts`, `livestock-sale-gate.ts`, `market`/`elevator` settlement) |
| Engine mutation | Balanced double-entry posting; `postLedgerEntry` validates debit=credit and rejects postings at/before the closed tick |
| Scheduler/Night caller | `engine/tick.ts`; dues and deliveries settle from persisted lots |
| Persisted state | `state.ledger`, `state.finance`, `state.inventory`, `state.inventory` grade, `state.notices` |
| Observation/alert | `buildObservation` exposes `activity.postings` for the day and the `finance` block; `computeNav` feeds `finance.navCents` |
| Recovery action | Not applicable to settlement; a replay of a mutation is served from the idempotency cache |
| Buyer/disposal gate | Gate runs before settlement and reads persisted truth |
| Ledger/NAV settlement | `ledger.ts#postLedgerEntry` with optional `onceKey`; `scoring.ts#computeNav`; `facade.ts#navSnapshot` |
| Exact source symbol | `ledger.ts#postLedgerEntry`, `core/ids.ts#uniqueNoticeId`, `dispatcher.ts#invokeTool`, `scoring.ts#computeNav` |
| Evidence class | source-verified |

## Supporting checks

- **Once-only posting:** `postLedgerEntry` returns the ledger unchanged if a posting with the same `onceKey` exists; the ledger close watermark rejects postings at or before the closed tick before the once-key short-circuit.
- **Duplicate notice / dispatch:** `uniqueNoticeId`/`nextSequenceAfter` never recycle a sequence; `assertNoticeStableIdReemission` asserts stable re-emission; `invokeTool` caches successful envelopes by idempotency key, and `invokeToolInternal` returns a cached replay unchanged.
- **NAV reconciliation:** `buildObservation` uses `options.navCents ?? state`-derived NAV; `buildDayPrompt` passes `navSnapshot(run).navCents`; both ultimately read `computeNav` on the same state, and `navSnapshot` verifies the cache hash when enabled.
- **Duplicate damage notice:** deduped at observation time by `mergeNoticesById` (first wins) and `mergeAlertsById` (highest severity wins).

## Gaps logged

- None found on settlement durability. Runtime replay was not exercised (no probe).
