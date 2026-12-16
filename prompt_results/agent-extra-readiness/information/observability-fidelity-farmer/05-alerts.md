# Stage 5 — Alerts

Question: do alerts leak fidelity-derived values or hidden canonical truth?

## What works

- `noisy` appends at most one fixed ambiguous alert (`observability:ambiguous-alert`) whose text is a caution, not a number; `delayed` keeps only alerts already expired at the current tick (`expiresAtTick <= observation.tick`) or without an expiry (source-verified, lines 161–177 and 226–230). `missing` does not touch `alerts` in `applyObservability` (only fields/herds/workOrders/notices), though `applyAgentObservability` can drop `alerts` arrays for generic reads.
- No branch reads canonical hidden values; keys are hashed strings.

## What is broken or missing

- The ambiguous alert names no enabling tool, so an agent cannot resolve the ambiguity it is told about (F3).
- `noisy` herd `healthPct` is perturbed by ±3 without clamping to the invariant 0..100, so an alert/read can show an impossible percentage (F2).

## Evidence

- Source-verified: `observability.ts` lines 118–177, 196–240.
