# 04 — Run-cap boundary

## Question
At `WORK_ORDER_MASK_RUN_CAP` merged runs, is the permille fallback note logged?

## Documented intent
Docs: RLE up to 512 merged runs, beyond which legacy permille bands with a logged fallback.

## Source-verified trace
`work-orders.ts`:1025-1027 — `if (encoded.length > WORK_ORDER_MASK_RUN_CAP) { noteMaskFallback(..., '${encoded.length} runs over cap', onNote); doneRuns = permilleBandsForProgress(...) }`. `noteMaskFallback`:776-782 uses the caller sink. Live sink wired at `scheduler/index.ts`:954-966 which emits `WORK_ORDER_MASK_FALLBACK` effect.

## Runtime probe
Not probed with >512 runs; the cap comparison and sink chain are source-verified.

## Verdict
**WORKS** — the run-cap fallback reaches the live effect stream (not just tests).

## Finding and fix
No defect.

**Fix:**
