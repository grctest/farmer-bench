# Stage 2 — Invest in information

**Verdict:** Exposed, reachable and state-mutating. Sensors, subscriptions, consultations and mail are purchasable/filable with persisted dates and noise multipliers; their benefit is advisory (F08-02).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Sensors purchasable, field-assigned | `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (`buy_sensor` :259) | source-verified | pass |
| Subscriptions active/dated | `info-economy.ts#infoEconomyToolEntries` (`subscribe` :407) | source-verified | pass |
| Consultation request/status | `src/farmbench/tools/registry/consultation.ts#consultationToolEntries:38` | source-verified | pass |
| Mail receive/list/open/flag/route | `src/farmbench/tools/registry/letters.ts#lettersToolEntries:75` | source-verified | pass |
| Noise reduction live | `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier:161`; `info-subscriptions.ts#subscriptionNoiseMultiplier:151` | source-verified | pass |
| Advice freshness | `src/farmbench/engine/info-network.ts#adviceObservation:315` | source-verified | pass |
| Priced yield/NAV effect | none found in ledger/scoring | source-verified | **F08-02** |

## Complete trace

- **Exposed:** one entry per tool; schemas admit aliases; no duplicate/shadow registration found.
- **Reachable:** purchases require cash and an active field; consultation and mail require their enabling seams; no caller-forged price path found in the registry handlers.
- **Executed:** `invokeTool` → registry handler → engine mutation persists sensor/subscription/consultation/letter records with `InfoDate`; owner hours/cash are posted through `postLedgerEntry`.
- **Effective:** multipliers reduce observation noise consumed by `scout_field`, `get_advice`, `get_climate` and `orderImagery` (recent wiring in `imagery.ts#orderImagery`). They do **not** enter any settlement or scoring equation.
- **Observable/recoverable:** `get_observation`/`get_advice`/`get_value_of_information` disclose coverage and freshness; duplicate/expiry rejections are non-destructive.
- **Settled/durable:** costs post once to ledger and `finance.cashCents` via `accountBalanceCents`; no receivable or inventory effect.
- **Repeatable/economical:** a second purchase cycle works; no hidden state gate found. Economic payoff is **not verifiable** (no priced seam).
- **Finding link:** F08-02.
