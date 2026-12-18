# Stage 3 — Expiry check

**Question:** does `infoNotExpired` gate whether a record is still usable, and is it consulted live?

## What works (source-verified)

`src/farmbench/engine/info-state.ts#infoNotExpired` (lines 337–345) is inclusive: `current.abs <= expiry.abs`. It is consulted **before use** by every material consumer found:

| Caller (file#symbol / line) | Live effect before use |
|---|---|
| `engine/imagery.ts#imageryFresh` → `applyImageryPrescription` (274–283) | Refuses stale order with `PRECONDITION_FAILED`, `enablingTool: 'order_imagery'`, before charging 45,000¢ or writing VRI. |
| `engine/info-state.ts#activeAdviceReads` → `tools/registry-work-orders.ts` frost harvest gate (1080–1105) | Only fresh `paid_weather_service` reads can trigger `FROST_RISK`; expired reads are filtered out first. |
| `tools/registry/info-advice.ts#staleRead` (214–231) | Expired `adviceReadId` → `STALE_ADVICE` with `enablingTool: 'get_advice'`, before any sale-signal resolution. |
| `tools/registry/machinery.ts` (1017–1030) | Expired equipment recommendation → `STALE_ADVICE`; purchase refused before ledger/asset write. |
| `engine/market-advice.ts#adviceSignalFresh` → `adviceSaleDecision` (485–507) → `sell_spot` / work-order gate | Expired signal → `STALE_ADVICE`; only fresh signals reach `adviceSalePriceMultiplier`. |
| `engine/info-sensors.ts#activeSensors` (174–186), `info-subscriptions.ts#activeSubscriptions` (127–140) | Expired hardware/subscriptions drop out of fidelity and fee-waiver read paths. |
| `engine/consultation.ts` (1207–1224) | Expired consultation reply is not fresh. |
| `engine/ecosystem-markets.ts#ecosystemImageryEvidence` (381–393) | Only unexpired imagery backs a field credit claim. |
| `engine/observe-alerts.ts#domainObservationAlerts` (3034–3055) | Emits the stale-advice observation alert. |

This directly refutes the prompt's suspected seam that `infoNotExpired` is only consulted after expiry: all nine chains check before the record changes state or a decision.

## What is broken / missing

- **F7 (low):** `info-state.ts#adviceAlerts` re-derives `expiry - now` instead of reusing `infoNotExpired`, so a future change to the freshness rule would desync alerts from the gates above. Currently equivalent (inclusive), but it defeats the single-authority guarantee documented in `lat.md/information-programs.md#Information dating`.
- **F2 (medium):** the stale-advice alert path and `adviceAlerts` produce two alerts for one expired read (see [findings-and-fixes.md](findings-and-fixes.md#F2)).

## How to fix

Route `adviceAlerts` classification through `infoNotExpired`; unify the expired-read alert. Exact symbols in [findings-and-fixes.md](findings-and-fixes.md#F7).
