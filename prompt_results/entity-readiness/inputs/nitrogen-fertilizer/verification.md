# Verification — `fertilizer-n` audit

## What was read (source-first)

- Prompt in full: `prompts/plan-prompt/input-01-nitrogen-fertilizer.md`.
- Design docs (non-test `lat.md/*.md`, excluding `lat.md/tests/**` and
  `lat.md/.cache/**`), with focus on `crops.md`, `catalog-domains.md`,
  `enterprise-economics.md`, `land-water.md`, `nutrient-herd-detail.md`,
  `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`,
  `tool-plumbing.md` (implementation map), `tools.md`, plus `README.md` and
  `CHANGELOG.md`. `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and
  `lat.md/tools.md` were treated as the current implementation map; `plans/`
  and `deferred/` were not used to establish status.
- Source anchors re-derived directly from current `src/` (not from the prior
  report): see the README "Entity anchors" and each stage document.

## Configuration recorded (declared, not exercised)

- Seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
  horizon 365 days / 4 phases / 1,460 ticks.
- No live model provider or LLM API invoked.
- No fixed-seed dispatcher probe: operator authorization was not given, so
  runtime behavior was **not re-probed**. No claim in this report is
  **runtime-probed**.

## What was explicitly not done

- No `bun test`, `npm test`, check chain, `reference:check`, or any test harness.
- No source/test/catalog/config/`lat.md/` modification.
- No `plans/` or `deferred/` reading to infer current status.
- No committed artifact treated as proof that today's source behaves identically;
  the seed-3 reference artifact is cited only as **committed-artifact**.

## Evidence classification used

- **source-verified** — derived from current `src/` and non-test docs; all
  stage matrices and all six findings.
- **committed-artifact** — dated `docs/reference/scripted-year-baseline.json`
  figures in `lat.md/scoring.md`; not proof of current runtime.
- **historical** — the prior report files previously in this folder and the
  F-I1/F-I2/F-I3 / prior N-1..N-3 audit IDs; re-derived, not trusted.
- **runtime-probed** — none (no probe authorized).

## Method

Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
`availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
`invokeTool` → handler → engine mutation → scheduler/Night → observation →
ledger/scoring → invariants. Searched for callers of every named helper:
`isFertilizerProductId`, `fertilizerNutrientApplication`,
`nitrogenRetentionForApplication`, `applyNutrients`,
`nitrogenRetentionEfficacyForOrder`, `applyFertilizerWorkOrder`,
`applyCropWorkOrderCompletion`, `applyCropNutrientUptake`,
`settleCropNutrientsAtHarvest`, `cumulativeBetaUptake`,
`ureaIncorporationEfficacy`, `ureaIncorporationEfficacyFromHistory` (dead),
`wetSpringRetentionFromHistory` (dead), `fertilizerMaxRateLbPerAcre`,
`isTopDressPastCutoff`, `placeInputOrder`, `deliverDueInputOrders`,
`postLedgerEntry`, `runTick`, `scoreFarmRun`, `assertStateInvariants`.
Checked schema parity and caller-controlled economics, units, integer
quantities, ID uniqueness, and horizon/persistence boundaries statically.

## Result

- Overall: **Partially functional**.
- Technical support: source-live end to end with 1 High, 3 Medium and 2 Low
  findings (see `findings-and-fixes.md`).
- Economic viability: **not established** — no fixed-seed N-rate loop executed,
  and a source-only audit cannot prove profitability.

## Report files written (all under `prompt_results/entity-readiness/inputs/nitrogen-fertilizer/`)

`README.md`, `stage-1-identity-and-catalog.md`,
`stage-2-purchase-and-inventory.md`, `stage-3-application-mechanics.md`,
`stage-4-best-and-worst-use.md`, `stage-5-enterprise-interaction.md`,
`stage-6-observation-and-alerts.md`, `stage-7-failure-modes-and-recovery.md`,
`stage-8-profit-and-repeatability.md`, `findings-and-fixes.md`,
`verification.md`. No report files written elsewhere.
