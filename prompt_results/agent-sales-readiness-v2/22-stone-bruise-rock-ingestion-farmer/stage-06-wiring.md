# Stage 6: Wiring in crop-completion.ts

**Auditor question.** Inspect crop-completion.ts wiring; are the stone and rock helpers called at harvest, not just exported?

## Design claim

The suspected seam was that both helpers were advisory-only and never wired.

## Source-verified evidence

`engine/crop-completion.ts:127` imports `stoneBruiseDockagePct` and `:80` imports `rockIngestionOutcome`; call sites are `:1739` (dockage), `:1897` (rock outcome), `:1907` (downtime), `:2447` (damage probability). This directly refutes the suspected dead-wiring seam. `soil-grading.ts` and `harvest.ts` publish the helpers, but the harvest settlement owns the mutations.

## Runtime / artifact evidence

Source-verified with exact line numbers; no runtime probe of a stony harvest was performed.

## Verdict

**WORKS — both helpers are called at harvest and their results mutate quantity, ledger and machinery state.**

## Fix

No fix; keep the wiring covered by regression tests.

