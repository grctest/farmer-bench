# Stage 1 — Orientation

Question: does `buildObservation` expose NAV components, book buckets and rankability before
decisions?

## What works

- **source-verified** `NavBreakdown` is a typed bucket record (cash, inventory, machinery, structures,
  livestock, apiary, weaned-head premium, growing crops, perennial stands, land, receivables,
  prepaid, coop, automation, sensors, water rights, margin, ecosystem credits, environmental
  quality, certification, land enterprise, lease rent, debt, obligations) with a `total`
  (`src/farmbench/engine/scoring.ts:312-360`).
- **source-verified** Both bases are always carried: `FarmScoreBreakdown` includes `opening`,
  `terminal`, `openingBases`/`terminalBases` with a comment that opening stays the holding mark and
  terminal follows the outcome (`scoring.ts:1128-1160`, `:1290-1310`).
- **source-verified** Rankability is a shared predicate: `RANKABLE_OUTCOMES` is
  `{'completed','bankrupt'}` and `isRankable` also excludes failure classes and failed delegated
  review (`src/farmbench/runner/rankability.ts:12`, `:88-104`).
- **source-verified** `get_insolvency_status` publishes the bankruptcy reason and the forced-basis
  liquidation order/recovery/discharge (`lat.md/finance.md:59`).

## What is missing for an agent

- **source-verified** There is no tool that shows the per-bucket NAV breakdown with the haircut applied
  to each bucket; the agent sees a total or a bank view, not "land contributes X after 0.9".
- **source-verified** Rankability is not surfaced as a tool readout; an agent cannot ask "would this
  outcome rank?" before the run ends.

Fix: publish the dual-basis `NavBreakdown` (bucket, raw, haircut, forced) and the rankability
predicate through an observation read.
