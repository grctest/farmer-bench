# Stage 1: Orientation — scores, terms and blacklist status

**Auditor question.** Does buildObservation expose counterparty scores, terms and blacklist status before a sale?

## Design claim

The agent should see a buyer's band, price/terms multipliers and blacklist state before contracting.

## Source-verified evidence

`engine/observe.ts:1819-1825` declares `reputation[]` with `counterpartyId`, `score`, `band`; `observe-views.ts:3112-3120` builds it. `engine/observe.ts:1550-1562` declares `buyerStanding.counterparties[]` with `score`, `band`, `standingBand` and published fee bands (`observe-views.ts:1260`); `observe.ts:1641` and `:1696` expose `blacklistedBuyers[]`; `observe-alerts.ts:1918-1922` emits a blacklist alert naming `get_market_standing` and `appeal_contract_default`. Terms multipliers are not projected as a named field but are derived from score.

## Runtime / artifact evidence

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases. No reputation tool call occurred in the seed-1 crop-only year.

## Verdict

**PARTIAL — scores, bands and blacklist are observable; `termsMultiplier` is not published in the observation slice.**

## Fix

Add `priceMultiplier`/`termsMultiplier` to the buyer-standing observation entries.

