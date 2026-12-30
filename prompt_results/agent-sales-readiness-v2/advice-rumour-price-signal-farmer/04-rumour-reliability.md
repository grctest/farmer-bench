# 04 — Rumour reliability: do `RUMOUR_RELIABILITY` and `seededBriefingRumours` reach the agent?

**Requirement:** `RUMOUR_RELIABILITY` must apply published reliability bands and `seededBriefingRumours` must actually emit them on a live path.

## What works (source-verified + runtime-probed)

`src/farmbench/engine/info-network.ts#RUMOUR_RELIABILITY` publishes:

| tag | reliability |
|---|---|
| `price` | 0.45 |
| `local_yield` | 0.6 |
| `elevator_queue` | 0.7 |
| `contractor_availability` | 0.65 |
| `land_equipment_sale` | 0.75 |
| `programme_deadline` | 0.5 |
| `weather_claim` | 0.35 |

Live path: `src/farmbench/tools/registry/observe.ts` (`get_observation` hunk) imports `seededBriefingRumours` and returns `rumours: seededBriefingRumours(seed, yearIndex, observedDay, undefined, state.market)` as a top-level observation field. On seed 1 day 1 the observation returned 7 items, one per `BRIEFING_RUMOUR_TAGS` entry:

- `price`: reliability 0.45, confidence 0.38, evidenceStrength 0.850099…
- `local_yield`: reliability 0.6, confidence 0.34
- `elevator_queue`: reliability 0.7, confidence 0.03
- `contractor_availability`: reliability 0.65, confidence 0.57
- `land_equipment_sale`: reliability 0.75, confidence 0.68
- `programme_deadline`: reliability 0.5, confidence 0.07
- `weather_claim`: reliability 0.35, confidence 0.02

Evidence: `probes/probe-orientation.seed1.out` (`observationRumours`).

`rumourItem` sets `confidence = round(reliability * seedDraw * 100) / 100`, publishes `reliability`/`calibratedReliability`/`evidenceStrength`, measures `stale = observedDay - claimDay > 2`, and always sets `stateChange: false`. The `price` rumour additionally attempts a grounded directional claim (`seededPriceRumourClaim`) only when the `market.closeHistory` holds at least two closes at/before the claim day.

Determinism: two consecutive `get_observation` calls on the same seed/day returned byte-identical `rumours` JSON (`probes/probe-rumour-and-delivery.seed1.out` `RUMOUR_DETERMINISM.identical: true`).

## What is broken or missing

### Price claims need two recorded closes and a recent claim day (Info, by design)

- On day 1 there is no `closeHistory`, so the `price` rumour has no `claim` (`probes/probe-orientation.seed1.out` `observationRumours`).
- On day 3, seed 1's price rumour drew `claimDay: 0` (stale) and still had no claim because no closes existed at/before day 0 (`probes/probe-rumour-and-delivery.seed1.out` `AFTER_DELIVERY_OBSERVATION.priceRumour`). Later days with at least two closes and a claim day ≥ day 2 can produce a claim.
- Other tags remain trust metadata only; `lat.md/information-programs.md` already documents this.

### `rumourTruthRate` documentation drift (Info)

See F5 in `findings-and-fixes.md`: the deprecated alias has no live callers, while the docs still describe it as setting truth frequency.

## Live-caller chain

`RUMOUR_RELIABILITY` → `rumourReliability` → `rumourItem` / `seededPriceRumourClaim` → `seededBriefingRumours` → `tools/registry/observe.ts` (`get_observation`) → observation `rumours`.

## Verdict for this stage

**Works.** Published reliability bands are applied on the live `get_observation` path and the briefing is deterministic for a fixed seed.
