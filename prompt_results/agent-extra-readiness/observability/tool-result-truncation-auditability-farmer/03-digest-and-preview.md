# 3. Digest and preview — auditable bounded result

**Verdict: PASS (runtime-probed)**

## Evidence

- `dispatcher-transcript.ts:206-235` — bounded envelope fields and canonical digest.
- Runtime-probe: `digestMatchesOriginal: true`, `previewLen: 2000`, `previewHasCritical: true`.

## What works

- Digest is recomputable by an operator; preview retains the critical prefix first.

## What is broken or missing for an AI agent

- Agent-side verification is impossible without the original (TR-02).

## Fix

- Apply TR-02.

