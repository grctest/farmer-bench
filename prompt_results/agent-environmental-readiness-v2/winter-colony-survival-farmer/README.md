# Winter-colony-survival farmer — agentic-readiness audit (v2, original analysis)

**Verdict: Partially ready.**
**Core gap:** Winter loss and starvation are now live and consequential, but the autumn settlement zeroes `winterFeedDeficitKg` before the calibrated winter-loss draw, so feed shortfall cannot raise winter loss; and no fixed-seed apiary driver/counterfactual proves overwintering skill pays.

**Lens:** winter loss, feed shortfalls and queen failure decide spring colony strength; honey apiary only (no crops-for-sale, cattle, poultry, greenhouses). Read-only source audit; no live model provider invoked. Fixed-seed reference: `--seed 1`.

## Stage documents

1. [Orientation](stage-1-orientation.md) — `get_apiary_quality`, `get_bee_treatment_guard`, observation alerts.
2. [Winter survival curve](stage-2-winter-survival-curve.md) — `apiaryWinterSurvivors`, `CALIBRATED_APIARY`, `winterLossFraction`.
3. [Feed shortfall](stage-3-feed-shortfall.md) — day-60/day-365 settlement, `beeFeedTicksRemaining`, starvation ticks.
4. [Queen failure](stage-4-queen-failure.md) — three failure checkpoints, queenless loss, `manage_bees requeen`.
5. [Varroa carryover](stage-5-varroa-carryover.md) — seasonal mite pressure entering winter.
6. [Spring build](stage-6-spring-build.md) — survivors → honey flow and pollination contracts.
7. [Profit](stage-7-profit.md) — fixed-seed NAV and scenario drivers.

## Key design docs and source symbols

- [[lat.md/livestock#Apiary]] — apiary system, calibrated bloom/Varroa/winter bands, split/winter-risk observation.
- [[lat.md/nutrient-herd-detail#Reserves and mortality]] — reserve/condition framing (herd path is separate from colonies).
- [[lat.md/community-welfare#Animal care]] — care-ledger context (not colony-specific).
- [[lat.md/tool-domains#Schema fallbacks]] and [[lat.md/tool-plumbing#Bees and apiary]] — tool/schema reachability.
- [[lat.md/scoring#NAV and outcomes]] — dual-basis NAV and environmental-quality adjustment.
- `src/farmbench/engine/bees.ts#createApiarySystem`, `#apiaryAlerts`, `#deriveWinterRisk`, `#deriveSplitReady`, `#updateColony`.
- `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`.
- `src/farmbench/engine/calibrated-livestock.ts#apiaryWinterSurvivors`, `#winterLossFraction`, `#calibratedWinterRationKg`.
- `src/farmbench/engine/operational-rule-helpers.ts#beeFeedTicksRemaining`.
- `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`.
- `src/farmbench/runner/lifecycle-drivers.ts#apiary_season_loop` and `docs/reference/scripted-year-baseline.json`.

## What works

- `apiary` is in the canonical tick order and runs every phase; `manage_bees` is registered once (M/A/E) with all feed/treat/requeen/split/harvest actions routed.
- Calibrated winter loss is applied at day-365 night: whole colonies are removed, `springSurvivors` and `winterLossAppliedYearIndex` are persisted, and notices fire (`bees.ts:1199-1257`).
- Starvation is real: zero feed reserve applies per-tick health/population loss and a once-per-winter shortfall penalty (`bees-winter-storage.ts:53-85`).
- Queen failure rolls at three checkpoints (day 1/120/240), requeening restores `recovering` → `queenright` with per-tick population regrowth (`bees.ts:807-829,1025-1039`).
- Observation and `get_apiary_quality` surface `winterRisk`, `splitReady`, `feedEtaTicks`, `beeFeedTicksRemaining`, queen status and mite level (`observe.ts:264-293`, `foundation.ts:536-586`); all enabling args are expressible in closed fallback schemas.
- Survivors drive honey flow and pollination, and contracts settle to cash (`bees.ts:952-962,1279-1407`).

## What is broken / missing

- Feed-deficit modulation of winter loss is dead at the autumn settlement (`bees-winter-storage.ts:65` resets before `bees.ts:1211-1218` reads it).
- Two different winter-ration bases: feed tool uses catalog 15 kg (`registry-livestock-bees-actions.ts:336-337`), tick uses calibrated 27.2 kg (`bees.ts:783,1079`), so feed ETA is ~1.8× optimistic in the tool.
- No fixed-seed bee strategy or paired counterfactual: `apiary_season_loop` is inspect-only; the reference year has no apiary and seed 1 is unprofitable.

Full severity-ranked findings, evidence and fix order: [findings-and-fixes.md](findings-and-fixes.md).
