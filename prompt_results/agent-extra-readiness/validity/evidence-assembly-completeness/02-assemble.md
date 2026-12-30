# 02 — Assemble

Call `buildValidityEvidence` with a partial input; are absent sections left absent rather than defaulted?

## What works (`runtime-probed`)

`src/farmbench/validity/evidence.ts#buildValidityEvidence` (line 119) builds only supplied sections. Probe:

```
buildValidityEvidence({ outcomes: [{ runId: 'seed-1', status: 'completed' }] })
  -> PARTIAL_KEYS [ "v2" ]
  -> PARTIAL_MISSING_MANDATORY [ "V1","V2","V3","V4","V5","V6","V7","V8","V9","V13" ]
```

Absent sections are not defaulted. The builder never runs the model or mutates an archive.

## Input normalization (`source-verified` + `runtime-probed`)

- `src/farmbench/validity/evidence.ts#normalizeEvidenceInput` (line 305) accepts either flat inputs or a nested `evidence` object with `v1`–`v13` (and `nightly`/`disclosure`) sections and folds them into the flat shape. It throws when a `vN` section is not an object.
- Probe: `normalizeEvidenceInput({ v12: {...} })` -> `["disclosure"]`; `normalizeEvidenceInput({ nightly: {...} })` -> `["nightly"]`. The publication path can therefore assemble V11/V12 from a flat or `v12` input.
- The collection script has a separate normalizer: `scripts/validity-gates.ts#normalizeEvidenceBase` (lines 449–497). Its `inputKeys` and `sectionIds` lists stop at `v10`; `v11`, `v12`, `v13`, `nightly`, `disclosure` and all non-listed fields are rejected with `TypeError("unsupported key in --base evidence: ...")`. Probe `--base {"v12":{}}` -> `Unable to read base validity evidence: unsupported key in --base evidence: v12`.

## Gaps

1. **A partial V1 is silently dropped.** `buildValidityEvidence` only emits `v1` when *both* `committedSeedSetHash` and `models` are defined (`evidence.ts:121-135`). Probe: `buildValidityEvidence({ committedSeedSetHash: 'abc' })` returns no sections. An operator supplying half the V1 fields gets no warning; the gate later says "required evidence was not supplied".
2. **Unknown keys are ignored on the publish path but rejected on the collect path.** `normalizeEvidenceInput` silently drops unrecognised top-level keys (`evidence.ts:335-392`), while `normalizeEvidenceBase` throws. The two evidence entry points do not share a schema.
3. **No schema documentation for `--base`.** `lat.md` and the script usage mention `--base <evidence.json>` but never state the accepted keys, the required `dist/validity-evidence-input.json` path, or the v1–v10 limitation.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: works for omission and nested/flat normalization; validation is inconsistent and partial sections vanish silently.
