# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

**Verdict: Functional in source; not re-probed.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Cash | elevator settlement posts cash (or the channel's receivable) | `src/farmbench/tools/registry/logistics.ts:1930-2005` |
| Ticket reconciliation | net must equal posted cash | `src/farmbench/engine/elevator.ts:1203-1212` |
| Buyer standing | sale records standing for the elevator | `src/farmbench/engine/market-system.ts:1815` |
| NAV | inventory down, cash up at the settled price | `src/farmbench/engine/scoring.ts` |
| Grade readout | grade and haircut echoed on the settlement result | `src/farmbench/tools/registry/logistics.ts:2090-2105` |

## Trace

The haircut is embedded in the price that settles, so it lands in cash/NAV with buyer standing recorded. A worse grade pays less; a dried lot pays more. Nothing about the haircut is notice-only.

No dispatcher probe was run in this batch (`--seed 1` runtime not re-probed),
so the year-end cash delta is not measured here.

## What works

- Grade-to-price transmission is real and reconciled at the till.

## What is broken

- Three Low integrity gaps (GG-1..GG-3).

## Fix

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence class

source-verified (runtime effect not re-probed).
