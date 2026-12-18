# Owned-sensor-noise farmer — agent-readiness audit

Lens: **buying a sensor tightens live noise and the advice that depends on it, and the capital is scored.** Persona: an AI agent running a fixed-seed 365-day season through the public tool surface. No live model provider was invoked.

## Verdict

**READY-WITH-GAPS.** The suspected seam ("sensor bought and scored as capital but the tightened multiplier never reaches advice") is **not present** in the current source. `buy_sensor` is registered, exposed, routed, debits cash, and persists the device in both the info-network list and the public sensing mirror. The multiplier reaches scouting, strip trials, imagery, paid advice and irrigation advice; sensor capital is a live reconciled NAV bucket. The remaining gaps are observability and robustness: the main status view never surfaces sensor state or its noise factor, its always-on forecast bands stay at unowned-sensor width, the sensor has two state stores with no cross-store invariant, and capital cliff-edging to zero at expiry has no disposal posting.

Evidence labels used below: **source-verified** = read in this checkout; **doc-intent** = `lat.md` contract; **runtime-probed** = none (operator forbade tests/dispatcher probes). All findings cite a file/symbol pair with its live-caller chain.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Catalog, `buy_sensor`, `get_sensors` and `get_info_network` are reachable; the main observation surfaces subscriptions but no sensor line. |
| 2 | Purchase | [02-purchase.md](02-purchase.md) | `buy_sensor` is a real cash debit plus owner hours, with catalog-owned price/multiplier. |
| 3 | Ownership state | [03-ownership-state.md](03-ownership-state.md) | Purchase persists to `infoNetwork.sensors` and `state.sensors`; only the mirror is invariant-checked. |
| 4 | Noise tightening | [04-noise-tightening.md](04-noise-tightening.md) | `sensorNoiseMultiplier` and `moistureNoiseMultiplier` both tighten on purchase; each has live callers. |
| 5 | Advice fidelity | [05-advice-fidelity.md](05-advice-fidelity.md) | `schedule_irrigation` turns `sensorIrrigationAdvice` into a real work order, so advice changes a decision. |
| 6 | Forecast confidence | [06-forecast-confidence.md](06-forecast-confidence.md) | Dedicated forecast tools tighten bands from the owned station; the always-on observation bands do not. |
| 7 | NAV scoring | [07-nav-scoring.md](07-nav-scoring.md) | `sensorCapitalCents` lands in a reconciled `sensors` bucket; cliff-edged at expiry. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Static caller chains confirm the loop; no committed seed-1 A/B artifact exists for sensors. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings with exact file/symbol fixes.

## Scope

In scope: orientation → purchase → ownership → noise → advice → forecast → NAV → settlement for owned sensors. Out of scope: subscriptions and consultations except where the owned sensor changes their fidelity, farm home life and succession, and all test/CI execution (forbidden by the operator).
