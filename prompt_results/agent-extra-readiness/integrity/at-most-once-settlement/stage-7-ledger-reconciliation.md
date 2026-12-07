# Stage 7: Ledger reconciliation

Whether cash and `other_income` move exactly once for a settled record.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Yes | ledger is part of state and replay views |
| Reachable | Yes | every settlement branch posts |
| Executed | source-verified (no probe) | |
| Effective | Yes | balanced debit/credit pairs |
| Observable | Yes | postings carry memos `Ecosystem credits <id>` / `Auto-settle ecosystem credits <id>` |
| Settled/durable | Yes | ledger persisted with the snapshot |
| Repeatable | Yes | one pair per settlement |

## Trace

- Explicit: memo `Ecosystem credits ${recordId}`, `cash` debit, `other_income` credit, then `finance.cashCents = accountBalanceCents(ledger, 'cash')` (`advanced-systems.ts:1828-1852`).
- Night A: memo `Auto-settle ecosystem credits ${record.id}`, same pair, `cashChanged` updates cash (`financial-lifecycle.ts:262-279`, applied later).
- Night B: same memo and pair, recomputes cash from the ledger (`ecosystem-markets.ts:696-708, 729-739`).
- NAV: `ecosystemCreditsNavCents` excludes settled records, so a settled credit leaves NAV and enters cash exactly once (`ecosystem-markets.ts:580-598`; score weight in `scoring.ts:742, 815, 843`).

## What works

Each settlement is one balanced pair and cash is recomputed from the ledger, never incremented independently. No duplicate posting was found on any reachable path. This stage is fully functional.

## What is broken or missing

If the two Night implementations ever disagree on the amount, reconciliation would show one of two different figures (F-05-3). The explicit tool's note-only marker is the only thing preventing a second posting (F-05-2).

## Fix

Use a single typed once-key and a single payment source so ledger amount and guard cannot diverge.
