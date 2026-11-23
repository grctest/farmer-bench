# Stage 5 — Mutation probe

## Question

Can the agent rewrite an already-committed row through any available public path, and is the attempt rejected observably?

## Intended contract (docs)

`lat.md/persistence-formats.md#Snapshot storage module:47` promises rejection of post-commit edits. `lat.md/tools.md#Tool registry:7-11` says "One immutable catalog declares every tool" and `findTool` resolves by name; `lat.md/runner-internals.md#Guards, limits, and validation:19-23` says validation rejects bad calls before handlers. The persona (prompt §2) attempts to alter a committed row through any available path.

## What works

- No mutation tool exists. `orientation.ts` filtered all 408 registered names for ledger/posting/snapshot/integrity/amend/correct/rewrite/hash and found only `apply_soil_amendment`, `get_amendment_status`, `get_transaction_friction`. All 5 invented rewrite names were rejected by the dispatcher: `full-year.ts: mutationAttempts` shows `amend_ledger_posting`, `edit_event`, `post_ledger`, `set_snapshot`, `rewrite_posting` all `ok:false`, `code:"UNKNOWN_TOOL"`.
- The engine has no rewrite primitive. `ledger.ts#postLedgerEntry:180` appends via spread; `events.ts:210` appends via spread; nothing in `src/` assigns to `state.ledger.postings[i]` or `state.events[i]`. Through the agent tool surface, committed rows are immutable by construction.
- Idempotency/payload guards reject *conflicting re-persistence* in the narrow rollback case: `guard.ts: caseC_shrinkBelowWatermark.threw = "ledger posting POST-000001 changed after commit"`.

## What is broken or missing for an AI agent

- **Rejection is "tool does not exist," not "committed row is immutable."** `UNKNOWN_TOOL` is indistinguishable from a typo and carries no row id, hash, or policy reason. There is no auditable signal that an immutability rule was enforced — only absence of a handler.
- **The durable rows remain writable outside the tool surface.** `RunStore.db` is public (`run-store.ts:113 readonly db: Database`), and direct `UPDATE ledger SET payload_json=...` / `UPDATE events ...` succeeded undetected in `persistence.ts` and `events-guard.ts`. The agent is constrained, but the storage layer is not.
- **In-place state edits bypass the guard.** `guard.ts` case A and case B both returned `threw:null` while the committed table row kept its original bytes. If a future tool, a replay path, or a provider-supplied state object ever edits an existing posting, the immutability rule does not fire.
- **No "immutability denied" result code.** `CANONICAL_TOOL_ERROR_CODES` (`tool-codes.ts`) has no `ROW_IMMUTABLE`/`COMMITTED_ROW_LOCKED` code, so an enforcing tool could not report a stable status today.

## Fix

1. Enforce at the storage layer, not just by tool absence: per-row hashes plus full verification on every commit/read (F1/F2) so any in-place or out-of-band rewrite fails regardless of entry point.
2. Add a `COMMITTED_ROW_IMMUTABLE` code to `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` and map it via `toolStatusForCode` to `rejected`, so a future mutation tool can return a typed, auditable refusal.
3. Make `RunStore.db` internal by exposing explicit read methods (`readLedgerRows`, `readEventRows`) and keeping the `Database` handle out of the public interface; this closes the direct-UPDATE path used by the probes.

## Evidence citations

`src/farmbench/tools/registry.ts#TOOL_REGISTRY` (408 entries), `#findTool`; `src/farmbench/runner/dispatcher.ts#invokeTool` (`UNKNOWN_TOOL` path); `src/farmbench/persistence/run-store.ts:113`; `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`; `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents:154-198`; probes `orientation.ts`, `full-year.ts`, `guard.ts`, `persistence.ts`, `events-guard.ts`.
