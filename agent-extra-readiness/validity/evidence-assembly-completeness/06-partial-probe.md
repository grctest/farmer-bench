# Stage 6 — Partial-probe

## Scenario

Persona step: run `scripts/validity-gates.ts --collect` with a base that omits V1–V5/V8, then try to publish; check that the bundle is rejected and that the missing gate ids are visible.

## Command and result

```
cd /var/tmp/fb-audit
bun scripts/validity-gates.ts --collect --base /tmp/opencode/base-partial.json --pretty
# base-partial.json = { "note": "operator-supplied partial base: V1-V5 and V8 deliberately omitted" }
# EXIT 1
```
Output (P1):
```
{
  "kind": "validity_evidence_collection",
  "evidence": { ...V6,V7,V9 only... },
  "report": {
    "publishable": false,
    "results": [
      {"id":"V1","pass":false,"evidence":"required evidence was not supplied"},
      {"id":"V2","pass":false,"evidence":"required evidence was not supplied"},
      {"id":"V3","pass":false,"evidence":"required evidence was not supplied"},
      {"id":"V4","pass":false,"evidence":"required evidence was not supplied"},
      {"id":"V5","pass":false,"evidence":"required evidence was not supplied"},
      {"id":"V6","pass":true, "evidence":"passed=27/27; confirmedScoreBreaking=0"},
      {"id":"V7","pass":true, "evidence":"strategies=23; seeds=4; obviousRiskFreeDominant=false"},
      {"id":"V8","pass":false,"evidence":"required evidence was not supplied"},
      {"id":"V9","pass":true, "evidence":"declaredToolsOnly=true; forbidden=none; secrets=none"}
    ]
  },
  "missing": ["V1","V2","V3","V4","V5","V8"]
}
```
The same result occurs with no `--base` at all (P0). `scripts/validity-gates.ts#main` (lines 79-81) dispatches `--collect` to `runCollection`; `runCollection` returns `report.publishable ? 0 : 1` (line 309).

## What works

- The `--collect` exit code is nonzero for an incomplete bundle.
- The `missing` array names the exact gate ids that failed.
- `--out` writes the assembled evidence JSON (validity-gates.ts:303-306) for later use.

## What is broken for an agent

- There is no "publish" step to try: the dispatcher's tool surface has no publish/evidence tool, `cli.ts` has no publish command, and `runReleaseWorkflow` never reads the `--out` artifact. The agent sees a blocking script result that nothing downstream honors.
- The same script can be made to report `publishable: true` by supplying all nine sections plus `collectDeterministicChecks:false` in `--base` (P3, exit 0) — so the probe's "block" is not a property of the release path, only of this invocation.

## Fix

See **F1** and **F2** in [findings-and-fixes.md](findings-and-fixes.md).
