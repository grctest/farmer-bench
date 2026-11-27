# 06 — Fallback text

## Question
Does `WORK_ORDER_MASK_FALLBACK_NOTE` state the permille deterministically, independent of resolution?

## Documented intent
Docs: stable fallback note via caller sink, no global I/O.

## Source-verified trace
`work-orders.ts#WORK_ORDER_MASK_FALLBACK_NOTE`:768-769 = '[work-orders] mask cap exceeded; falling back to permille bands' — fixed text with no cellM/resolution term. `noteMaskFallback`:781 appends a reason (`N runs over cap` / `N cells over cap`).

## Runtime probe
Not probed; text read directly from source.

## Verdict
**WORKS** — the note is resolution-independent and permille-based.

## Finding and fix
No defect; optionally add a structured `capTrigger` field to the emitted effect.

**Fix:**
