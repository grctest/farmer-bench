# Stage 4 - Marking

Does `optionMarkValueCents` mark the position against a live close each night?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Mark | intrinsic + time value at the engine close | `src/farmbench/engine/options.ts:354-365` |
| Night caller | `markOptionsToMarket` in the market system's night phase | `src/farmbench/engine/market-system.ts:2089-2118`, `:552-560` |
| Persisted fields | `markValueCents`, `markPriceCents`, `markYearIndex`, `markDay` | `src/farmbench/engine/options.ts:382-403` |
| Close authority | `marketPrice` over the latest evening close | `src/farmbench/engine/markets.ts:651-653` |
| Readout | `get_options` prefers the persisted mark, else computes live | `src/farmbench/tools/registry/advanced-systems.ts:250-270` |

## Trace

Each Night, every open option is marked at the live underlying close and the mark is persisted with its date. The read tool reports `markSource: 'persisted_nightly'` when a mark exists and `'live'` otherwise, so the agent can tell which is which. Marks are state, not cash postings: settlement cash is booked separately, which avoids double counting.

## What works

- Nightly marking is real, dated and auditable.
- Long and short marks are signed consistently with settlement.

## What is missing

- Nothing for this stage.

## Fix

None.

## Evidence class

source-verified.
