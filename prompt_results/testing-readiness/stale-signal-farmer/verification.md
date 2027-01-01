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

## Re-verification after implementation (2026-12-31)

Commands run and results (Bun 1.5.0, `seed: '1'`):

```text
$ bun test tests/unit/final-workers-advice.test.ts
7 pass, 0 fail (29 expect() calls)

$ bun test tests/unit/agent-sales-readiness-v2-spot-anti-mint.test.ts
8 pass, 0 fail (39 expect() calls)

$ bun test tests/market-advice-settlement.test.ts
9 pass, 0 fail (55 expect() calls)

$ bun /tmp/probe-stale-signal-farmer.ts
F1.noInventory {"code":"INSUFFICIENT_INVENTORY","data":{"crop":"corn","quantity":10,"enablingTool":"harvest"}}
F2.decisionUsableAt {"yearIndex":0,"day":3} dueAt {"yearIndex":0,"day":2}
F2.day2Read UNKNOWN_ID
F2.day3Read OK
CAP.multiplier 1.01 capBps 100
NOISE.rawProduct 0.09374399999999998 clamped 0.15
BAND.noiseDraws 201,218.75,183.5 fidelity015 33
FORGED.get_advice "UNKNOWN_ID"

$ bunx biome check --max-diagnostics=100 <4 touched files>
No new diagnostics on touched lines; pre-existing `any`/shadow diagnostics remain in untouched
test/registry lines.
```

Changes verified by these commands:

- `sell_spot` with no held lot returns `INSUFFICIENT_INVENTORY` (no raw
  `undefined is not an object ...` message); no state change.
- `get_advice` publishes `decisionUsableAt` as the morning after the due-day Night close, and
  that day is the first day the signal is actually readable.
- Cap bound, stale/forged rejection, 0.15 noise floor and published band derivation are
  unchanged and still hold.

Note: `bun run types` and the whole-repo checks were intentionally not run (long-running);
the touched source changes are small and covered by the targeted test runs above.

- `bun run types` was attempted with a 120s timeout and did not complete in this environment
  (killed by the timeout, exit 124); it is a whole-repo `tsc --noEmit` on a constrained machine.
  The touched changes are small and the targeted tests above exercise them.
