# 03 — Trust signal

**Stage question:** do `RUMOUR_RELIABILITY` and `rumourTruthRate` produce a
per-rumour trust value the agent can actually read and weigh?

## What works

- `RUMOUR_RELIABILITY` (`info-network.ts:170`) is a closed per-tag table:

  | tag | reliability |
  |---|---|
  | `weather_claim` | 0.35 |
  | `price` | 0.45 |
  | `programme_deadline` | 0.50 |
  | `local_yield` | 0.60 |
  | `contractor_availability` | 0.65 |
  | `elevator_queue` | 0.70 |
  | `land_equipment_sale` | 0.75 |

- `rumourReliability(tag)` (`info-network.ts:181`) throws for an unknown tag and
  is called by `rumourItem` and by `seededPriceRumourClaim` for the price truth
  draw.
- Each delivered `RumourItem` exposes `reliability`, `calibratedReliability`,
  `confidence`, `evidenceStrength`, `observedDay`, `claimDay`, `stale` and
  `stateChange` (`info-network.ts:190-228`) — readable directly from
  `get_observation`.

## Runtime probe (seed 1)

- Day-1 `price` rumour: `reliability: 0.45`, `calibratedReliability: 0.45`,
  `confidence: 0.38`, `evidenceStrength: 0.8501`.
- `rumourReliability('price') = 0.45`.
- `rumourTruthRate(0.5) = 0.5`, `clampRumourDraw(0.5) = 0.5`, and
  `rumourTruthRate === clampRumourDraw` is `true`.
- `RUMOUR_RELIABILITY` is **not** copied into the price claim's direction
  field; the direction is pre-drawn using `uniform(...) < rumourReliability('price')`
  inside `seededPriceRumourClaim` (`info-network.ts:308-311`).

## What is broken or missing for an AI agent

1. **`rumourTruthRate` is not a truth rate and has no live caller.**
   It is declared as `@deprecated` alias of `clampRumourDraw`
   (`info-network.ts:156-157`), re-exported from the public engine and
   `api-manifest.json`, and called nowhere in `src/`. It cannot produce a
   per-rumour trust value. Meanwhile `lat.md/information-programs.md:13` says
   "`rumourTruthRate` sets truth frequency", which is incorrect: the actual
   truth draw is the inline `rumourReliability('price')` at
   `info-network.ts:308`.
2. **`confidence` is a draw-scaled band, not a probability.**
   `confidence = round(reliability * draw)` (`info-network.ts:246-249`) where
   `draw` is a uniform 0..1 reproducibility key. Its expected value is
   `reliability/2`, so the field systematically under-reports the tag band and
   can be `0.00` (e.g. day-30 `price` confidence was `0` with `reliability
   0.45`). An agent weighing `confidence` will discount correct tags.
3. **The band is a published prior, not a calibrated hit rate.** The town
   board readout explicitly labels it `reliabilityBasis: 'published-tag-band'`,
   `trackRecord: 'not-recorded'` (`info-network.ts:830-835`). No outcome is
   persisted, so an agent cannot learn that, e.g., `weather_claim` is actually
   below 0.35.

## Fixes

- Remove `rumourTruthRate` from `public/engine.ts`, `public/engine-misc.ts`
  and `api-manifest.json`, and change
  `lat.md/information-programs.md` §Advice and rumours to name
  `RUMOUR_RELIABILITY` / `rumourReliability` as the truth-frequency source. Or,
  if backwards compatibility is required, implement
  `rumourTruthRate(tag: RumourTag): number` returning `rumourReliability(tag)`
  and use it inside `seededPriceRumourClaim`.
- Deprecate or rename `RumourItem.confidence` (or make it an alias of
  `calibratedReliability`) so the agent-facing field is not a random draw;
  leave `evidenceStrength` as the explicitly-documented draw.
- Optional: persist a confirmed/contradicted marker on each rumour at the next
  close so `trackRecord` can eventually be populated; until then the docs
  should say "prior, not measured".

## Evidence

- `source-verified`: `info-network.ts:149-187`, `info-network.ts:232-259`,
  `info-network.ts:261-326`, `lat.md/information-programs.md:13`.
- `runtime-probed`: P2, P3 in [verification.md](verification.md).
