# 9. Disclosure guard

## Contract
`writeSeasonReport` calls `assertPublicArtifactDisclosesNoSeed` before the atomic write (`lat.md/season-workflows.md#Reports`).

## Evidence
- Code: `src/farmbench/season/reports.ts#writeSeasonReport` calls `assertPublicArtifactDisclosesNoSeed(artifact, reportPublicationSeeds(options))` immediately before `writeFileAtomic`.
- `reportPublicationSeeds` excludes base seeds (public commitments) and checks effective replicate seeds for leakage.
- Probe: `writeReport.ok: ok` on a clean report; `writeReport.noAttempts: threw: writeSeasonReport requires the season attempts to valid...`.

## What works
- The guard runs before the atomic write; missing attempt evidence fails closed.
- Validity overrides cannot mask a failing stored validity report.

## Gaps
- `writeSeasonReport` now requires `options.attempts`; older one-argument callers throw (a deliberate fail-closed change, but a compatibility note is not in the docs).
- The disclosure scan checks seeds; it does not scan arbitrary secret material (capability scan covers that elsewhere).

## Fix
- Document the required `attempts` argument in `lat.md/season-workflows.md#Reports`.

