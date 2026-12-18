# Stage 1 - Orientation

## Contract (docs)

`lat.md/validity-evidence.md#Baselines` (lines 9-13) says operator and heuristic baselines prove
the benchmark is "beatable but not trivial", that `evaluateBaselineReleaseGate` blocks release on
regression, that supplied evidence is parsed by `parseBaselineGateInput` and "independently
recomputed by `evaluateRecomputedBaselineReleaseGate` before it can pass", and that
`docs/reference/scripted-year-baseline.json` is reproducibility evidence for three fixed seeds
with the published profits. `lat.md/validity.md#Publication gates` (line 11) says V5
(`evaluateReference`) enforces the one-crop-year horizon. `lat.md/scripts-and-tooling.md` (lines
31, 37-39) describes `reference:check` as recomputing the scripted 365-day reference.

## What the code shows

- The operator baseline input is the in-code constant
  `src/farmbench/validity/baselines.ts#COMMITTED_BASELINE_GATE_INPUT` (lines 110-133): two
  operator rows and one heuristic NAV, all on seed `'1'`, with the docstring "Committed operator
  baselines for seed 1" (line 107).
- It is exported on the public validity facet through
  `src/farmbench/public/ops-validity.ts` (lines 12-16) and pinned in
  `src/farmbench/api-manifest.json` (line 26). A code consumer can read the seed; an agent using
  the tool surface cannot.
- The only agent/operator-facing readout is the dashboard card
  `src/_elysia/app/src/baseline-evidence.ts#buildBaselineEvidence` (lines 118-135), served by
  `src/_elysia/app/src/routes/runs.ts#validitySummaryFor` (line 168) through
  `src/_elysia/app/src/validity-summary.ts#buildValiditySummary` (line 538). It labels every
  supplied value `not-recomputed` (lines 49-62, 100-111) and publishes the seed only as
  `sha256HexUtf8(seed)` (lines 45-47, 79-81).
- The agent's in-season surface has no baseline concept: `src/farmbench/engine/observe.ts`
  contains no baseline field, `src/farmbench/tools/input-schema-fallbacks.ts` has no baseline
  argument key, and `src/farmbench/tools/registry.ts#TOOL_REGISTRY` has no baseline tool.
  `get_human_baselines` (`src/farmbench/tools/registry/advanced-systems.ts`) is a different
  concept - human difficulty anchors, not benchmark baselines.

## Verdict

**Partially oriented.** The operator can discover the committed baseline through the source
constant and the dashboard card, and the docs name every helper. The agent playing the season
cannot see any baseline state or enabling tool, and the seed that defines the committed baseline
is not stated in the baselines doc and is deliberately digested on the dashboard.

## Findings

- **L1** (Low): the committed seed is not named in `lat.md/validity-evidence.md#Baselines`, and
  the dashboard shows only a one-way digest.
- **L4** (Low): no in-season baseline observation or tool exists; baseline checking is
  release-time only.

## Fix

Add "seed 1" (or the regenerated seed set) to `lat.md/validity-evidence.md#Baselines`, and expose
the baseline gate verdict on the run validity card when a rerun artifact exists (see
[08-evidence-and-settlement.md](08-evidence-and-settlement.md)).
