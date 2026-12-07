# Stage 4 — Sensitivity product

Verify `q_day` is the product of channel means raised to the default sensitivities, not an
arithmetic blend.

**Verdict: Functional.** `closeDayCell` computes `qDay *= clampQuality(mean) ** sensitivity` for
each channel, and `DEFAULT_SENSITIVITIES` sums to exactly 1.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `closeDayCell` (`kernels.ts:271-303`), `DEFAULT_SENSITIVITIES` (`kernels.ts:306-313`). |
| Reachable | Night close (`grid-tick.ts:969`). |
| Executed | Per dirty cropped cell. |
| Effective | weights 0.25 + 0.2 + 0.2 + 0.15 + 0.1 + 0.1 = 1.0. |
| Observable | via rollups. |
| Settled | in `qDay`. |
| Repeatable | Pure. |

## Stage trace

- **Tool/schema:** none.
- **Handler:** `closeDayCell`.
- **Engine mutation:** `qDay`.
- **Scheduler/Night caller:** Night.
- **Persisted state/invariants:** no runtime check that a caller-supplied sensitivity map sums to 1
  (only `qDayForCell` checks, F11-04).
- **Observation/alert:** rollup.
- **Ledger/NAV:** via quality factor.
- **Source symbols:** `kernels.ts#closeDayCell`, `kernels.ts#DEFAULT_SENSITIVITIES`.
- **Evidence class:** source-verified.

The arithmetic mean is only used to derive each channel's `Q_c`; the cross-channel combination is
the geometric product `Π Q_c^{s_c}` (`kernels.ts:288-301`).
