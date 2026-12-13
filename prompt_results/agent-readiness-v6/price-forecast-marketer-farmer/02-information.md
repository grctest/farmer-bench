# Stage 2 - Information

**Verdict: Executed and Effective in source. Advice is priced, lagged and noisy with published source bias; sensors and subscriptions cut noise for cash and owner hours.**

`get_advice` charges the source visit cost (waived when a market-news subscription covers it), consumes owner hours, dedupes identical source/topic/crop/day reads, stages a delayed signal, and returns a noisy observation whose band comes from published accuracy/bias and installed hardware. `buy_sensor` and `subscribe` charge cash and hours, reject duplicates, and expire with the catalog lifetime.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `get_advice` | `src/farmbench/tools/registry/info-advice.ts:272` | source-verified |
| Exposed | `buy_sensor` | `info-economy.ts:274` | source-verified |
| Exposed | `subscribe` / `get_subscriptions` | `info-economy.ts` subscription entries | source-verified |
| Exposed | `get_value_of_information` | `info-value.ts:85.5` | source-verified |
| Executed | advice observation | `adviceObservation` (`info-network.ts:445-484`) | source-verified |
| Effective | source accuracy/bias/conflict | `PUBLISHED_ADVICE_SOURCES` (`info-network.ts:54-135`), `adviceQualityMultiplier` (`:506-514`) | source-verified |
| Effective | lag | `advisedLagDays` (`info-advice.ts:536-541`) | source-verified |
| Effective | sensor noise | `sensorNoiseMultiplier` (`info-sensors.ts:185-202`) | source-verified |
| Effective | subscription noise | `subscriptionNoiseMultiplier` (`info-subscriptions.ts:162-173`) | source-verified |
| Effective | cost waiver | `advisedVisitCostCents` (`info-subscriptions.ts:176-...`) | source-verified |
| Effective | duplicate read rejected | `DUPLICATE_ADVICE_REQUEST` (`info-advice.ts:479-488`) | source-verified |
| Settled | cash and owner hours | `payCash`/`addOwnerHours` in the advice handler | source-verified |
| Observable | signal delivered after lag with expiry and accuracy | handler data (`info-advice.ts:600-790`) | source-verified |
| Repeatable | hardware expiry | `activeSensors`/`activeSubscriptions` with catalog lifetime and date | source-verified |
| Runtime | an information season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Error band is from published parameters, not realized error | `adviceObservation` bound (`info-network.ts:469-474`) | source-verified |
| Conflicted sources are discounted | `adviceConflictDiscount` (`:495-498`) | source-verified |
| Price advice is crop-scoped, not corn-only | `subjectId = marketCrop(requestedCrop || 'corn')` (`info-advice.ts:458-460`) | source-verified |
| Unknown crop rejected before charge | `UNKNOWN_CROP` (`:461-470`) | source-verified |
| Duplicate sensor rejected | `duplicateActiveSensor` (`info-sensors.ts:171-182`) at `info-economy.ts:336-352` | source-verified |
| Sensor quantity > 1 bypasses the duplicate check within one call | single check at `info-economy.ts:336-352` then `quantity` installs (`:383-392`) | source-verified |
| Expired subscriptions are pruned | `pruneExpiredSubscriptions` (`info-subscriptions.ts:142-147`) | source-verified |

## Gaps

- **PFM-03 (Low):** `buy_sensor` with `quantity: 2` passes the duplicate check once and installs two identical devices on the same field; `sensorNoiseMultiplier` dedupes them by `sensorId:fieldId` (`info-sensors.ts:193-200`), so the second unit costs cash and hours with no fidelity gain. Fix: run `duplicateActiveSensor` against the pending batch as well (or cap the same sensor/field to one per call).
- Advice reads are free of any accuracy consequence beyond the noisy value; see PFM-02 and the economic note in [07-profit.md](07-profit.md).

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
