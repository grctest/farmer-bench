# Stage 2 - Night mark

The Night pass marks each position once with a deterministic engine mark before
enforcing maintenance.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Night order | settle expiry -> mark -> enforce -> options | source-verified `src/farmbench/engine/market-system.ts:552-565` |
| Mark writer | `markFuturesToMarket` persists `markCents`, `unrealizedCents`, `marginFloorCents`, `lastMarkYearIndex/Day` | source-verified `market-system.ts:1970-1992` |
| Mark authority | `futuresMarkOf` / `futuresMarkPriceCents` deterministic term structure | source-verified `market-system.ts` mark helpers, `markets.ts:750-780` |
| Expiry first | settled positions are removed before marking | source-verified `market-system.ts:556-557`, `:2000-2079` |
| Expiry settlement | balanced `futuresSettlementEntries`, position removed | source-verified `market-system.ts:2050-2075` |
| Close tool | `close_position` settles once and removes the position | source-verified `markets.ts:1268-1348` |
| No cash at mark | marks are state postings only | source-verified `market-system.ts:1960-1966` |

## Trace

Night: `settleExpiredFutures` settles any position at/past expiry through the
balanced settlement helper and removes it; `markFuturesToMarket` writes the
mark for survivors; `enforceFuturesMaintenance` reads the mark for the floor and
call decision. Expiry and enforcement cannot see the same position in one
Night, and close removes it, so expiry and close cannot both settle it.

## Gates

- Exposed: **pass** - Night system, not a tool.
- Reachable: **pass** - any open position.
- Executed: **pass** - one mark per position per Night.
- Effective: **pass** - the mark is engine-derived from the market state.
- Observable: **pass** - persisted mark fields are read by the position view.
- Durable: **pass** - mark fields persist on the position.
