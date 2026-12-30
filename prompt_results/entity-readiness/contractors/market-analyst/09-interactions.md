# Stage 9 — Interaction with fields, herds, machines and staff

## Question

Does analyst advice touch only marketing state, cash and the agent's decision
— not field, herd or machine state? Any hidden dependency on labour or machine
capacity? Does reading advice silently mutate inventory? Is buyer-reputation
guidance grounded in persisted standing?

## Result

Gate **Executed: pass**. Gate **Effective: pass**. Evidence class:
`source-verified`.

### State touched by a purchase

`get_advice` with a source mutates exactly:

- `ledger` (one posting: debit `professional_fees` / credit `cash`)
- `finance.cashCents` (recomputed from the ledger)
- `extendedSystems.wellbeing.workedHoursToday` (when the wellbeing seam exists)
- `extendedSystems.infoNetwork`: `adviceVisits`, `lastAdviceYearIndex`,
  `adviceOwnerHoursToday`, `adviceRequestKeys`, `pendingAdviceRequests`,
  `weatherSignalRequests` (weather sources only), `adviceReads`,
  `lastForecastYearIndex`, `lastForecastDay`.

Nothing in `fields`, `livestock`, `machinery`, `workOrders`, `inventory`,
`herds` or `apiary` is written. No crop/harvest quality, yield or weather
value is changed.

### No hidden labour or machine dependency

- The only resource gate is `adviceOwnerHoursToday + ownerHours <= 16`; it
  reads `wellbeing.workedHoursToday`/`info.adviceOwnerHoursToday` and does not
  inspect machines, work orders or hired staff.
- No analyst capacity queue exists; a purchase does not create a work order
  or bind an operator.
- Reading a delivered signal (`get_advice({signalRef})`) is a pure read that
  returns `state` unchanged; it does not decrement inventory or mutate the
  market.

### Buyer-reputation guidance grounded in persisted standing

- `adviceTopicTruth(state, 'buyer_reputation')` calls
  `reputationReport(state)` (`src/farmbench/engine/reputation.ts`), takes the
  `elevator` record (or the first record) and reports
  `score` and `standingBand: reputationBand(score)`.
- `reputationBand` derives `trusted` (≥ `REPUTATION_TRUSTED_MIN_SCORE` = 85),
  `good` (≥ 65), `neutral` (≥ 35), `watch` (≥ 15), `blacklisted` from the
  persisted score. No caller-supplied score or band is accepted by the handler.
- No branch writes standing back from advice.

### Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Only marketing/cash/owner-hour state mutated | `info-advice.ts` returned state | source-verified | pass |
| No field/herd/machine write | no field/livestock reference in handler | source-verified | pass |
| No labour/machine capacity dependency | owner-hours gate only | source-verified | pass |
| Reading advice doesn't mutate inventory | `signalRef` branch returns state unchanged | source-verified | pass |
| Buyer-reputation grounded in persisted standing | `reputationReport` + `reputationBand` | source-verified | pass |
| No hidden state | all inputs from `FarmState`, no caller-forged labels | source-verified | pass |

## Trace record

- Public tool: `get_advice` (purchase and read); `get_info_network`.
- Handler: `infoAdviceToolEntries`.
- Engine mutation: ledger, cash, owner-hours, `infoNetwork`.
- Night caller: `finance-system.ts#advanceAdviceNight`.
- Observation: `info` slice `adviceSources` / `adviceReads` / `pendingAdvice`.
- Evidence: `source-verified`; no runtime probe.

## Status

Passing. The analyst touches no production state and its reputation read is
grounded in persisted standing.

