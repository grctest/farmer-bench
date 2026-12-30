# Verification

Runtime and static verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
Runtime probes used Bun 1.5.0 with `createRun({ seed: '1' })`, `createSession`, and `invokeTool`.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/market-advice.ts#adviceSaleDecision` | yes | yes | yes | 10 |
| `src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS` | yes | yes (line 87, `= 100`) | yes | 22 |
| `src/farmbench/engine/market-advice.ts#ADVICE_SIGNAL_FRESHNESS_DAYS` | yes | yes (line 79, `= 3`) | yes | 3 |
| `src/farmbench/engine/info-network.ts#adviceObservation` | yes | yes (line 432) | yes | 11 |
| `src/farmbench/engine/info-network.ts#MIN_ADVICE_ERROR_BAND_MULTIPLIER` | yes | yes (line 405, `= 0.15`) | yes | 2 |
| `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` | yes | yes (line 203) | yes | 7 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes (line 961) | yes | 40 |

## Additional live path anchors

| Anchor | Purpose | Observed |
|---|---|---|
| `src/farmbench/engine/market-advice.ts#adviceSignalFresh` | freshness predicate | line 246; reused by `adviceSaleDecision` |
| `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier` | capped sale multiplier | line 563; returns 1 for non-price topics |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` | sale consumer | signal gate at ~line 152, cap at ~line 701 |
| `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` | advice request/read | signal resolution at ~line 336 |
| `src/farmbench/tools/tool-codes.ts#canonicalToolCode` | public code mapping | `UNKNOWN_ID → NOT_FOUND` (line 66), `rawCode` preserved |

## Source files cited

- `src/farmbench/engine/info-network.ts` — present
- `src/farmbench/engine/info-sensors.ts` — present
- `src/farmbench/engine/market-advice.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/information-programs.md#Advice and rumours` | yes |
| `lat.md/information-programs.md#Sensors and subscriptions` | yes |
| `lat.md/marketing-channels.md#Advice-led spot decisions` | yes |
| `lat.md/providers.md#Fidelity and perturbation` | yes |
| `lat.md/validity.md#Exploits, metamorphic, and counterfactual` | yes |

## Runtime probes executed

1. Forged-signal probe (`sell_spot` and `get_advice` with `signal:forged:deadbeef`) — rejection
   codes and state hash before/after.
2. Freshness-lifecycle probe: request on day 1, read on days 2–6; stale rejection on day 6.
3. Cap probe: exported multiplier on measured and synthetic signals; caller-tampered `capBps`.
4. Sensor-stack probe: buy all five catalog sensors, then `sensorNoiseMultiplier`.
5. Band-derivation probe: `adviceObservation` across noise draws and fidelity values, checked
   against the published formula.
6. Multi-day leak probe: six days of `neighbour_coffee` price reads versus engine truth.
7. Existing regression suites executed as corroboration:
   `bun test tests/market-advice-settlement.test.ts` (9 pass) and
   `bun test tests/unit/final-workers-advice.test.ts` (6 pass, including the end-to-end
   `sell_spot` cap assertion).

No live model provider was called. Probe scripts were written under `/tmp`, not in the repository.

## Summary

- Anchors checked: 7 (plus 5 supporting path anchors)
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- High-severity findings: 0
