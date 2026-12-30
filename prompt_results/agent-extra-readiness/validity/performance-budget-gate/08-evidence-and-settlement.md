# 08 — Evidence and settlement

## Scope

Does a budget breach block publication, or only produce an advisory profile?

## Answer by path

| Path | Budget breach (`performance.pass=false`) | Baseline p95 breach (`performanceParity.pass=false`) | Calibration breach |
|---|---|---|---|
| `validity:gates -- --profile` | budget suite not run | `pass:false`, exit 1 (strict gate) | not run |
| `validity:gates -- --self-check` | `pass:false` reported in `performance` | `performanceParity.pass:false` in `harnessPass` | via V8 |
| `validity:gates -- --collect` | **`publishable:false`, exit 1** (`validity-gates.ts:708–712`) | **`publishable:false`, exit 1** | via V8 / collection |
| `scripts/release.ts` | **blocks at `validity-gates` step** + `collection.publishable` check | same | blocks at `calibration-report` (currently throws) |
| `farmbench publish` / `evaluatePublicationGate` | **not consulted** | **not consulted** | V8 gate **blocks** |
| Public farmer tool surface | not visible | not visible | not visible |

## What "settlement" does and does not do

- A budget breach **does** settle the collection decision: `runCollection`
  returns `publishable:false` and exit code 1, and the release wrapper refuses
  to write `dist/release.json` when `collection.publishable !== true`
  (`scripts/release.ts:470–478`).
- A budget or baseline breach does **not** appear as a named failing gate or in
  the `blockedBy` reason; the release only names `validity-gates` or
  `release-evidence`. There is no `performance` field on `PublicationGateResult`
  and no `blockedBy: "performance"`.
- `farmbench publish` alone is not protected: `evaluatePublicationGate` never
  runs or reads performance, so `allowed` can be `true` despite a failing
  performance suite.
- The documentation's statement that the tick measurement is "a bench read, not
  a gate" (`lat.md/validity.md:41`) is no longer accurate for the `--collect`
  path.

## Breach surface quality

- Budget failures are reported as strings such as `tick: 3505ms > 50ms` in
  `runPerformanceSuite().failures` and in the collection JSON's `performance.failures`.
- Baseline failures are reported in `performanceParity.failures`
  (e.g. `scoring_full: p95 751ms > 750ms`).
- Both are observable in the JSON artifact, but neither blocks `farmbench publish`
  directly and neither is a V-numbered gate. The correct fix is to lift these
  checks into the publication gate (or have `evaluatePublicationGate` consume
  the collection artifact's `performance.pass` and `performanceParity.pass`).

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **gates the release wrapper through `--collect`; does not gate the
  publication CLI; fails to surface as a named gate.**
