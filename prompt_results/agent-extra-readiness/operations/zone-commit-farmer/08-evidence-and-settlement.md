# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that composition holds, or is it cosmetic?

## Intended contract (docs)

`lat.md/runner-scripts.md#Scripted farm driver` (lines 7–11): the deterministic scripted driver runs the public tools for a seeded 365-day regression, with a published reference at `docs/reference/scripted-year-baseline.json`. `lat.md/validity-evidence.md#Baselines` (line 11): the artifact is reproducibility evidence, not a profitability guarantee; `scripts/check-reference-year.ts` recomputes the seeded year. `lat.md/validity.md#Publication gates` and `lat.md/validity-evidence.md#Automated evidence assembly`: publication rests on collected artifacts, not prose. `lat.md/scoring.md#NAV and outcomes`: scoring reads settled NAV from the snapshots.

## What works

- The seeded season runs end to end through the dispatcher. Probe `bun run farmbench run --seed 1`: `steps: 1460` (365 days × 4 phases), `finalHash: 8a648f99018c343e6ab8d724fc7160ac3ce2d0e468c09694dd3a4baca67fa4a2`, `navCents: 19359296`.
- The scripted driver settles real value. Probe `bun run farmbench run --seed 1 --driver scripted_farm_year`: `harvestedCropLots: 1`, `harvestedCropQuantity: 1839`, `soldCropLots: 1`, `cropSaleRevenueCents: 671688`, `rejectedCropLots: 0`, `livestockSalesRevenueCents: 199583`, 364 collected egg lots — real ledger/cash settlement, not notices.
- The dispatcher probe shows a zoned till order genuinely settles state within a season: `coverage.doneAcres` reaches 40, `committedZones: ['Z-01']`, and `residueKgHa` moves from absent/undefined to an observable value in the post-commit observation.

## What is broken or missing for an AI agent

- **No published year exercises zone composition.** `docs/reference/scripted-year-baseline.json:5` is `"ruleset": "standard"`, which allocates no zones (`lat.md/architecture.md#Rulesets and comparability`). The no-op and scripted seeds therefore produce zero `ZONE_COMPLETE` events and zero per-zone commits. No metamorphic gate ties a zoned result to the legacy whole-field result, so the central claim of `lat.md/scheduler.md#Coverage encoding and zone commits` is unproven by any committed artifact.
- **Even a seeded `realism_v1` run has a single zone.** Probe `orientation.ts`: `zones: [{id:'Z-01', acres:40}]` on a 40-acre field. Composition of one zone is trivially the whole-field factor, so it cannot catch the hardcoded-factor defect (stage 6) which only appears with multiple zones or non-default tillage/weed settings.
- **Composition evidence is not observable in the season artifact.** The reference records hashes, NAVs and harvested-lot counts, not per-zone commit sequences, zone factors, or the composed multiplier. `buildObservation` filters terminal work orders (`workOrderCount: 0` after completion in probe `dispatcher.ts`), so even an instrumented agent loses the commit trail.
- **The seeded year does not validate the composed state against the legacy path.** Probe `final.ts` shows a reduced-till zoned field composing to `500` where the legacy path gives `650`; nothing in `bun run check` / `reference:check` fails on that divergence. The defect is invisible to the published evidence pipeline.

## Fix

1. Add a seeded `realism_v1` scenario with a genuinely multi-zone field (e.g. 3 zones of unequal acres) and a driver that creates and completes a zoned till/weed work order, then publish a reference artifact recording per-zone `ZONE_COMPLETE` events, the factors applied, and the final composed multiplier.
2. Extend `scripts/check-reference-year.ts` (or add a metamorphic check) to assert that the composed zoned result equals the legacy whole-field completion for the same order across tillage systems and weed stages; fail closed on divergence.
3. Keep terminal work orders (or a dedicated `zoneCommitLog`) in the observation/season artifact so an agent and an auditor can see the commit trail at the end of the year.

## Evidence citations

`lat.md/runner-scripts.md#Scripted farm driver:7-11`; `lat.md/validity-evidence.md#Baselines:7-11`; `lat.md/scoring.md#NAV and outcomes:7-11`; `docs/reference/scripted-year-baseline.json:5` (`"ruleset": "standard"`); `src/farmbench/engine/observe.ts#buildObservation:895`; `--seed 1` probe outputs from `bun run farmbench run --seed 1`, `bun run farmbench run --seed 1 --driver scripted_farm_year`, `dispatcher.ts`, `orientation.ts`, `final.ts`.
