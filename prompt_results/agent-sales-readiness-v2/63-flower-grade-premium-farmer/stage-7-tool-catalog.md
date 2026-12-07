# Stage 7 - Tool and catalog wiring

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works**.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Florist channel accepts premium grades | `accepted_grades: florist_a/b/c` | `src/farmbench/catalog/data/markets/markets.json:109` | source-verified |
| Cull outlet separate | `flower_cull` accepts `cull` | `src/farmbench/catalog/data/markets/markets.json:126` | source-verified |
| Channel unit for flowers is bunch | `capacity_unit: bunch` | `src/farmbench/catalog/data/markets/markets.json:108` | source-verified |
| Channel grade gate | `channelAcceptsGrade` | `src/farmbench/engine/direct-channels.ts:63` | source-verified |
| Cull routing | `isCullChannel` / `CULL_GRADE` | `src/farmbench/engine/direct-channels.ts:54`, `:76` | source-verified |
| Caller aliases reported | `ignoredArgs` on sale | `src/farmbench/tools/registry/market-channels.ts:1253` | source-verified |

## Trace

The florist channel's accepted-grade list is the authority for both routing and rejection. A cull lot is refused by the premium channel and accepted only by the cull channel. Price aliases are echoed as ignored.

## What works

The grade ladder is wired into catalog channels and the sale tools, and the cull outlet is distinct.

## What is broken

Nothing.

## Fix

None.
