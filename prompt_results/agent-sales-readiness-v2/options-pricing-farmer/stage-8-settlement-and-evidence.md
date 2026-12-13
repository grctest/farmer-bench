# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show premium, mark and margin call landing in
cash, receivables, NAV or buyer standing, or is the option book cosmetic?

**Verdict: Functional in source; not re-probed.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Premium | long debit marketing/cash credit; short the reverse | `src/farmbench/tools/registry/advanced-systems.ts:1032-1075` |
| Short margin | margin debit / cash credit at open | `src/farmbench/tools/registry/advanced-systems.ts:1076-1095` |
| Margin call | margin debit / cash credit at Night | `src/farmbench/engine/market-system.ts:2142-2160` |
| Settlement | cash/marketing posting plus margin release | `src/farmbench/tools/registry/advanced-systems.ts:1203-1264`, `src/farmbench/engine/financial-lifecycle.ts:95-130` |
| NAV | margin at par; marketing P&L via the ledger | `src/farmbench/engine/scoring.ts:159`, `:1099` |
| Buyer standing | standing sets the premium spread at open; no standing mutation | `src/farmbench/engine/options.ts:124-136`, `src/farmbench/tools/registry/advanced-systems.ts:993` |

## Trace

Premium, margin, calls and settlement all post through the ledger, so the option book changes cash and NAV. Standing influences the premium (capped ±10%) but is not moved by trading. There is no receivables leg - options are cash-settled.

No dispatcher probe was run in this batch (`--seed 1` runtime not re-probed), so a year-end P&L is not measured here.

## What works

- Every cash leg is a real, balanced posting.
- Expiry auto-settles even if the agent never calls `settle_option`.

## What is broken

- A call can overdraw cash (OP-1).

## Fix

See OP-1.

## Evidence class

source-verified (runtime effect not re-probed).
