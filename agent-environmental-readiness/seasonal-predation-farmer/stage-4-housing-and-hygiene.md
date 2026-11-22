# Stage 4 — Housing and hygiene

This is the strongest stage: `manage_predation` is a real, fully-schema'd tool whose `register`, `install`, `dispose`, `hygiene` and `status` actions all return mutated state and post balanced ledger entries, and night shelter/proofing is reachable through a separate paid microclimate action. The gaps are calibration and observability: control decay ignores condition, hygiene recency is written but never read, and the costs are not tied to the loss they avoid.

## What works

- `manage_predation` is registered once as a single livestock-domain tool at order 95.4, phase `M/A/E` (`src/farmbench/tools/registry/predation.ts:20-127`; spread into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:160`). Its five actions map directly to engine functions: `register → registerPredation`, `install → installPredatorControl`, `dispose → chooseDisposalMethod`, `hygiene → checkBarnHygiene`, `status → predationFor/predationAlerts` (`:37-121`). The generated provider schema exposes `action`, `herdId`/`herd_id`, `controlId`/`control_id`, `permit`, `method` (`input-schema-fallbacks.json`, `tools.manage_predation`; [[lat.md/tool-domains#Schema fallbacks]]). There is **no** argument-surface dead end here.
- `registerPredation` (`predation.ts:161-194`) is free and creates the per-herd seam with `events:[]`, `controls:[]`, `beddingConditionPct:90`, `pestCount:BASE_PEST_COUNT(4)`. It rejects `UNKNOWN_HERD`/`ALREADY_CONTAINED` rather than silently no-op'ing.
- `installPredatorControl` (`:252-301`) is a real state mutation: it rejects unknown controls, enforces the permit gate for `trap` (`PERMIT_REQUIRED`), caps controls at `MAX_PREDATOR_CONTROLS = 8` (`:101`), checks cash, posts a balanced `repairs`/`cash` ledger entry via `pay` (`:137-152`) and appends a dated control record with `conditionPct:100`. Multiple controls stack multiplicatively in `predationRisk` (`:239-243`).
- `checkBarnHygiene` (`:321-355`) is a real paid round: cost is `BARN_HYGIENE_COST_CENTS (1,200)` plus the `bedding` and `clean` care-task costs (`:326-329`), posts a ledger entry, stamps both care tasks via `recordCareTask` (`:339-341`), and resets `beddingConditionPct:95`, `pestCount: floor(draw·6)` and `lastHygieneDay` (`:345-353`). The care stamps are visible through `get_herd_status` (`foundation.ts:246`; [[lat.md/tool-plumbing#Livestock tools]]).
- Night shelter/proofing is reachable independently: the `manage_livestock` microclimate action prices and writes `predatorProofed` on the herd (`registry-livestock-husbandry.ts:1106-1188`), and `create_housing` accepts `predatorProofed` on a housing structure (`registry/housing.ts:174-179`). `herd.predatorProofed` is genuinely read by the fox branch (`livestock-tick.ts:311,331-340`).
- The hygiene loop is kept live by nightly decay: `advancePredationNight` drifts `beddingConditionPct` down `1.5`/night to a floor of 40 and lifts `pestCount` by 1 on a 30% seeded draw to a cap of 8 (`predation.ts:375-388`), so a one-off hygiene round is not permanently sufficient.

## What is broken or missing for an AI agent

- **Hygiene recency is write-only.** `lastHygieneDay` is set at `predation.ts:352` but has no reader anywhere in `src/` (full symbol search). No tool, alert or decay curve consults it, so "how overdue is hygiene?" is not answerable and the recency stamp cannot drive a deadline.
- **Control efficacy ignores condition.** `controlEfficacy` multiplies by `conditionPct/100` (`:199-204`) but no night pass decays `conditionPct`; only `age/730` is applied (`:200-205`). The agent is offered no maintenance action and no visible efficacy number, so "guard decay" is purely a calendar function. (F-08)
- **Costs are uncalibrated against the avoided loss.** A full guard stack (`electric_fence` 35,000¢ + `night_penning` 8,000¢ + `guardian_dog` 60,000¢ = 103,000¢) suppresses roughly 90% of a ~2%/night kill draw on a 60-head herd, i.e. saves on the order of a few head a year; the hygiene round (≥1,200¢ + care costs) has no priced yield effect at all because the disease multiplier is ~1%/year (stage 3). An agent following the intended strategy can spend more on guards than the losses they avoid. (F-04, F-08, F-09)
- **No enabling tool or alert before hygiene becomes a problem.** `predationAlerts` only fires once bedding is already `<60` or pests `>=5` (`predation.ts:504-523`), i.e. after ~20 nights of decay; there is no "hygiene due" alert, no `lastHygieneDay`-based deadline, and the alerts carry no tool hint. (F-06, F-07)
- **`herd.housing` remains unwritable here too.** The microclimate action and `create_housing` both touch proofing/`housingId`, never `herd.housing`, so the Housing-and-hygiene stage cannot expose the range-vs-confined choice the fox branch depends on (F-02).

## How to fix

- Read `lastHygieneDay` in `predationAlerts` and `buildObservation`/`get_herd_status`: publish `hygieneOverdueDays`, add a `hygiene due` alert with `enablingTool:'manage_predation'` and `action:'hygiene'`, and add a state-backed deadline via `namedDeadlines` (`observe.ts`).
- Expose each control's live `effectivePct` (call `controlEfficacy`) and add a priced maintenance action that restores `conditionPct`, so decay becomes an agent decision rather than a hidden age curve.
- Calibrate `PREDATOR_CONTROLS.costCents` and `BARN_HYGIENE_COST_CENTS` against the head/egg value actually preserved; add a seeded counterfactual asserting guarded NAV > unguarded NAV after a fixed year.
- Make `move_herd` (or a new `set_herd_housing` action) write `herd.housing` from the target housing `kind`, so range exposure and proofing become a reachable housing decision.

## Evidence

Source-verified: `registry/predation.ts:20-127`; `predation.ts:101,137-152,161-194,252-301,303-319,321-355,375-388,490-535`; `registry-livestock-husbandry.ts:1106-1188`; `registry/housing.ts:174-179,282-284`; `livestock-tick.ts:311,331-340`; `foundation.ts:246`; `observe.ts:2165-2178`. `lastHygieneDay` has zero readers in `src/`. Runtime probe unavailable (environment EIO), see folder README.
