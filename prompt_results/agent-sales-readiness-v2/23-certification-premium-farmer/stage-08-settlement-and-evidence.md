# Stage 8: Settlement and evidence

**Auditor question.** Does a fixed-seed 365-day year show certification value landing in cash/receivables/NAV/buyer standing?

## Design claim

The persona needs a seeded season where certification changes realized value.

## Source-verified evidence

The seed-1 scripted driver is crop-only; the committed `certification_welfare_sale` mechanic scenario (seed 1) shows `cash` +46,000 with a balanced ledger. The lens counterfactual `23-certification-premium-farmer` is built by `marketLens` (`lifecycle-drivers-environmental.ts:1185`) with `market.corn premium` 560 vs 300 — a synthetic market-price proxy that never touches certification state.

## Runtime / artifact evidence

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases. Artifact: lens counterfactual seed **3**, metric `cash`, `deltaCents=13948`, `pass=true` — proxy premium, not a certification claim.

## Verdict

**PARTIAL — mechanic-scenario evidence exists, but the persona-named counterfactual is a proxy and no seed-1 full-season certified sale was observed here.**

## Fix

Replace the proxy lane with a certification-application + audit + sale driver and publish its seed-1 cash delta.

