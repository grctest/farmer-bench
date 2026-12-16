# Stage 4 — Tool payloads

Question: do tool results and payloads carry the same values at every fidelity level?

## What works

- `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` projects **read-only** tools only: `if (tool === undefined || !isReadOnlyTool(tool)) return data;` (source-verified, line ~66). Mutation payloads (including the paid `get_advice`, declared `readOnly: false`) are identical across levels.
- The projection never feeds back into `result.state`; the envelope carries the projected copy while the committed state is separate (`dispatcher.ts` lines 1043–1061).

## What is broken or missing

- Read-tool payloads deliberately differ by level (`applyAgentObservability`), which is the documented policy (`lat.md/providers.md#Fidelity and perturbation`) but contradicts the naive "tool payloads never change" reading of this lens. Recorded as a scope clarification, not a defect.
- At `noisy`, object fields named in `NOISY_NUMERIC_KEYS` are scaled even when `noisyScalars` is false (`projectValue` lines 435–446), so the option name does not describe the actual switch (F4).
- `missing` drops records from a fixed key set but leaves sibling totals untouched, so an agent can subtract the visible sum from a total to infer how many records were dropped (F5).

## Evidence

- Source-verified: `dispatcher-transcript.ts` lines 60–100; `observability.ts` lines 342–467.
