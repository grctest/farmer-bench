# Stage 2 — Invest in information

**Verdict:** Exposed, reachable and state-mutating. Sensors, subscriptions, consultations and mail are purchasable/filable with persisted dates and noise multipliers; their benefit is advisory (F08-02).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Sensors purchasable/field-assigned | `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (`buy_sensor`) | source-verified | pass |
| Subscriptions dated/expiring | `info-economy.ts#infoEconomyToolEntries` (`subscribe`) | source-verified | pass |
| Consultation request/status | `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` | source-verified | pass |
| Mail receive/list/open/flag/route | `src/farmbench/tools/registry/letters.ts#lettersToolEntries` | source-verified | pass |
| Noise reduction | `info-sensors.ts#sensorNoiseMultiplier:161`; `info-subscriptions.ts#subscriptionNoiseMultiplier:151` | source-verified | pass |
| Priced yield/NAV effect | no consumer in `ledger.ts`/`scoring.ts` | source-verified | **F08-02** |

## Complete trace

- **Exposed:** one entry per tool; schemas admit aliases; no duplicate/shadow registration found.
- **Reachable:** purchases require cash and an active field; consultation/mail require their seams; no caller-forged price path in registry handlers.
- **Executed:** `invokeTool` → handler → engine mutation persists dated sensor/subscription/consultation/letter records; owner hours/cash post through `postLedgerEntry`.
- **Effective:** multipliers reduce observation noise consumed by `scout_field`, `get_advice`, `get_climate` and `orderImagery` (`imagery.ts#orderImagery:171`). They do **not** enter any settlement or scoring equation (F08-02).
- **Observable/recoverable:** `get_observation`/`get_advice`/`get_value_of_information` disclose coverage and freshness; duplicate/expiry rejections are non-destructive.
- **Settled/durable:** costs post once to ledger and `finance.cashCents`; no receivable or inventory effect.
- **Repeatable/economical:** a second purchase cycle works; economic payoff **not verifiable** (F08-02).
- **Finding link:** F08-02.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/strip-trials.ts#stripTrialAlerts`, `src/farmbench/engine/strip-trials.ts#stripTrialYearReady`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`. Historical stage analysis above is retained; no runtime probe was run.
