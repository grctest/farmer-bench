# Stage 7 - Publication wiring

## Does any release path refuse stale evidence after a rule change or a bad replacement?

**Rule change: yes in the release wrapper only. Bad replacement: yes in the
report writer when attempts are supplied (source-verified).**

- Rule-change rerun: `runReleaseWorkflow` blocks with
  `blockedBy = 'rule-change-rerun'` unless a fresh, engine-matching manifest
  exists (release.ts:269-288). `farmbench publish` and the season report do not
  consult it.
- Errata: the register has no consumer in settlement
  (`lat.md/validity-evidence.md#Errata and retention`); `errataGateEvidence`
  is advisory on V9.
- Bad replacement: `writeSeasonReport` throws via `assertReplacementEvidence`
  when `{attempts}` is passed; `assertSeasonCloseable` requires a same-seed
  replacement for a harness error at season close.
- Drift: `buildSeasonLeaderboard` throws on the adapter identity subset.

## What the agent sees

`dist/release.json` records `ruleChangeRerun: {required, freshRunIds,
staleRunIds}` (release.ts:493) and `blockedBy`, so the rerun decision is
auditable after the fact. There is no equivalent for the errata register.
