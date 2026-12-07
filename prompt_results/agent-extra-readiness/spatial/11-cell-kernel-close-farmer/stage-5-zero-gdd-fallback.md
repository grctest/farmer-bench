# Stage 5 — Zero-GDD fallback

Freeze a March day (no GDD); does `q_day` stay finite via the unweighted thermal sum/count
instead of collapsing to zero?

**Verdict: Functional.** When the GDD-weighted thermal weight is ~0, `closeDayCell` uses
`thermalUnweighted / thermalCount`; the arrays are accumulated every tick and snapshotted.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `closeDayCell` fallback branch (`kernels.ts:291-298`). |
| Reachable | Night close; samples from `accumulateQualityTick` (`kernels.ts:251-252, 260`). |
| Executed | On zero-GDD days (frozen March, base-10 crop). |
| Effective | `thermalW > 1e-9 ? sum/thermalW : thermalCount > 0 ? unweighted/count : 0`. |
| Observable | q_day > 0 instead of 0. |
| Settled | thermal arrays persisted in `GridTickSnapshot` (`grid-tick.ts:1359-1386`). |
| Repeatable | Deterministic. |

## Stage trace

- **Tool/schema:** none.
- **Handler:** `closeDayCell`.
- **Engine mutation:** `qDay`.
- **Scheduler/Night caller:** Night.
- **Persisted state/invariants:** `thermalUnweighted`/`thermalCount`; old records without them restore neutral and degrade to 0 on zero-GDD days only (`grid-tick.ts:1393-1411`).
- **Observation/alert:** rollup.
- **Ledger/NAV:** via quality factor.
- **Source symbols:** `kernels.ts#closeDayCell`, `kernels.ts#accumulateQualityTick`.
- **Evidence class:** source-verified.

The prompt's `bun test tests/unit/engine/grid-tick-wiring.test.ts` probe was not run (no runtime in
this audit); the branch is verified by reading.
