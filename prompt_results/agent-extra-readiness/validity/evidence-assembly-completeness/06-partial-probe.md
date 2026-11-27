# Stage 6 — Partial probe

Intent: publish a bundle with sections removed via `--collect --base`; does release block and surface the missing ids?

## Probes actually run (runtime-probed)

1. Base file `{"v2":{"outcomes":[]}}` (already-shaped `ValidityEvidence`):
   `bun run scripts/validity-gates.ts --collect --base <file>` → **exit 1**; `evidenceKeys=["v6","v7","v9"]`; `missing=["V1","V2","V3","V4","V5","V8"]`; `publishable=false`.
2. Base file `{"outcomes":[]}` (`ValidityEvidenceInput` shape):
   → **exit 1**; `evidenceKeys=["v2","v6","v7","v9"]`; V2 still in `missing` because empty outcomes fail `evaluateOutcomes`.

## Source explanation

`scripts/validity-gates.ts#runCollection:296-310` parses `--base` as a generic record; `:364-369` passes it to `collectAutomatedValidityEvidence({...base, ...})`. That function expects `ValidityEvidenceInput` (flat keys), so any caller who supplies an already-assembled `ValidityEvidence` object (keys `v1`..`v10`) has those sections silently dropped. `buildValidityEvidence:49-78` only reads flat keys.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Incomplete bundle produces nonzero exit | runtime-probed | Both probes exit 1. |
| Specific ids surface | runtime-probed | `missing` arrays above. |
| `--base` can mask supplied sections | runtime-probed + source-verified | Probe 1 vs 2; `runCollection:365` cast to `Parameters<typeof collectAutomatedValidityEvidence>[0]`. |

## Verdict
Blocking behavior works when `--collect` is invoked. The `--base` seam has a **shape mismatch** that silently discards pre-built evidence — an externally supplied "complete" bundle can be reported incomplete, and conversely an agent relying on `v*` keys gets no effect.

## Fix
In `runCollection`, normalize the base: detect `v1`..`v10` keys and map them back to `ValidityEvidenceInput`, or document/validate that `--base` accepts only input-shaped evidence and reject unknown top-level keys.
