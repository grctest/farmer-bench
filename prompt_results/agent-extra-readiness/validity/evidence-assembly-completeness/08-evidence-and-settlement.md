# Stage 8 — Evidence and settlement

Intent: does an incomplete bundle produce an observable publication block, or is it advisory?

## Evidence matrix

| Path | Observable block | Class |
|---|---|---|
| `validity-gates --collect --base <partial>` | exit 1 + `missing:[V1,V2,V3,V4,V5,V8]`, `publishable:false` | runtime-probed |
| `validity-gates --self-check` | exit 1 via missing evidence in `release.publishable` | runtime-probed |
| `validity-gates <evidence.json>` | exit 1 when any gate fails; evidence read verbatim with no completeness helper | source-verified (`main:91-141`) |
| `scripts/release.ts#runReleaseWorkflow` | step `validity-gates` exits 1 → `blockedBy`, no `dist/release.json` success state | source-verified |

## Settlement
No ledger/NAV mutation is involved; the "settlement" is the publication decision and `dist/release.json` (`scripts/release.ts:117-148`). With an incomplete bundle the release workflow records `exitCode:1` for `validity-gates` and stops; the emitted JSON records only the step exit code, not which sections were missing. The agent must rerun `--collect --pretty` to see `missing`.

## Verdict
An incomplete bundle **does block** when the script is run, so it is not merely advisory at the script boundary. But the two named completeness helpers are not what blocks it, and the release artifact does not carry the missing-section ids. The suspected seam ("a complete bundle that is never required by release") is only partly true: release requires gates to pass but never asks for completeness, and `--self-check` can never produce a complete bundle.

## Fix
Emit `validityEvidenceComplete` and `missingEvidenceSections` in `--self-check`, `--collect` and `dist/release.json`; make release consume an external evidence file instead of auto-only evidence.
