# 5. Mutation block with a clear code

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/runner/dispatcher.ts:1064-1084` — `PHASE_NOT_ALLOWED` with `reason: "night is non-interactive; commit actions before end_phase"`.
- `src/farmbench/tools/tool-codes.ts` registers `PHASE_NOT_ALLOWED`; `registry-types.ts#toolStatusForCode` maps it to `rejected`.

## What works

- Mutations are refused before the handler runs and before state is committed.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

