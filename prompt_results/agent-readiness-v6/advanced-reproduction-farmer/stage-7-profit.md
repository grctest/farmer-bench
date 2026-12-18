# Stage 7 — Profit

**Stage verdict: Partially functional / economic result not verifiable.** The cost and settlement plumbing is source-verified and balanced, and assisted/failed/repeated/omitted paths are distinguishable in code. A full-season persona profit cannot be claimed because no fixed-seed dispatcher run was authorized, and because a source-verified structural gap (ARF-H2) means assisted calf crop does not raise NAV for the purchased breedable herd the persona must use.

## Public surface and exact schema

| Item | Value | Evidence class |
|---|---|---|
| Money tools involved | `schedule_sync_protocol` (32,000/26,000/38,000¢), `transfer_embryo` (250,000¢), `buy_livestock` (herd acquisition), `end_day`/`end_phase` (clock), `get_nav_breakdown`/`get_herd_status` (read-back) | source-verified |
| Ledger authority | `ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `#assertLedgerBalanced` | source-verified |
| Scoring authority | `scoring.ts#scoreFarmRun` → NAV via `zone-observability.ts#livestockNavValueCents` | source-verified |

## Complete trace

- **Costs (source-verified arithmetic):** ovsynch 32,000¢, presynch 26,000¢, cosynch 38,000¢ (`SYNC_PROTOCOLS`); embryo transfer 250,000¢ per attempt at 50% success. Both post `veterinary debit / cash credit` through `pay()` and derive `finance.cashCents` from the posted ledger, so cash and ledger agree at the next tick. Repeating a protocol costs a fresh fee; omitting one costs nothing but produces no timed-AI conception.
- **Assisted vs failed vs repeated vs omitted (state-derived):** succeeded protocol → `protocols[].succeeded:true` + `breeding.status:'bred'`; failed → `succeeded:false`, herd stays open, fee sunk (stage 3). A repeated protocol is a new record with a new `SYNC-*` id (stage 2) until the lifetime cap (ARF-M2). Omitted protocols produce no record/alert and no conception. Embryo transfer failure still charges 250,000¢ and records `succeeded:false` (stage 4).
- **Births / productive head:** assisted conceptions calve through the same Night `advanceHerdGestation`/`recordHerdBirth` path (stage 6), adding `litter` head. `livestockNavValueCents` rescales an *opening* baseline by head/health/condition, so for an opening herd the extra head would raise NAV; but the persona's breedable herd must be bought (`scenario.ts#LIVESTOCK` is layer-only), and for a bought herd with no opening baseline NAV returns raw `herd.valueCents`, which calving does not increase (ARF-H2). Calves therefore add productive head without the persona capturing book value in NAV.
- **Cash / NAV / scoring:** `scoreFarmRun` (1291) reads ledger-derived balances and the herd NAV line (672–677, 798); `finance.cashCents` is always derived from `accountBalanceCents(ledger,'cash')`, not an independent counter. No money is minted by reproduction: every fee has a contra leg, failed attempts post the same debit, and `postLedgerEntry` rejects unbalanced postings. No caller-supplied price/weight reaches these postings.
- **Invariants / durability:** `invariants.ts#assertStateInvariants` (line 148 → `invariants-extra.ts#assertExpansionState` 131/652) checks reproduction record bounds and field validity at night close and on snapshot reads; ledger balance is asserted by `assertLedgerBalanced`. A save/load preserves the seams.
- **Exact source symbols:** `advanced-reproduction.ts#SYNC_PROTOCOLS`, `#EMBRYO_TRANSFER_COST_CENTS`, `#pay`; `ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `scoring.ts#scoreFarmRun`; `zone-observability.ts#livestockNavValueCents`; `scenario.ts#LIVESTOCK`.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Exposed | All money-moving tools for the persona are registered; scoring read tools available | Pass |
| Reachable | `buy_livestock` → breedable herd → booking/transfer; cash gates explicit | Pass |
| Executed | Balanced postings; deterministic seed draws; no caller economics | Pass |
| Effective | Cash decremented exactly by fees; breeding state and head change; NAV read from persisted value | Pass (NAV undercount — ARF-H2) |
| Observable / recoverable | Status/alerts reveal succeeded/failed/protocol history; no hidden fee | Pass |
| Settled / durable | Ledger balanced, cash from ledger, invariant gate at night close | Pass |
| Repeatable / economical | Second cycle works until cap; **persona profitability not provable from source and NAV does not settle the purchased herd's calf crop** | Fail (ARF-H2) |

## Economic verdict

- **Technical support:** real, balanced and deterministic; no money mint found.
- **Economic viability:** **Not verifiable** by source alone, and source-derived settlement contains a defect (ARF-H2) that would understate the value of the persona's output. Per the prompt, neither generic reference profitability nor a single seed could establish persona profitability; no fixed-seed run was executed.
