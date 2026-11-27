# Stage 8: Settlement and evidence

**Auditor question.** Does a fixed-seed 365-day year show welfare value landing in cash/receivables/NAV/buyer standing?

## Design claim

The persona needs a seeded welfare-priced season.

## Source-verified evidence

Seed-1 scripted year is crop-only. `docs/reference/scripted-year-baseline.json` has a `certification_welfare_sale` scenario (cash +46,000, `apply_certification` + `get_welfare_report` + `sell_spot`) but no welfare-score counterfactual. Its lens counterfactual is `marketLens` on `market.corn premium` 555 vs 300 (`lifecycle-drivers-environmental.ts:1191`) — a proxy that never reads `welfarePremiumMultiplier` or `WELFARE_MINIMUM_STANDARD`.

## Runtime / artifact evidence

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases. Artifact: lens counterfactual seed **3**, metric `cash`, `deltaCents=14449`, `pass=true` — synthetic premium proxy.

## Verdict

**PARTIAL — cash posting is live in source, but persona-specific seeded evidence is proxy-only.**

## Fix

Add a welfare-care-then-sale scenario with high/low herd scores and publish the seed-1 cash delta.

