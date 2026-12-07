# Verification - release-publication-seam

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days (shared brief). The prompt's
`--seed 1` probe was not executed. **Runtime: not re-probed** - no dispatcher probe was
authorized; `bun test`, the check chain, a model provider and the lat CLI were not run.

## What was verified

- `RELEASE_COMMANDS` is executed by `runReleaseWorkflow` (`release.ts:118-190`, `:290-301`).
- `runReleaseWorkflow` requires `publishable` before writing `dist/release.json`
  (`release.ts:303-312`, `:460-467`).
- `farmbench publish` routes to `evaluatePublicationGate` (`cli.ts:273-306`).
- `validityReleaseReport` is called on release paths (`validity-gates.ts:144`, `:379`,
  `:665`; `publish-gate.ts:66`).
- `writeSeasonReport` gates only on an optional validity value (`reports.ts:321-330`).
- `season/cli.ts:245-275` supplies neither `validity` nor `release`.
- `collectSeasonEvidence` has no production caller.
- `collectSeasonEvidence` defaults `dominanceSeeds` to 4 (`reports.ts:299`); V7 requires 4
  (`gates.ts:893-897`).

## What was not verified

- No season or release workflow was executed. Conclusions about end-to-end gating are from
  call-graph reading, not runtime observation.

## rg queries used

- `buildSeasonLeaderboard|writeSeasonReport|collectSeasonEvidence|catalogProvenance|SeasonReport`
  over `*.ts`.
- `collectSeasonEvidence|validity:` over `src/farmbench/season`.
- `evaluatePublicationGate|'publish'|case 'publish'|publish:` over `src/farmbench`.
- `requireExecuted|dominanceSeeds|dominance-seeds` over `*.ts`.
- `hashCatalogProvenance|\.provenance\b|provenance` over `scripts/release.ts`.

## Evidence summary

| Claim | Evidence class |
|---|---|
| Release workflow is gated | source-verified (`release.ts:294-312`) |
| Season report writer is ungated in production | source-verified (`season/cli.ts:275`) |
| Season evidence collector is unwired | source-verified (callers = tests) |
| Dominance default is 4 | source-verified (`reports.ts:299`) |
| Publish CLI emits no artifact | source-verified (`cli.ts:287-299`) |
