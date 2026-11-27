# 03 — Rasterization

## Question
Does the scheduler rasterize field operations into encoded coverage runs?

## Documented intent
Docs: masks recomputed from zone progress each advance; committed cells never double-counted.

## Source-verified trace
`work-orders.ts#advanceWorkOrder`:998-1040 → `rasterizeOrderCoverage` (1006) → `encodeMaskRuns` (1024) → `doneRuns`; `assertCoverageInvariants(next)` at :1056. Live caller is the scheduler tick via `scheduler/index.ts`:955.

## Runtime probe
Not probed.

## Verdict
**WORKS (source-verified)** — rasterization is in the live advance path.

## Finding and fix
No defect.

**Fix:**
