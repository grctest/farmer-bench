# Stage 6 — Residue test

Design intent: invoking a residue test through a public tool must reject or reprice a failing lot.

Current source: tool `run_residue_test` (`tools/registry/food-safety-residue-lab.ts:55`) calls `residueTestOutcome` (`engine/food-safety.ts:132`) and persists outcome/traceability (`:128-134`). `residueTestAcrossLots` (`:233`) is used by the sale path: `registry-livestock-sales.ts:612-707` gates raw products on lineage, runs the draw, and on failure posts a fine (`recordViolation`, `residueFinePosted`) and blocks the sale. `food-safety.ts:438 lotConsumptionBlock` is the shared hold helper. Scoring posts the fine to NAV (prior `scoring.ts:324-328`).

Verdict: **works, but as hold/fine rather than repricing (F15-04, Low).** Fix: disclose this in `lat.md/compliance-trade.md` and include the fine/rejection code in the sale response. Caller-supplied grade/residue values are ignored (`registry-livestock-sales.ts:365-380`). [source-verified]
