# 06 — Boolean-only probe: does numeric drift with a consistent flag pass?

The prompt suspected a seam where the drift check might compare only the recorded `profitable` boolean. This probe directly tests that seam.

## Probe

`probes/probe-boolean-only.seed1.ts` builds a mirror workspace (symlinked `src/` and `node_modules/`, copied `scripts/check-reference-year.ts` and `scripts/reference-year-common.ts`), writes a mutated copy of the committed artifact, and runs the real check comparison block from `scripts/check-reference-year.ts` with the expected (fresh) attempts taken from the unmutated committed artifact. Only the numeric fields are mutated; `profitable: false`, `finalHash` and `outcome` stay unchanged and consistent:

| Field (seed 1) | committed | mutated |
|---|---|---|
| `openingNavCents` | 35110638 | 35110638 |
| `terminalNavCents` | 12064668 | **12064669** |
| `profitCents` | -23045970 | **-23045969** |
| `harvestedCropLots` | 0 | **7** |
| `profitable` | false | false |
| `finalHash` | unchanged | unchanged |
| `outcome` | completed | completed |

Observed output (`probes/probe-boolean-only.seed1.out`):

```
exitCode: 1
Reference year drift detected:
  - terminalNavCents drift for seed 1: 12064669 != 12064668
  - profitCents drift for seed 1: -23045969 != -23045970
  - harvestedCropLots drift for seed 1: 7 != 0
verdict: failed (numeric drift caught)
```

## Verdict

**The suspected boolean-only seam does not exist in `scripts/check-reference-year.ts`.** Numerical fields are compared honestly and individually, and a numeric-only mismatch fails the check even when `profitable` is internally consistent.

The mirror probe replaces the expensive driver recompute with a literal expected attempt and stops before the long scenario/lens loops; the comparison code under test (lines 180–227 of the current `scripts/check-reference-year.ts`) is copied verbatim. The independent driver recompute is covered by `probes/probe-recompute.seed1.ts` and the real `reference:check` run.

## Secondary observation

`src/farmbench/validity/reference-artifact.ts#referencePolicyEvidenceFromArtifact` also checks `terminal - opening === profit` and `attempt['profitable'] === profit > 0` before V5 can pass, so a self-inconsistent artifact is rejected by V5 as well. A self-consistent but driver-divergent artifact is only caught by `check-reference-year.ts`.

