# Stage 8: Settlement and evidence

**Auditor question.** Does a fixed-seed 365-day year show IP value landing in cash/receivables/NAV/buyer standing?

## Design claim

The persona needs a seeded IP season with a real premium and a real failed-lot comparison.

## Source-verified evidence

Seed-1 scripted year is crop-only. `docs/reference/scripted-year-baseline.json#mechanicScenarios` contains `specialty_ip_malting_sale` with `targetValueFlowCents=46000` but no specialty tool codes (stage 7). The lens counterfactual `25-identity-preserved-settlement-farmer` uses `marketLens` on `market.corn IP premium` 570 vs 300 (`lifecycle-drivers-environmental.ts:1196`) — a synthetic premium, not gate state.

## Runtime / artifact evidence

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases. Artifact: lens counterfactual seed **3**, metric `cash`, `deltaCents=12948`, `pass=true` — proxy premium.

## Verdict

**PARTIAL — arithmetic and gate logic are live; end-to-end persona evidence is proxy-only.**

## Fix

Replace both proxy scenarios with a real IP workflow driver and publish seed-1 conforming-vs-failed cash deltas.

