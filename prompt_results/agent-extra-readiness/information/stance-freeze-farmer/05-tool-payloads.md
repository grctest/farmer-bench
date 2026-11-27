# Stage 5 — Tool payloads

Are tool results byte-identical across stances for the same seed and actions?

## What works

- Stance appears only in prompt text (`src/farmbench/providers/prompt.ts:396,455`). Tool handlers receive `input` and `context`; neither includes the stance label (`src/farmbench/runner/dispatcher.ts#invokeTool` signature). **[source-verified]**
- `src/farmbench/engine/info-network.ts#adviceObservation:315-354` publishes `{sourceId, kind, value, errorBand, accuracy, bias, conflictOfInterest}` and no `truth` field — the hidden truth is consumed but not returned. **[source-verified]**
- `get_standing`/`get_advice` payloads (`registry/observe.ts:1330-1350`, `registry/info-advice.ts:205`) contain no stance string. **[source-verified]**

## What is broken / missing

- Byte-identity across stance runs cannot be asserted from artifacts: no published transcript or result field records the tool payloads side by side, and no runtime sweep was run. **[environment-verified]**

## Fix

Publish a stance-parity artifact listing canonical hashes and a sample of tool payload digests per stance, asserting equality.
