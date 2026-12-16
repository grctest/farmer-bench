# Stage 6 — Wiring

**Question:** inspect `crop-completion-harvest.ts` wiring (reached from
`crop-completion.ts`); are the stone and rock helpers called at harvest, not just
exported?

## What the source shows

- `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`
  dispatches harvest to `crop-completion-harvest.ts#applyHarvestCompletion`.
- That function imports and calls `stoneBruiseDockagePct` (line 116, call at
  ~915), `rockIngestionOutcome` (line 84, call at ~1072) and
  `applyHarvestDowntime`, and passes `rockOutcome` into `#postHarvestLedger`.
- `stoneDamageProbability` and `withRecomputedResale` are called inside the
  ledger helper.
- No duplicate dead copy of the stone math was found in the harvest path.

## Verdict

**Works.** Both helpers are live at the completion seam, reached from the
scheduler's harvest work-order handler.

## Evidence

Source-verified: `engine/crop-completion.ts#applyCropWorkOrderCompletion`,
`engine/crop-completion-harvest.ts#applyHarvestCompletion`, `#postHarvestLedger`.
