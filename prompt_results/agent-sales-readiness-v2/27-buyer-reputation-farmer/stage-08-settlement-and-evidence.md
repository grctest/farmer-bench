# Stage 8: Settlement and evidence

**Auditor question.** Does a fixed-seed 365-day year show reputation value landing in cash/receivables/NAV/buyer standing?

## Design claim

The persona needs a seeded buyer-reputation season.

## Source-verified evidence

Seed-1 scripted year is crop-only. The lens counterfactual `27-buyer-reputation-farmer` uses `neighbourLens` (`lifecycle-drivers-environmental.ts:1210`) with neighbour standing 95 vs 15 — a proxy that does not touch `COUNTERPARTY`, `recordDefaultReputation` or `buyerStandingBlock`. Reputation scores are visible in `buildObservation` when the seam exists (`observe.ts:1819`).

## Runtime / artifact evidence

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases. Artifact: lens counterfactual seed **3**, metric `nav`, `deltaCents=224000`, `pass=true` — neighbour-standing proxy.

## Verdict

**PARTIAL — mechanic is live in source; persona-specific fixed-seed evidence is proxy-only.**

## Fix

Add a trusted-vs-defaulted-buyer scenario that settles a real sale and publishes the seed-1 cash/standing delta.

