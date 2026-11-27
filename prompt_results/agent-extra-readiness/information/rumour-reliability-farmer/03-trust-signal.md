# Stage 3 — Trust signal

**Question:** do `RUMOUR_RELIABILITY` and `rumourTruthRate` produce a per-rumour trust value an agent can read and weigh?

**Source-verified — yes.** `src/farmbench/engine/info-network.ts#rumourReliability` (lines 177-183) looks up the published band in `RUMOUR_RELIABILITY` (0.35 weather_claim → 0.75 land_equipment_sale). `#rumourTruthRate` (lines 148-153) clamps a seeded draw to `[0,1]`. `#rumourItem` (lines 208-232) multiplies them: `confidence = round(reliability × draw × 100)/100`, and publishes that value on each delivered `RumourItem`.

The live chain is `get_observation → seededBriefingRumours → rumourItem → rumourReliability/rumourTruthRate`, so every briefing carries a per-tag number the agent can rank by. `RUMOUR_RELIABILITY` itself is only referenced inside `info-network.ts` (via `rumourReliability`), but it is not dead — it is consulted on every call.

**Nuance:** `confidence` averages roughly half the published band because the draw is uniform in [0,1]. An agent weighting strictly by the band would systematically over-trust. `stateChange: false` is correctly always false — rumours never mutate state.

**Verdict:** functional trust signal. No high/medium finding; the scaling nuance is informational.
