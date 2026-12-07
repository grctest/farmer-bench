# Gate 9 — Settled and durable

**Verdict: Pass with caveat (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Repair, sale, fuel delivery, leak cleanup, generator refuel |
| Handler | `postLedgerEntry`, `postOnceKeyedLedgerEntry` (`fuel-pricing.ts:297`) |
| Engine mutation | balanced entries; cash from ledger balance (`structures.ts:281`, `machinery-system.ts:2171`) |
| Scheduler / Night caller | Night leak/power ticks |
| Persisted state | ledger postings + once keys |
| Observation | `posted` flag, `onceKey` |
| Recovery action | n/a |
| Buyer / disposal gate | n/a |
| Ledger / NAV | repairs/fuel/cash; structures/other_income/losses on sale (`structures.ts:207-244`) |
| Exact source symbol | `postOnceKeyedLedgerEntry`, `auctionSettlement` |
| Evidence class | source-verified |

Replay is guarded by the fuel-leak once key and storm asset event id. Caveat: protected-structure energy can be skipped entirely (F12-2), so its expense is not always settled.
