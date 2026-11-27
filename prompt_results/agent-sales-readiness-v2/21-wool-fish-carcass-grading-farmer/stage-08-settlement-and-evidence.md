# Stage 8: Settlement and evidence

**Auditor question.** Does a fixed-seed 365-day year show value landing in cash/receivables/NAV/buyer standing?

## Design claim

The persona needs a seeded season where graded animal products actually settle.

## Source-verified evidence

The seed-1 scripted driver advances 1,460 ticks but its crop list is `corn_early` only (`cli` output `cropYears:['corn_early']`); the score carries holdings and forced-liquidation bases through `engine/scoring.ts#scoreFarmRun` (`:968-1005`). `docs/reference/scripted-year-baseline.json` has no animal-grade mechanic scenario. Its lens counterfactual `21-wool-fish-carcass-grading-farmer` is built by `lifecycle-drivers-environmental.ts#saleLens` (`:1168`) with a synthetic `wool` lot (`grade:'A'` vs `'processing'`, value 120,000 vs 35,000) — it exercises a lot-sale quote, not `woolGradeForHerd`, `fishGrade` or dressing yield.

## Runtime / artifact evidence

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases. Artifact: lens counterfactual seed **3**, metric `cash`, `deltaCents=55910`, `pass=true` — seed 3, not the requested seed 1, and a synthetic grade label rather than a live grading path.

## Verdict

**PARTIAL — cash/receivable posting is real in the sale handler, but there is no fixed-seed season or honest counterfactual proving the animal-grade edge end to end.**

## Fix

Add an `animal_product_grading` mechanic scenario that shears, harvests a pond, processes and sells graded lots; publish its cash/NAV delta and name the real symbols it exercises.

