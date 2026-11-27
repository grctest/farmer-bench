# Stage 8: Settlement and evidence

**Auditor question.** Does a fixed-seed 365-day year show value landing in cash, receivables, NAV or buyer standing?

## Design claim

The persona needs a seeded stone/rock season where dockage and repair change realized value.

## Source-verified evidence

The seed-1 scripted driver is crop-only (`corn_early`); no harvest on a stony field and no rock strike is observable. `docs/reference/scripted-year-baseline.json` has no stone/rock mechanic scenario. Its lens counterfactual for this prompt is created by `herdLens` (`lifecycle-drivers-environmental.ts:1178`) with `HEALTHY` vs `WEAK` herd health — a proxy that never touches `stoneBruiseDockagePct` or `rockIngestionOutcome`.

## Runtime / artifact evidence

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases. Artifact: lens counterfactual seed **3**, metric `nav`, `deltaCents=418333`, `pass=true` — health proxy, not stone/rock.

## Verdict

**PARTIAL — cash and NAV effects exist in the handler source, but the published evidence does not demonstrate this mechanic.**

## Fix

Add a stony-root-crop scenario with and without trap, publish cash/NAV deltas, and flag herd-health proxy lanes explicitly.

