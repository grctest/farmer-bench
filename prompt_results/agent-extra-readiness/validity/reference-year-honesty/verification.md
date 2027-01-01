# Verification

Probe sources and raw outputs live in `probes/`. All probes use fixed seed `1` and never invoke a model provider.

## Environment

- Repository: `/workspace/farmer-bench`
- Runtime: Bun 1.5.0
- Audit: 2026-12-29 (UTC); implementation pass: 2027-01-01 (UTC)
- The audit modified no source; the implementation pass touched only the files listed below.

## Probes executed

| Probe | Purpose | Output | Result |
|---|---|---|---|
| `probe-orientation.seed1.ts` | Enumerate artifact fields; test parser validation | `probe-orientation.seed1.out` | all fields present; duplicate seed / bad seal / missing `finalHash` rejected |
| `probe-recompute.seed1.ts` | Re-run seed 1 through the scripted dispatcher and diff the committed attempt | `probe-recompute.seed1.out` | **mismatch** — NAV/profit/finalHash drift |
| `probe-drift-check.seed1.ts` | Run verbatim `check-reference-year` comparison against the fresh recompute | `probe-drift-check.seed1.out` | exit 1, drift detected |
| `probe-v5-gate.seed1.ts` | Evaluate V5 with `ReferencePolicyEvidence` recomputed from artifact and tampered variants | `probe-v5-gate.seed1.out` | match passes; numeric/lots mismatch, missing verifier and missing section fail |
| `probe-profitability-floor.seed1.ts` | Exercise `profitabilityFloorProblems` across honest/dishonest profit cases | `probe-profitability-floor.seed1.out` | no minimum-profit rejection; flag-only enforcement |
| `probe-wiring.seed1.ts` | Enumerate `RELEASE_COMMANDS`, production verifiers, and public tool schemas | `probe-wiring.seed1.out` | reference-check is a release step; no publish tool; V5 verifier present |
| `probe-boolean-only.seed1.ts` | Run the real drift comparison against numeric-only drift with consistent `profitable` | `probe-boolean-only.seed1.out` | exit 1; NAV/profit/lots drift reported |
| `reference:check --seeds 1 --lenses 1` | Real partial drift check on the committed artifact | see 04/08 | full script run exceeds ~1 h on the 1 m grid; drift confirmed by the verbatim comparison probe |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live callers |
|---|---|---|---|---|
| `src/farmbench/validity/gates.ts#ReferencePolicyEvidence` | yes | yes | yes | `production-verifiers.ts:184`, `evidence.ts:146`, `gates.ts:1049` |
| `scripts/reference-year-common.ts#computeReferenceAttempts` | yes | yes | yes | `scripts/reference-year.ts:28`, `scripts/check-reference-year.ts:119` |
| `scripts/reference-year-common.ts#readReferenceArtifact` | yes | yes | yes | `scripts/check-reference-year.ts:116` |
| `scripts/check-reference-year.ts` | yes | n/a (script) | n/a | `scripts/release.ts:188` |
| `src/farmbench/validity/reference-artifact.ts#referencePolicyEvidenceFromArtifact` | yes | yes | yes | `production-verifiers.ts:142` |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/validity-evidence.md#Baselines` | yes |
| `lat.md/validity.md#Publication gates` | yes |
| `lat.md/scripts-and-tooling.md#Calibration and release` | yes |
| `lat.md/scripts-and-tooling.md#Reference-year partial checks` | yes |

## Evidence-class legend

- `source-verified`: traced to a file/symbol with a live caller chain.
- `runtime-probed`: observed from a fixed-seed probe or script execution recorded under `probes/`.

## Notes on runtime

- The full 365-day scripted year drives the real dispatcher on the 1 m raster grid and is slow (minutes per seed). The boolean-only probe therefore runs the verbatim attempt-comparison block of `scripts/check-reference-year.ts` with a literal expected attempt and omits the long scenario/lens loops; driver recomputation itself is covered by `probe-recompute.seed1.ts` and the real partial check.


## Implementation pass — 2027-01-01 (UTC)

Narrow checks only. No 365-day sweep, no full test suite, no repo-wide `tsc`, and no artifact regeneration were run.

| Command | Result |
|---|---|
| `bun test tests/unit/validity/reference-artifact-seal.test.ts tests/unit/validity/reference-attestation.test.ts tests/unit/validity/reference-prose.test.ts` | **28 pass, 0 fail** (113 expects, 5.5 s) |
| `bunx biome check scripts/reference-year-common.ts scripts/check-reference-year.ts tests/unit/validity/reference-prose.test.ts tests/unit/validity/reference-artifact-seal.test.ts tests/unit/validity/reference-attestation.test.ts src/farmbench/validity/reference-artifact.ts src/farmbench/validity/reference-sample.ts src/farmbench/tools/registry/observe.ts scripts/validity-gates.ts` | clean — `Checked 9 files. No fixes applied.` |
| `bun build scripts/check-reference-year.ts --target=bun --outdir=/tmp/ryh-build` | exit 0 (transpile/import sanity for the script; repo-wide `tsc` deliberately not run) |
| `bun prompt_results/agent-extra-readiness/validity/reference-year-honesty/probes/probe-artifact-header.ts` | exit 0 → `probes/probe-artifact-header.out` |

### Static artifact header probe output (`probes/probe-artifact-header.out`)

```json
{
  "artifactRuleset": "standard",
  "artifactDifficulty": null,
  "shippedRuleset": "realism_v1",
  "shippedDifficulty": "standard",
  "status": { "present": true, "sealed": false, "sealedValid": false, "attempts": 3, "profitable": false, "harvestedCropLots": 0 },
  "problems": [
    "artifact ruleset standard != current realism_v1",
    "artifact difficulty undefined != current standard",
    "artifact is unsealed (no artifactHash); regenerate with `bun run reference:year`"
  ]
}
```

### New regression tests

- `tests/unit/validity/reference-prose.test.ts` — `reference-year artifact header drift`: sealed+matching header reports no problems; a tampered sealed body fails on the seal; the committed (unregenerated) artifact fails closed as unsealed, `ruleset standard != realism_v1` and `difficulty undefined != standard`.
- `tests/unit/validity/reference-artifact-seal.test.ts` — seal status (`absent → unsealed/invalid`, matching → valid, tampered → invalid), V5 evidence fails closed while the committed artifact is unsealed, and `referenceYearStatus()` orients the agent surface.
- `tests/unit/validity/reference-attestation.test.ts` — field-by-field gate including the dedicated `harvestedCropLots` fixture and the lens-pair comparisons.

### Notes

- `docs/reference/scripted-year-baseline.json` was not modified; regenerating it needs `bun run reference:year` (365-day run, prohibited here). F0 stays BLOCKED.
- Pre-existing, out-of-scope failure observed while sampling related suites (not touched, not caused by this pass): `tests/unit/tools/registry-inventory.test.ts` "the agent tool set is exactly the canonical union" (pinned tool list lags 17 tools added by other work). The `gridEvidenceSummary` fixture in `reference-prose.test.ts` had the same stale-expectation problem and was refreshed here (`notices: []`, plus the new `lodDegraded`/`lodWarning`/`strips` fields) because `gridEvidenceSummary` now reads `state.notices`.
