# 11 — The cell-kernel-close farmer

Lens: the live `closeDayCell` kernel closes `q_day` with product-of-quality sensitivities and a
zero-GDD thermal fallback, not the diagnostic helper.

- **Overall verdict: Partially functional (original verdict -> enhanced verdict: Partially functional, unchanged).** The Night close is real: `closeNightChunks` calls
  `closeDayCell` with `DEFAULT_SENSITIVITIES` (product form, weights summing to 1), zeroes the
  accumulators and clears dirty bits, and the closed `q_day` reaches harvest settlement and NAV.
  The zero-GDD fallback is implemented through the unweighted thermal sum/count. The gap is
  observability: closed per-zone means are exposed only through the module-global
  `lastGridTickStats`, which the next non-Night tick overwrites.
- **Technical result:** kernel math correct; the diagnostic `qDayForCell` is not the settlement
  path (it has no caller).
- **Economic result:** closed quality multiplies harvest yield/value; no fixed-seed probe was run
  to price it.

## Evidence setup

Seed 42 (audit contract; prompt suggests `--seed 1`), current ruleset, standard diversified farm,
365 days. **Runtime not re-probed**; the prompt's `bun run farmbench smoke` / `bun test` probes
were not executed under this audit's no-runtime constraint.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Tick accumulation | [stage-2-tick-accumulation.md](stage-2-tick-accumulation.md) | Functional |
| 3 Night close | [stage-3-night-close.md](stage-3-night-close.md) | Functional |
| 4 Sensitivity product | [stage-4-sensitivity-product.md](stage-4-sensitivity-product.md) | Functional |
| 5 Zero-GDD fallback | [stage-5-zero-gdd-fallback.md](stage-5-zero-gdd-fallback.md) | Functional |
| 6 Clean-up | [stage-6-clean-up.md](stage-6-clean-up.md) | Functional |
| 7 Live versus diagnostic | [stage-7-live-vs-diagnostic.md](stage-7-live-vs-diagnostic.md) | Functional |
| 8 Evidence and settlement | [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | Partially functional |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Evidence log: [verification.md](verification.md).

## Enhancement pass

Re-verified against current source (no runtime probe). Counts: **5 confirmed, 0 corrected,
0 invalidated, 1 new** (NEW-01: `lastNightClosed` is not persisted across a fresh-process
resume). F11-05's fix was improved to prefer documentation over a denominator-changing
recompute. The overall verdict is unchanged.
