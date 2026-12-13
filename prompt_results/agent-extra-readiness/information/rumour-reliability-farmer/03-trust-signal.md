# Stage 3 - Trust signal

Verdict: **works on the surface, bypassable in practice**. The reliability band
is published and readable; the price-claim truth draw is recomputable from the
published run seed.

## What the stage promises

`RUMOUR_RELIABILITY` and `rumourTruthRate` should produce a per-rumour trust
value the agent can read and weigh.

## What the code does

- `src/farmbench/engine/info-network.ts#RUMOUR_RELIABILITY` (173-181) pins a
  band per tag, 0.35 (weather_claim) to 0.75 (land_equipment_sale).
- `rumourReliability(tag)` (184-190) throws on unknown tags; it is consumed by
  `rumourItem` (248) - a live caller chain through
  `seededBriefingRumours` to `get_observation`.
- `rumourItem` (235-262) publishes `confidence = round(reliability*draw, 2)`,
  `reliability`, `calibratedReliability` and `evidenceStrength` (the draw).
- `rumourTruthRate` (159-160) is a deprecated alias of `clampRumourDraw`
  (152-157); it has no internal caller (only public re-exports
  `src/farmbench/public/engine.ts:779`,
  `src/farmbench/public/engine-misc.ts:91`).
- Price-claim truth: `seededPriceRumourClaim` (307-319) draws
  `uniform(seed, 'advice', observedDay, 'rumour:${yearIndex}:price:truth', 0) <
  rumourReliability('price')` to decide whether the claimed direction equals the
  actual close direction.

## What works

- Every item exposes a calibrated band and an explicit staleness flag; the
  agent can weigh trust without parsing prose.
- `evidenceStrength` is documented as a reproducibility key, not evidence
  (202-206), and equals the draw, so `confidence` is internally consistent.

## What is missing

- The seed is published (`src/farmbench/engine/run-config.ts:401-405`,
  `get_run_config` at `src/farmbench/tools/registry/foundation.ts:1210-1211`).
  An agent that knows the RNG can compute the `...:price:truth` draw and know
  in advance whether the price claim is accurate, exactly defeating the 0.45
  reliability band for that tag (finding RR-02).
- `rumourTruthRate` does not set truth frequency despite the doc sentence in
  `lat.md/information-programs.md#Advice and rumours`; the alias only clamps a
  draw (finding RR-03).

Runtime: **not re-probed**.
