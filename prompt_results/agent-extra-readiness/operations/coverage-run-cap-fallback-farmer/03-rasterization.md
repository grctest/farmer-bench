# 03 — Rasterization

## Question
Does the scheduler rasterize field operations into encoded coverage runs?

## Documented intent
`lat.md/scheduler.md:21`: masks recomputed from total zone progress on every advance; committed cells never double-counted.

## Source-verified trace
`src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder:998-1040`: `rasterizeOrderCoverage` (`:1006`) recomputes the worked mask from `zoneProgress`, `#encodeMaskRuns` (`:1024`) produces `doneRuns`, and `assertCoverageInvariants(next)` runs at `:1056`. Live caller is the scheduler tick at `src/farmbench/engine/scheduler/index.ts:954-968`, which also wires the fallback `onNote` sink.

## Verdict
**WORKS (source-verified)** — rasterization and encoding are on the live advance path; acres math stays authoritative and the mask is cross-checked within one cell of quantization (`:1012-1023`).

## Fix
None.

**Evidence:** source-verified (`work-orders.ts#advanceWorkOrder:998-1040`, live caller `scheduler/index.ts:954-968`).
