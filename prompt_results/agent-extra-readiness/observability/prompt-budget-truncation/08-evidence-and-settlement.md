# 8. Evidence and settlement — transcript.json audit trail

**Verdict: FAIL**

## Evidence

- `src/farmbench/providers/prompt.ts:648-661` — `window.trimmedSections` exists on the build result.
- `src/farmbench/providers/session.ts:63-104` — `TranscriptEntry` has no `trimmedSections`; `session.ts:550-572` only records `promptChars` on overflow.
- No runtime `--seed 1` transcript artifact was captured (bun unavailable).

## What works

- Prompt fingerprints and `promptChars` are recorded, so a cut can be inferred indirectly by comparing lengths.

## What is broken or missing for an AI agent

- The exact cut set is not in the artifact (PB-01); the audit cannot prove from `transcript.json` which sections the agent lost.

## Fix

- Apply PB-01 and replicate the report/timeline tooling check in a bun-enabled environment.

