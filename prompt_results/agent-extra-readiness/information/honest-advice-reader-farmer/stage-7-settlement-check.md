# Stage 7 — Settlement check

Compare advice against realized state at settlement; is hidden truth ever disclosed indirectly through a notice or alert?

## Evidence matrix

| Surface | Discloses truth? | Evidence |
| --- | --- | --- |
| Delivered signal `observation` | No | `market-advice.ts:384-421` stores only the observation, accuracy, cap, standing |
| Delivered signal `truthObservedAt` | No (a date, not a value) | `market-advice.ts:396-398` |
| Ledger memo | No | `adviceSaleMemo` writes `value±errorBand` only (`market-advice.ts:501-503`) |
| Sale price multiplier | Uses published value inside cap | `market-advice.ts:513-519` |
| Alerts | Expiry only, no truth | `src/farmbench/engine/info-state.ts#adviceAlerts` |
| Internal pending request `groundedValue` | Persisted internally, not returned | `market-advice.ts:350-352`; never copied into `PriceSignal` |

## Trace

- Tool/schema: `adviceSaleDecision` resolves only persisted signals (`market-advice.ts:475-498`).
- Scheduler/Night caller: `advanceAdviceNight` (`market-advice.ts:358`).
- Ledger/NAV: paid advice debits `professional_fees` and credits `cash` (`info-advice.ts:629-645`).
- Evidence class: source-verified.

Verdict: Stage functional. No notice, alert or ledger memo publishes hidden truth.
