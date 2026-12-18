# 03 - Config in provenance

Prompt criteria 3-5: every behaviour-affecting flag is reflected in the run
manifest or a forced separate comparison row, two differently configured runs
cannot land on the same ranked board, and replay uses the pin.

## What is bound

- `engine/run-config.ts#applyRunConfigToState` writes the resolved
  `RunConfigState` into `state.runConfig` (466). It is part of `FarmState`, so
  `canonicalHash(state)` - and therefore the manifest's `stateHash` - binds every
  flag transitively.
- `season/attempt.ts#buildAttemptProvenance` (367-425) sets
  `rulesHash: canonicalHash(input.runConfig ?? {})` (380), so every
  `runConfig` flag enters provenance through `rulesHash`.
- `runner/results.ts#buildResultProvenance` (574-604) now passes
  `rulesetId`, `livestockDetail` and `spatialCellM` through from the caller,
  falling back to engine defaults (`realism_v1`, `resolveLivestockDetail()`,
  `SPATIAL_DEFAULTS.cellM`). `attempt.ts` feeds them from `state.runConfig`
  (415-423). The previously reported hardcoded `'cohort'` is resolved.
- `validity/bundles.ts#detectAdapterDrift` (86-116) flags a new entry when
  `rulesHash`, `catalogHash`, `scoringHash`, `engineBuildHash`, model settings,
  provider or model change; `results.ts#adapterConfigDigest` (724-738) hashes
  the same core fields.
- `results.ts#resultProvenanceIdentityKey` (1148-1158) requires one
  `rulesHash`/`catalogHash`/`scoringHash`/`engineBuildHash`/`seasonCommitment`
  per board (`buildLeaderboard`, 1160-1210).
- Replay uses the pinned catalog (see 02).

## What is not bound

`stance` and `inspectionProbability` are recorded in provenance but are not in
`adapterConfigDigest`, not compared by `detectAdapterDrift`, and not part of the
board identity key. The same is true of the optional provenance knobs
`difficulty`, `observability`, `perturbation`, `rulesetId`, `livestockDetail` and
`spatialCellM` - the last three are harmless on the attempt path because they
are also inside `rulesHash`, but stance and inspection are not in `runConfig`.
The attempt resume identity has the same blind spot:
`season/attempt.ts#attemptRunConfigIdentity` (84-109) resolves config from only
difficulty and observability, and `season/orchestration.ts#RUN_CONFIG_IDENTITY_FIELDS`
(56-65) compares horizon, difficulty, observability, perturbation, rulesHash,
catalogHash and scoringHash - no stance or inspection. A resumed season with a
changed stance or inspection probability can therefore reuse a terminal attempt
recorded under a different configuration.

`validity/disclosure.ts#evaluateDisclosureGate` (177-201) calls
`assertSameAdapterEntry(official, candidate)` when adapter evidence is supplied,
so the V12 disclosure gate inherits this blind spot.

## Runtime probe (`/tmp/opencode/probe56.ts`)

| Check | Result |
|---|---|
| provenance records passed `realism_v1` / `individual` / `1` | yes |
| two provenances differing only in stance and inspection probability | provenance JSON differs |
| `detectAdapterDrift(...).requiresNewEntry` for that pair | **false** |
| `adapterConfigDigest` for that pair | **equal** |
| `detectAdapterDrift` for differing `rulesHash` | true |
| state hash and runConfig differ for difficulty standard vs hard | both true |

## Config override precedence

`facade.ts#CreateRunOptions.runConfig` is documented as "Full resolved config
override; explicit selection fields win" (99), but `mergeRunConfig` (231-252)
spreads the override after the resolved base, so for fields other than
`difficulty`, `observability` and `shockFrequencyMultiplier` the override wins.
The override is not re-resolved through `resolveRunConfig`; the invariant hub
rejects some values (`rulesetId` must be `realism_v1`, `cellM` in 1/5/10,
livestock detail known; `invariants-advanced-systems.ts` 504-530) but accepts
`cellM: 5` or `herd` detail even though the default mode forces 1 m and
`individual`.
