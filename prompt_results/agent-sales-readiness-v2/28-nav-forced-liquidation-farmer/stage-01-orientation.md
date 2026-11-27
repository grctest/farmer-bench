# Stage 1: Orientation — NAV components and rankability

**Auditor question.** Does buildObservation expose NAV components, book buckets and rankability before decisions?

## Design claim

The agent should see NAV, its components and the outcome basis before acting.

## Source-verified evidence

`engine/observe.ts:2461-2467` sets `navCents = options.navCents ?? terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed')` via `engine/state/nav.ts#terminalNavCents`. `tools/registry/finance.ts` exposes `get_nav_breakdown` (schema fallback accepts `section`/`offset`), which reports the `NavBreakdown` buckets from `engine/scoring.ts#computeDetailedNav:1484`. `engine/observe.ts:2199,2232` carries `navCents` on additional views.

## Runtime / artifact evidence

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases. Probe score exposes opening/terminal holding and forced bases in full (see stage 8).

## Verdict

**WORKS — NAV and bucket detail are observable with a dedicated tool.**

## Fix

None.

