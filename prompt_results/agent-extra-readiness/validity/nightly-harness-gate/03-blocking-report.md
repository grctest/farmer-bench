# Stage 3 - Blocking report

`runNightlyHarness` returns a `BlockingReport` (`src/farmbench/validity/nightly-harness.ts:41-58`) and `runNightly` prints it inside a `kind: 'nightly_gate'` envelope (`scripts/validity-gates.ts:258-271`).

## What the loop expects

A blocked report must be reviewable: the failure groups, the exploit violations, the driver samples, the seed-set hash, and the artifact hash must be visible and must be able to change a decision (`lat.md/validity.md:13-17`; prompt stage 3).

## What works

The `BlockingReport` carries:

| Field | Source | Meaning |
| --- | --- | --- |
| `examples` | `nightly-harness.ts:345` | requested/executed randomized count |
| `exampleFailures` | `:346` via `runRandomizedExamples` | invariant failures with sample/check/detail |
| `driverSamples` | `:347` | per driver/seed `{deterministic, inBand, navCents}` |
| `exploitSamples` | `:348` | per seed `{marginHeld, violations}` |
| `metamorphicFailures` | `:349` via `runMetamorphicSuite` | failed relation ids |
| `endToEndFailures` | `:350` via `checkEndToEndExample` | determinism, score reconciliation and snapshot hash |
| `blocked` | `:335-343` | aggregate verdict |
| `driversSampled` | `:352` | sorted driver ids actually run |
| `horizonsSampled` | `:353` | `[days]` |
| `yearDriversIncluded` | `:354` | always false on every live path |
| `seedSetHash` | `:355` | `canonicalHash({seeds, exploitSeeds})` - driver + exploit seeds only |

The printed envelope carries `kind`, the scope block (`masterSeed`, `examples`, `driverSampleCount`, `requireMinimums`, `seedSetHash`, `driversSampled`, `horizonsSampled`, `yearDriversIncluded`), `blocked`, `reportHash`, optional `artifactCheck`, `exampleFailures` (first 20), `metamorphicFailures`, flattened `exploitViolations`, `driverSamples` and the full `artifact` (`scripts/validity-gates.ts:209-271`). The artifact contains the complete report, so nothing is lost from disk output.

## What is broken or missing

- **F-09 (Medium) - the top-level JSON drops two failure groups.** `endToEndFailures` is never surfaced at the top level, and per-sample `marginHeld` is discarded in favour of a flattened `exploitViolations` list (`scripts/validity-gates.ts:264-269`). A reviewer reading only the envelope cannot see an end-to-end failure or which exploit seed failed without parsing `artifact.report`. `exampleFailures` is also truncated to 20 with no count of the remainder.
- **F-02 (High) - the seed-set hash is not consumed by V11.** `nightlyEvidenceFrom` (`nightly-harness.ts:384-411`) reduces the report to `{blocked, baselinePass, examples, driverSamples}`; `ValidityEvidence['nightly']` (`gates.ts:285-290`) has no `seedSetHash` or `reportHash`; `evaluateNightly` (`gates.ts:644-668`) compares only those four fields against the recomputed evidence. A changed driver seed set that still passes every check is therefore invisible to the gate. `driverSamples` is also the count of unique *seeds*, not the number of driver samples (20 on a default run), so the V11 evidence text understates what ran.
- `baselinePass` in the same shape is computed by `collectVerifiedNightlyEvidence` from the report itself (`evidence.ts:277-292`), so it carries no information beyond `!blocked` (see stage 6).

## How to fix

1. Add `reportHash` and `seedSetHash` to `ValidityEvidence['nightly']` (`gates.ts:285-290`) and compare them in `evaluateNightly` against the verifier's recomputation; also compare `driversSampled` and `horizonsSampled` so a shrunken scope cannot pass.
2. Include `endToEndFailures`, `exploitSamples` (with `marginHeld`) and `exampleFailureCount` in the `runNightly` envelope (`scripts/validity-gates.ts:258-271`).
3. Rename or re-document `driverSamples` as `driverSeeds` in the V11 evidence to avoid the count ambiguity.
