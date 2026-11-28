# 6. Alias probe

**Verdict: PASS (source-verified; stale premise resolved).**

## Contract / docs

`lat.md/runner-internals.md#Session snapshots and perturbation` — perturbation rewrites only the prompt surface and `translatePerturbedCall` maps calls back before dispatch.

## Evidence

- **source-verified** — `src/farmbench/runner/dispatcher.ts#invokeToolCore` resolves the tool by `findTool(name)` only; unknown names return `UNKNOWN_TOOL` and earn three-strike lock entries.
- **source-verified** — `src/farmbench/runner/perturbation.ts#canonicalToolName` strips `_v2` aliases and `translatePerturbedCall` maps calls back at the provider boundary before the dispatcher; there is no dispatcher-level alias table that could inherit a one-time gate check.

## What works

Alias resolution happens before dispatch; every canonical name then re-enters the Night gate, so an alias cannot bypass it.

## What is broken / missing

The prompt's suspicion that a mutation can slip through under an aliased name is stale (NG-02 resolved). No code defect.

## Fix

Keep alias translation before dispatch and cover it with a Night-phase alias regression test.
