# Stage 7 — Profit

**Does a fixed-seed 365-day year reward patience and structure protection, or is trafficability cosmetic to score?**

## Intended behavior

`lat.md/scoring.md#Scoring and benchmark#NAV and outcomes` says NAV is the source of truth with dual holding/forced-liquidation bases. `lat.md/agent-readiness.md#Agent readiness audits#Post-v2 remediation pass` states that fixed-cost/yield calibration remains open across all personas: the reference year loses about $50k on every seed with no profitability floor. The persona expects avoiding wet-field traffic and relieving compaction to improve yield and therefore NAV.

## What works now

- A full 365-day season runs through the public dispatcher and scores. Probe (`createRun({ seed: '1' })` → `createSession` → `invokeTool` → end-of-day cascade → `scoreFarmRun`): 365 days advanced, clock returned to day 1/morning of the next year, outcome `completed`, profit **-5,424,418 cents** (~-$54.2k), matching the published reference band.
- Every structure tool used by the strategy settles real cash/ledger entries: `install_tile` posted 3.8M cents to `structures`/`cash`, `configure_machine` stamped machine physics, `set_tillage_system` persisted, `activate_work_order` bound machine/operator and the order progressed to `complete`.
- Compaction and drainage do reach `buildObservation` when present, so NAV-affecting state is at least representable in the observation and score pipeline.

## What is broken / missing now

- **Trafficability has no profit channel.** Because compaction never accrues (CT-01) and drainage never changes yield (CT-02), the yield factor `(1 - 0.2 × compaction)` and `drainedWaterloggingFactor` are exactly 1 all season. A run that installs tile, sets no-till and waits out bad windows earns the same crop quality as one that traffics freely; it only pays extra cash for tile. (CT-01/CT-02)
- **The seed-1 "wet" days are free.** All 90 non-trafficable days in the probe were freeze days, when no field work is plausible anyway. Waiting them out costs nothing that trafficking would have avoided, so there is no rut-vs-patience tradeoff to price. (CT-05)
- **Blowout cost is real but repair is not automatic.** The probe's day-231 blowout degraded `tileCondition` to 0.6 and created a 304,000-cent repair order that stayed proposed; without agent discovery of `activate_work_order`, the damage persists to year end at no automatic settlement. (CT-06)
- **Profitability floor remains external.** The ~-$54k loss is the known cross-persona calibration gap (`lat.md/validity-evidence.md#Validity evidence#Baselines`, `lat.md/agent-readiness.md#Agent readiness audits#Post-v2 remediation pass`); no structure technique can turn a profit without changing fixed-cost/yield calibration. This is not locally fixable with constants. (CT-08, informational)

## Exact fixes

1. Land CT-01 and CT-02 first: once compaction and drainage actually reach `physicalQualityRaw` (`src/farmbench/engine/agronomy.ts:838-863`), add a regression test that two identical seed-1 runs differing only in "traffic wet field vs wait + tile" produce a measurable yield/NAV delta.
2. Add a scoring/observation readout of structure spend and avoided loss (e.g. `structureNavCents`, `compactionYieldFactor`) so a profit-focused agent can attribute the delta.
3. Close the known calibration gap with external fixed-cost/yield data before asserting any profitability floor; do not hardcode a reward for patience.

## Status

CT-08 NEW (Info, known external gap); CT-01/CT-02/CT-05/CT-06 are the local reasons the persona cannot distinguish "patient" from "careless" today.
