# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that no path reveals hidden truth, or is the guard leaky?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Guard centralised in one builder | Yes | `adviceObservation` is the only advice-read shape (`info-network.ts:392-470`) |
| Every advice caller uses it | Yes | `info-advice.ts:596`, `market-advice.ts:384` |
| Runtime season re-probed | **No** | Brief forbids dispatcher probe; runtime "not re-probed" |
| Leak path remaining | Yes (weather `minTempC`) | `info-advice.ts:621-623` |

## Trace

- Tool/schema: `AdviceObservation` is the sole tool-layer shape.
- Registration/availability: used by both immediate and delivered reads.
- Handler: immediate `info-advice.ts:596`, delayed `market-advice.ts:384`.
- Scheduler/Night caller: `advanceAdviceNight`.
- Persisted state/invariants: `AdviceRead` has no truth field.
- Observation/alert: band coarse and published-parameter derived.
- Ledger/NAV: advice fee is a real cash debit.
- Source symbol: `src/farmbench/engine/info-network.ts#adviceObservation`.
- Evidence class: source-verified; runtime not re-probed.

Verdict: Partially functional. The guard is sound except for the weather `minTempC` disclosure.
