# Stage 6 — Label gates

Stage ladders, buffers and REI must constrain each pass.

## Intended behavior

`lat.md/compliance-trade#Application label checks` describes stage ladders, buffers and REI as real gates.

## What works now (source-verified)

- **WF-06 FIXED:** `checkStandardSprayBlocks` (`src/farmbench/tools/work-order-label-checks.ts:382`; `src/farmbench/tools/registry-work-orders.ts:1100-1121`) blocks standard sprays on legal-mirror cuts including stage and buffer.
- REI is a real activation gate with a logged supervisor override (`src/farmbench/tools/registry-work-order-activation.ts`).

## What is broken or missing now

- **WF-09:** the documented `bufferM` spray-ticket argument is still rejected; the accepted key is `distanceToSensitiveM`/`distance_to_sensitive_m` (`registry-work-orders.ts:870-881`).

## Exact fixes

1. Add `bufferM` to `TOOL_ARG_KEYS_BY_NAME` (or correct the tool description) and require an explicit REI override on auto-activated sprays.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
