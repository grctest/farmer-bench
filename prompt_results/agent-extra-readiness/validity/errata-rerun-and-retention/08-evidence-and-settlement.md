# 8. Evidence and settlement

## Is stale evidence rejected?

| Evidence rule | Live? | Where | Result |
|---|---|---|---|
| Adapter drift requires a new entry | Yes | `assertSameAdapterEntry` (V12, conditional); `assertNoAdapterDrift` (report) | probe: throws / counts as drift |
| Rule change requires fresh runs | Partial | `evaluatePublicationGate` only when rerun flags passed; `runReleaseWorkflow` pre-check | stale manifest ⇒ `pass:false` |
| Replacement-only retention | Yes | `writeSeasonReport` → `assertReplacementEvidence` → `assertReplacementChain`; `orchestrateSeason` → `replaceHarnessFailedAttempt` | `provider_failure` replacement throws |
| Errata register `requiresRerun` | Advisory | `capabilityEnforcementReport.errataGateEvidence` | does not affect `pass` |

## Settlement conclusion

The individual policy helpers behave as documented under direct probes. The
settlement of a real season's evidence, however, is blocked before publication:
on a fixed-seed 365-day season the manifest is written but
`buildSeasonReport` throws because `validateRunResultRecord` rejects the live
score breakdown (`fieldTileNavCents`, `npcCapacityAdjustmentCents` not in
`NavBreakdownSchema`). Therefore:

- `writeSeasonReport` (and its retention assertions) is never reached on a real
  season;
- no `report.json` or leaderboard is produced;
- the runner cannot complete the season → report → publication loop until the
  schema is fixed.

Additionally, even with the schema fixed, a rule change mid-season would not
block `writeSeasonReport` or the `season` CLI; only an operator running the
undocumented `farmbench publish --changed-rules/--rerun-evidence` flags or the
release wrapper would enforce it.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **blocked** (F1), plus wiring gaps (F2, F3).
