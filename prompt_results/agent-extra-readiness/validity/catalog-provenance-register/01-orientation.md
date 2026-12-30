# 01 — Orientation

## Scope

Read the register and hashing docs and check whether the agent can see which constants require a source or provisional tag before acting.

## Documentation contract

- `lat.md/catalog-domains.md#Registers and realism data` says `PROVISIONAL_REGISTER` tags uncalibrated values, `assertProvisionalCoverage` enforces coverage, `SOURCE_REGISTER` cites sources and `assertSourceRegister` validates rows, and `assertSourceProvenanceEvidence` throws for required constants without evidence.
- The same section says `get_observation` appends `provenanceGapReport` "only when `includeProvenanceGapReport` is true in the tool arguments or invoke context".
- `lat.md/provenance-integrity.md#Cross-linking` says catalog provenance is "reported as advisory evidence" with `catalogProvenanceRegister()` and `evidenceStatusReport()`.
- `lat.md/catalog.md#Catalog bundle` says `hashCatalogBundle` hashes the catalog tables into one content hash and that bundle hashing pins the exact data every run started from.

## What the agent actually sees (seed 1)

`get_validity_status` is exposed (read-only) and returns `catalogProvenance` counts only:

```json
{ "total": 103, "sourced": 17, "decision": 2, "provisional": 84, "untagged": 0 }
```

`get_observation` returns `evidenceStatusSummary` (source-register status counts: 80 provisional, 17 operator-supplied, 0 sourced, 0 verified) and does **not** include `catalogProvenance` or the gap report. `get_observation({ includeProvenanceGapReport: true })` returns `VALIDATION_ERROR: must NOT have additional properties`.

Source: `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/registry.ts#fallbackInputSchema`.

## What works

- The agent can see aggregate register state (`catalogProvenance.counts`) and source-status counts (`evidenceStatusSummary`) at any phase.
- The live register is enumerated correctly: required source coverage 88/88, 103 provisional rows, 0 untagged, 0 uncovered low-confidence rows (`probe-01-orientation.seed1.out`).

## What is broken or missing

1. **`includeProvenanceGapReport` is unreachable through the dispatcher.** `get_observation` has no hand-written `inputSchema`; `fallbackInputSchema` emits a closed schema (`additionalProperties: false`), so the documented argument fails validation. The gap report exists (`provenanceGapReport()`), but the public agent surface cannot request it. Evidence: `probe-01-orientation.seed1.out` (`observationWithGapOptIn.code = VALIDATION_ERROR`), `src/farmbench/tools/registry.ts#fallbackInputSchema`.
2. **The agent cannot see which constants need a tag.** `get_validity_status` publishes only counts, not the `constants` list or `provenanceHash`; `get_observation` publishes status counts but not provisional ids. Evidence: `probe-01-orientation.seed1.out` (`validityStatusExposesConstantList = false`, `validityStatusExposesHashes = false`).
3. **Docs describe the provenance record as advisory-only while the publication gate enforces it.** `CatalogProvenanceRegister.standing` is the literal `'advisory'` (`src/farmbench/validity/catalog-provenance.ts#CatalogProvenanceRegister`), but `evaluatePublicationGate` folds `catalogProvenanceGate` into `allowed` (`src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`). The contract wording should say "gates publication when untagged or stale".

## Fix

- Add `inputSchema: { type: 'object', additionalProperties: false, properties: { includeProvenanceGapReport: { type: 'boolean' } } }` to `get_observation` (or expose the gap report unconditionally in `get_validity_status`).
- Include at least `provisionalGaps` and `uncoveredLowConfidence` in `get_validity_status`, and the `provenanceHash`, so an agent can orient against tags and hashes.
- Change the docs/type wording or the field: either call `standing` `'gate'`/`'enforced'` or make the gate truly advisory. The current label contradicts the live publication gate.

## Evidence

- `probes/probe-01-orientation.seed1.ts` / `.out` (seed 1, dispatcher orientation).
- `probes/probe-06-season-evidence.seed1.ts` / `.out` (counts stable across ticks).
