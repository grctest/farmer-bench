# Stage 6 — Heat at flowering

Predicted/actual flowering through GDD/vernalization/photoperiod into stage-specific heat loss and final grade/yield.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | advisory forecast via `get_field_status`; heat rule internal |
| Reachable | pass | stage gate from phenology |
| Executed | pass | `floweringHeatYieldFactor` called by agronomy (`agronomy.ts:1804`) |
| Effective | pass | stage-specific rule (`FLOWERING_HEAT_RULES`) applied only at the sensitive stage (`timing-curves.ts:712`) |
| Observable/recoverable | pass | predicted flowering is advisory (`phenology.ts#predictedFloweringDayFor`, documented `crops.md:27`) |
| Settled/durable | pass | daily quality product persists into yield |
| Repeatable/economical | not re-probed | no runtime |

## Trace

- Tool/schema: read path only.
- Registration/availability: n/a.
- Handler: agronomy tick.
- Engine mutation: `floweringHeatFactor` folded into daily quality / yield.
- Scheduler/Night caller: `createAgronomySystem`.
- Persisted state/invariants: `dailyQualityProduct`.
- Observation/alert: forecast marked advisory so the agent can compare with actual stage/GDD.
- Ledger/NAV: indirect via yield.
- Source symbols: `floweringHeatYieldFactor` `timing-curves.ts:699`; call `agronomy.ts:1804`.
- Evidence class: source-verified.

The heat effect is not cosmetic: the same factor feeds yield settlement, and the same persisted quality reaches sale via `spotQuoteForLot` (`crops.md:135`).

Verdict: **Fully functional** (source-verified).
