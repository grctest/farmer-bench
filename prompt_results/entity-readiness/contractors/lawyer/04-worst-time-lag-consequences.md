# 04 — Worst time to engage and lag consequences

**Stage result: Partially functional** (source-verified; no runtime probe).

The lag itself is enforced honestly: `advanceConsultationNight` only resolves when the absolute day reaches arrival, the arrival day is computed from the engine clock, and a request whose reply would cross the year boundary is refused **before** the fee is taken. The agent cannot backdate or shorten the lag. The weakness is not the clock but the consequences: advice that arrives late (after a possible deadline) has no deadline to miss, and advice that goes stale turns into a permanent refusal on the gated outlets until the agent pays again — there is no automatic expiry of the refusal and no warning before it.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Clock really advances | `runTick` advances the phase/clock; `finance-system` runs `advanceConsultationNight` on Night with the current clock | source-verified | `src/farmbench/engine/tick.ts:83`; `src/farmbench/engine/finance-system.ts:182` |
| Request inside last 6 days of year | `arrival.yearIndex > clock.yearIndex` → `VALIDATION_ERROR` with `arrivalYearIndex`/`arrivalDay`, no debit | source-verified | `src/farmbench/engine/consultation.ts:513` |
| No backdating/short lag | the handler passes `state.clock`; no tool arg for request day or arrival day; lag comes only from `SPECIALISTS` | source-verified | `src/farmbench/tools/registry/consultation.ts:166`; `src/farmbench/engine/consultation.ts:509` |
| Arrival not bypassable | `advanceConsultationNight` compares `now` to persisted `arrivalYearIndex*365 + arrivalDay` | source-verified | `src/farmbench/engine/consultation.ts:644` |
| Phase lock | `manage_consultation` is M/A/E; `isToolAvailableInPhase` rejects night at dispatch | source-verified | `src/farmbench/tools/registry-types.ts:152`; `src/farmbench/runner/dispatcher.ts:1218` |
| Too-early staleness | expiry = arrival + 90 days; after expiry the review is stale and blocks gated outlets | source-verified | `src/farmbench/engine/consultation.ts:534`, `:1545` |
| No pre-expiry alert | `consultationAlerts` publishes only pending/ready/expired; no window warning | source-verified | `src/farmbench/engine/consultation.ts:1605` |
| Late request to a closed dispute | no dispute system exists to close; nothing to enforce | source-verified | repository search for "dispute" |
| Wrong-year reply | refused at booking (see above), so a reply can never silently expire across the horizon | source-verified | `src/farmbench/engine/consultation.ts:513` |

## Complete trace

- **Exposed:** request tool schema has no day argument; the clock is the sole authority.
- **Reachable:** any M/A/E call with cash ≥ fee, topic `contract` and a 12–4000 character brief is bookable.
- **Executed:** a booking on day 360 (6-day lag) has arrival placing the absolute index past the current year → `VALIDATION_ERROR`; the ledger is untouched (`requestConsultation` returns before `postLedgerEntry`).
- **Effective:** the returned state still has no consultation and no ledger posting; the `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR` and duplicate paths all return the input state object.
- **Observable/recoverable:** `consultationAlerts` reports a pending reply with arrival day; once stale it reports `CONSULT_STALE` / `ADVICE_EXPIRED` with `enablingTool: 'manage_consultation'`. No deadline/expiry warning is pushed to the agent in advance.
- **Worst-case consequence:** a review taken early in the year becomes stale after 90 days and then **blocks** `sell_product`/`sell_forage`/`sell_direct` until a fresh review resolves. This is a consequence of the gate design (LAW-08), not of the lag arithmetic.

## Verdict

Lag arithmetic, non-backdatability, the horizon guard and the phase lock are correct. The absence of any contract/dispute deadline makes "too late" structurally unrepresentable, and stale advice has a harsh, unwarned consequence. **Partially functional.**
