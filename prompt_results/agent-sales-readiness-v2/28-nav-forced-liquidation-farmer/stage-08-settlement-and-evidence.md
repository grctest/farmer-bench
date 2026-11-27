# Stage 8: Settlement and evidence

**Auditor question.** Does a fixed-seed 365-day year show NAV value landing in cash/receivables/NAV/buyer standing?

## Design claim

The persona needs a fixed-seed season with book buckets, haircuts and realized sales agreeing.

## Source-verified evidence

Seed-1 probe: 1,460 ticks, opening NAV 35,181,000c, terminal NAV 15,075,711c, profit −20,105,289c, hash `6049230f…`, `cropYears:['corn_early']`. This reproduces the committed baseline byte-for-byte. The lens counterfactual `28-nav-forced-liquidation-farmer` is built by `machineLens` (`lifecycle-drivers-environmental.ts:1215`) with `SOUND` vs `WORN` machine resale values — a proxy for asset quality, not a haircut-vs-realized-sale comparison.

## Runtime / artifact evidence

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases. Artifact: lens counterfactual seed **3**, metric `nav`, `deltaCents=349952`, `pass=true`.

## Verdict

**PARTIAL — the season is fully reproducible and scored on realized value, but no seeded counterfactual proves haircuts agree with liquidation proceeds.**

## Fix

Add a forced-liquidation scenario that sells the same asset bundle under holding and bankrupt bases and publishes the haircut-vs-proceeds delta.

