# Gate 9 — Settled and durable

Verdict: **Partially verified**.

Milk settlement and dump losses are computed by `milkSettlementValueCents`/`dumpedMilkLossCents` (`src/farmbench/engine/dairy-operations.ts`) and posted through the ledger; repair posts one `repairs`/`cash` entry (`tools/registry/machinery-repair.ts:346-372`). NAV is `computeNav` (`engine/scoring.ts:777`).

Duplicate scheduler completion / replay idempotency for milk and health was not traced; no double-post is proven or disproven.
