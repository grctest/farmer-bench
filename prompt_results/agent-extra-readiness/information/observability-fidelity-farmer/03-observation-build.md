# 03 — Observation build

## Scope

Is `buildObservation` derived from canonical state with fidelity applied only
at the presentation layer?

## Contract traced

- `src/farmbench/engine/observe.ts#buildObservation(state, options)` has no
  fidelity parameter. Its `ObservationOptions` carries catalog, seed,
  transcript and system-name context; fidelity is not an input.
- `src/farmbench/engine/observe.ts#cachedObservation` caches a canonical view
  keyed by state identity and observation options; it is called only by
  `providers/prompt.ts#buildDayPrompt`.
- `get_observation` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`)
  calls `buildObservation`, then appends `stateHash`, `navBasis`,
  `evidenceStatusSummary` and optional `provenanceGapReport`.
- Fidelity is applied afterwards in three places:
  1. prompt: `buildDayPrompt` → `applyObservability` (line 554);
  2. `get_observation` tool payload: `observationWithSessionContext` →
     `applyObservability` (line 364);
  3. other read tools: `applyAgentObservability` (line 345).
- `lat.md/tools.md#Observations` documents the canonical view and the
  `readiness`/`pendingInputs` slices; `lat.md/runner-internals.md#Turn
  transcripts` documents the read-only projection seam.

## Runtime evidence (seed 1)

- `probes/probe-01-baseline-and-prompt.seed1.out`: `buildObservation` returns
  the same 1 field / 1 herd / 18 alerts / 7 deadlines canonical view at every
  level; the raw JSON stays unchanged after applying all four fidelity
  levels.
- `probes/probe-02-tool-payloads.seed1.out`: `get_observation` with
  `full` includes `stateHash`, `navBasis` and the canonical observation; at
  noisy/delayed/missing, only the fidelity projection differs.
- `probes/probe-05-alerts-and-dependent-views.seed1.out`: at `missing`, the
  `fields` and `herds` arrays are filtered, but dependent slices are not
  (H2).

## Agent perception check (`input-schema-fallbacks`)

`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (line 1594)
and `toolArgSchema` (line 2034) are live callers of the registry schema
generator (`tools/registry.ts`, `registry/schema-extras.ts`,
`registry/inputs.ts`). They derive argument keys from handler reads and are
independent of fidelity, so the tool schema does not change with the level.
Observation alerts/opportunities carry `enablingTool`/`tool` hints, so the
agent sees the remedy before acting. `get_observation` itself is read-only
and available in every phase (`phase: '*'`).

## What works

- The observation builder is strictly canonical-state derived; fidelity is
  applied only at the prompt/tool presentation boundary.
- `stateHash` and `navBasis` are attached to the observation and are
  unaffected by fidelity.
- The tool surface exposes enabling tools and does not vary with fidelity.

## What is broken or missing

- At `missing`, dependent slices (`weather`, `diversified`, `v6`,
  `poultryNextActions`, `speciesChoreView`, `welfareCertification`,
  `settlementBasis`) are not rebuilt from the kept field/herd ids (H2).
- At `noisy`, `get_observation` and individual read tools apply different
  noise transforms to the same value (H1); this is a presentation inconsistency
  introduced after the canonical build, not a state bug.

## Fix

- Filter dependent slices by the kept `fieldIds`/`herdIds` inside
  `applyObservability`, and filter alerts referencing omitted records (H2).
- Use one shared noisy transform for both the observation and read-tool
  projections (H1).

## Evidence / status

- Anchors: `src/farmbench/engine/observe.ts#buildObservation`,
  `src/farmbench/engine/observe.ts#cachedObservation`,
  `src/farmbench/tools/registry/observe.ts#observeToolEntries`,
  `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **Status: PASS for canonical separation; FAIL for presentation consistency
  (H1, H2).**
