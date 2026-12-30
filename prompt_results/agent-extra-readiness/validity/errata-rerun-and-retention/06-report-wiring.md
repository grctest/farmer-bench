# 6. Report wiring

## What the code does

- `src/farmbench/season/reports.ts#buildSeasonLeaderboard` (line 243) filters
  attempts with `isRankable` and calls `assertNoAdapterDrift(ranked)` (line 263)
  unless `includeExcluded: true`. It does **not** call `detectAdapterDrift`,
  `requiresRerunForRuleChange`, or any errata/retention helper.
- `src/farmbench/season/reports.ts#buildSeasonReport` (line 319) calls
  `buildSeasonLeaderboard` for the official and audit boards.
- `src/farmbench/season/reports.ts#writeSeasonReport` (line 628) calls
  `assertReplacementEvidence(options.attempts)` (line 641), which calls
  `assertReplacementChain` on every replacement. It does **not** consult
  rule-change rerun or `ERRATA_REGISTER`, and it does not call
  `detectAdapterDrift`.

## What fails at runtime

The fixed-seed season cannot reach `writeSeasonReport`: `buildSeasonReport`
throws while converting manifests to result records:

```
Invalid run result record: /score/opening must NOT have additional properties;
/score/terminal must NOT have additional properties; ...
```

The offending fields are `fieldTileNavCents` and `npcCapacityAdjustmentCents`,
present on every live NAV breakdown but absent from `NavBreakdownSchema`
(`src/farmbench/runner/results.ts:94`). Confirmed by comparing the probe's
manifest keys against the schema field list:

```
extra in live: ['fieldTileNavCents', 'npcCapacityAdjustmentCents']
missing in live: []
```

## Coverage summary

| Rule | Consulted by report? | Evidence |
|---|---|---|
| Adapter drift | Yes, via `assertNoAdapterDrift` | reports.ts:300 |
| Rule-change rerun | **No** | no caller in `season/` |
| Replacement-only retention | Yes, via `writeSeasonReport` | reports.ts:641 |
| Errata register | **No** | `ERRATA_REGISTER` only in `capabilities.ts` |

## Status

- Evidence class: `runtime-probed` (`--seed 1`, 365 days) + `source-verified`.
- Outcome: report wiring incomplete and blocked end-to-end by F1.
