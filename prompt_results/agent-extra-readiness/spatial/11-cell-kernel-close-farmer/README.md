# 11 — Cell-kernel-close farmer (agentic-readiness audit)

Lens: **the live `closeDayCell` kernel closes `q_day` with product-of-quality sensitivities and a zero-GDD thermal fallback, not the diagnostic helper** for a 365-day, fixed-seed (`--seed 1`) AI farmer.

Audit mode: **source-only** (per `_rerun/RULES.md`). The prompt suggests `bun run farmbench smoke`, `bun test` and a frozen-March probe; the batch rules forbid runtime probes and test/check chains, so none were run. Runtime behavior is **not re-probed**; findings cite file/symbol pairs and live-caller chains.

## Verdict

**Partial.** The live Night close is real and correct in isolation: `closeNightChunks` calls `closeDayCell` with `DEFAULT_SENSITIVITIES` (which sum to 1), zeroes all six running accumulators, both tick weights and the two unweighted thermal arrays, and clears each closed chunk. The zero-GDD fallback is fed by `accumulateQualityTick`.

What is broken for the agent:

- the closed `q_day` **never reaches zoned settlement** — the only settlement readers of `gridQualityFactorFor` are whole-field paths, while every realism field settles through `applyZoneDECommit`/`settleZonedHarvest`, which never reads it;
- `qDayForCell`, the named diagnostic, has **no caller at all** and uses equal `1/6` weights instead of the calibrated sensitivities;
- a non-cropped Night clears dirty bits **without zeroing accumulators**, so a replant can blend the previous crop's samples into the next `q_day`;
- M/A/E accumulate with a `1/4` GDD slice and a `/1460` nutrient demand slice, but Night never accumulates, so a year sees only 3/4 of the documented thermal and nutrient budget.

Severity counts: **2 high, 3 medium, 2 low** (see `findings-and-fixes.md`).

## Documents

| Stage | Document |
|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) |
| 2. Tick accumulation | [02-tick-accumulation.md](02-tick-accumulation.md) |
| 3. Night close | [03-night-close.md](03-night-close.md) |
| 4. Sensitivity product | [04-sensitivity-product.md](04-sensitivity-product.md) |
| 5. Zero-GDD fallback | [05-zero-gdd-fallback.md](05-zero-gdd-fallback.md) |
| 6. Clean-up | [06-clean-up.md](06-clean-up.md) |
| 7. Live versus diagnostic | [07-live-versus-diagnostic.md](07-live-versus-diagnostic.md) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification notes | [verification.md](verification.md) |

## Design context used

- `lat.md/spatial-internals.md#Cell kernels`
- `lat.md/spatial-realism.md#Grid truth`
- `lat.md/simulation.md#Phase clock`
- `README.md`
