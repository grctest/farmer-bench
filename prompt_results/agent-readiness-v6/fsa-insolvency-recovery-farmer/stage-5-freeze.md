# Stage 5 — Freeze

After bankruptcy the dispatcher exposes no tools and any attempted call returns `BANKRUPT`; no further mutation occurs. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `availableTools()` returns `[]` when bankrupt (dispatcher.ts:1672) |
| Reachable | Pass | `isBankrupt` true from `bankruptcyReason` flags |
| Executed | Pass | `invokeTool` returns bankruptcy code (dispatcher.ts:1218) |
| Effective | Pass | no tool mutates state after terminal condition |
| Observable | Pass | bankruptcy reason disclosed by scoring/alerts |
| Settled/durable | Pass | terminal ledger posting persists |
| Repeatable | Pass | a second attempt cannot revive a bankrupt run |

## Complete trace

- **Public tool / schema:** normal tools are all unavailable; `BANKRUPT` code returned.
- **Registration / predicate:** `availableTools(session)` early-returns `[]` when `isBankrupt` (dispatcher.ts:1670-1675); `invokeToolCore` rejects (dispatcher.ts:1218).
- **Handler:** dispatcher-level guard before any registry handler.
- **Engine mutation:** none after bankruptcy; terminal settlement is posted by the season harness, not by tools.
- **Scheduler / Night:** `isBankrupt` also gates scoring/snapshot behavior (scoring.ts:766).
- **Persisted state / invariants:** finance flags; ledger balanced.
- **Observation / alert:** `bankruptcyReason` communicates the specific reason.
- **Ledger / NAV:** no post-terminal postings from tools.
- **Source symbols:** `runner/dispatcher.ts:1672`, `:1218`; `scoring.ts#isBankrupt:766`, `#bankruptcyReason:1422`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: asset-class liquidation order is documented behavior, not a defect. Current symbols: `insolvencyRecovery`, `liquidationPriority`, `debtDischarge`, `terminalSettlementPayout`, `get_insolvency_status`, `terminalSettlementPosting`. Historical stage analysis above is retained.
