# 04 — Run-cap boundary

## Question
At `WORK_ORDER_MASK_RUN_CAP` merged runs, is the permille fallback note logged?

## Documented intent
`lat.md/scheduler.md:27`: RLE up to 512 merged runs, beyond which legacy permille bands with a logged fallback.

## Source-verified trace
`src/farmbench/engine/scheduler/work-orders.ts:1024-1030`: `if (encoded.length > WORK_ORDER_MASK_RUN_CAP) { noteMaskFallback(order.id, '${encoded.length} runs over cap', onNote); doneRuns = permilleBandsForProgress(...) }`. `#noteMaskFallback:776-782` emits through the caller-supplied sink (no global I/O). The live sink is wired at `src/farmbench/engine/scheduler/index.ts:954-966`, which pushes an `emit` effect with code `WORK_ORDER_MASK_FALLBACK` — so the note reaches the agent-visible effect stream, not only tests.

## Verdict
**WORKS** — run-cap fallback is live and observable.

## Fix
Add structured `capTrigger:'runs'`, `runs` count to the effect data (Low, see `06-fallback-text.md`).

**Evidence:** source-verified (`work-orders.ts:1024-1030`, `#noteMaskFallback:776-782`, live sink `scheduler/index.ts:954-966`). No >512-run order was submitted this run.
