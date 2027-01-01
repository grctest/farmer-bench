# 2. Season report

## Contract
`buildSeasonReport` carries `NO_ACTION_POLICY`, non-scoring NAV audits, `leastLoss`, and refuses attempts from mixed seasons (`lat.md/season-workflows.md#Reports`).

## Evidence
- Code: `src/farmbench/season/reports.ts#buildSeasonReport` throws on >1 `seasonId`, emits `noActionPolicy: NO_ACTION_POLICY`, `navAudits` from `manifestsToResultRecords(...).map(buildRunNavAudit)`, and `leastLoss`.
- Probe: `report.policy: passive_completed`.
- Probe: `report.leastLoss: {"attempts":2,"minimumRankedSamples":5,"smallSample":true,"bestLossCents":28196,...}`.
- Probe: `report.costs: [{"model":"alpha","cost":null},...]` (null without a rate).

## What works
- Mixed-season refusal, no-action policy, NAV audits and least-loss ordering are live.
- When no attempt is rankable the ranked leaderboard is `null` while the audit board still renders.

## Gaps
- None observed on the exercised path.

## Fix
- None.

