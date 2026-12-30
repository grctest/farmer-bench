# 3. Rule-change rerun

## What works

`src/farmbench/validity/errata.ts#requiresRerunForRuleChange` returns true for
any non-empty `changedRules`; `src/farmbench/validity/errata.ts#evaluateRuleChangeRerun`
requires every declared manifest to carry the current `engineBuildHash` (and,
when declared, the committed `rulesHash`), and `pass` is `false` when the
manifest list is empty or any manifest is stale.

Live caller chain:

- `requiresRerunForRuleChange` ← `evaluateRuleChangeRerun` (errata.ts:80) ←
  `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (line 189).
- `requiresRerunForRuleChange` ← `errataGateEvidence` (errata.ts:209) ←
  `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport` (line
  351) — **advisory only**, does not enter `pass`.
- `scripts/release.ts#evaluateRuleChangeRerun` (line 107) is a thin re-export
  of the validity function, called by `runReleaseWorkflow` (line 277).

## Runtime probe

```
requiresRerun_empty false
requiresRerun_rules true
policy_requiresRerunForRuleChange true
policy_overwrite false
rerun_stale {"required":true,"fresh":[],"stale":[{"runId":"old-1",...}],"pass":false}
rerun_fresh {"required":true,...,"pass":true}
rerun_none {"required":true,"fresh":[],"stale":[],"pass":false}
```

`farmbench publish` probe with an empty evidence file plus
`--changed-rules rulesHash --rerun-evidence /tmp/probe_rerun.json`:

```
publish_gate_rerun {"allowed":false,
  "rerun":{"required":true,
           "fresh":[],
           "stale":[{"runId":"old-1","seed":"1","rulesHash":"rules-a","engineBuildHash":"build-a"}],
           "pass":false},
  "reason":"gates failed: V1,V2,V3,V4,V5,V6,V7,V8,V9,V13,V10,V11"}
```

The gate attaches the rerun decision, but this probe cannot prove a full
publish would otherwise pass; source shows `!rerunFailed` is one of the AND terms
in `allowed` (publish-gate.ts:203).

## What is broken or missing

1. **Season CLI does not accept or thread rerun evidence.**
   `src/farmbench/season/cli.ts#runSeasonCli` has no `--changed-rules` /
   `--rerun-evidence` handling and does not call `evaluateRuleChangeRerun`.
   `src/farmbench/season/reports.ts#writeSeasonReport` never consults it either.
   So a rule change is only caught by `farmbench publish` (if the operator knows
   the flags) and by the release wrapper.
2. **The publish flags are undocumented.** `farmbench --help`
   (`src/farmbench/cli.ts:49`) and `lat.md/cli-commands.md` list `--profile`,
   `--attempts`, `--board`, `--archive-dir`, `--season-seed`, `--collect-harness`
   but not `--changed-rules` or `--rerun-evidence`, even though
   `publish-gate.ts#positionalPath` recognises them.
3. **`ERRATA_REGISTER.requiresRerun` is advisory.** It is only reached through
   `errataGateEvidence` → `capabilityEnforcementReport`, and
   `lat.md/validity.md#Authority evidence` confirms it never affects `pass`.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: decision function correct; enforcement is partial and undiscoverable.
