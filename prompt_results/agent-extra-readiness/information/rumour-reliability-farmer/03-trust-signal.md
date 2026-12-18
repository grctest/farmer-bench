# Stage 3 — Trust signal

**Question:** do `RUMOUR_RELIABILITY` and `rumourTruthRate` produce a per-rumour trust value the agent can actually read and weigh?

**Docs:** `lat.md/information-programs.md#Advice and rumours` lines 13, 15 (line 13 claims `rumourTruthRate` "sets truth frequency"; line 15 says reliability bands run 0.35–0.75 and `RumourItem` publishes `reliability` and `evidenceStrength` beside `confidence`), `lat.md/web-client.md` line 924 (published band, never a hidden draw).

## What works (source-verified)

- `src/farmbench/engine/info-network.ts#RUMOUR_RELIABILITY` (lines 169–178) is a closed tag→band table: price 0.45, local_yield 0.6, elevator_queue 0.7, contractor_availability 0.65, land_equipment_sale 0.75, programme_deadline 0.5, weather_claim 0.35. `#rumourReliability` (lines 180–187) returns the band and throws on an unknown tag.
- `src/farmbench/engine/info-network.ts#rumourItem` (lines 232–259) publishes `reliability` and its alias `calibratedReliability` (both the band), plus `confidence = round(reliability * draw, 2)` (line 250) and `evidenceStrength = draw` (line 253). `TownBoardRumour` mirrors this with `reliabilityBasis: 'published-tag-band'` and `trackRecord: 'not-recorded'` (lines 729–755, 761–788). The agent can read a per-rumour numeric trust field from `get_observation.data.rumours`.
- The band is *used* inside generation: `#seededPriceRumourClaim` decides accuracy with `uniform(...) < rumourReliability('price')` (line 306), so a price claim matches the recorded closes with probability 0.45. This is a consumer of the band, but only for producing the posted claim text.

## What is broken or missing for an AI agent

- **`rumourTruthRate` has no live consumer.** It is `export const rumourTruthRate: typeof clampRumourDraw = clampRumourDraw;` with `@deprecated` (lines 145–157). Grep over `src/` shows it referenced only from `src/farmbench/public/engine.ts`, `public/engine-misc.ts` and `api-manifest.json` — i.e. published barrels and the manifest. No tool, engine system, or work order calls it. `lat.md/information-programs.md` line 13 nonetheless says it "sets truth frequency", which is false: the price-claim truth frequency is actually `rumourReliability('price')` inside `seededPriceRumourClaim`.
- **The band never weights a decision.** No work order, gate, sale multiplier, or settlement reads `RumourItem.reliability`, `calibratedReliability`, `confidence`, or `RumourPriceClaim.direction`. The only consumers of the rumour array are the observation append (`observe.ts#get_observation` line 351) and the dashboard (`townBoardRumours`). The trust signal is therefore readable but inert — exactly the "published helper with no decision consumer" pattern the prompt treats as a finding.
- **`confidence` conflates the band with the seeded draw.** `confidence = reliability * draw` (line 250) while `evidenceStrength` is the raw draw. An agent that treats `confidence` as calibration gets a product of a prior and a reproducibility key; the code comment at lines 199–203 explicitly warns the draw is "not calibrated evidence", but the field name invites misuse. The band alone (`calibratedReliability`) is the calibrated field.
- **No track record exists.** `TownBoardRumour.trackRecord` is hard-coded `'not-recorded'` (line 747); nothing persists claim-vs-realized outcomes, so the prior can never be updated. The prompt's premise that reliability "grades source quality" has no empirical feedback loop.

## Fix

1. Delete `rumourTruthRate` or rename it to a real consumer-facing helper and wire it into the price-claim draw (`seededPriceRumourClaim` line 306 currently calls `rumourReliability('price')`). Correct `lat.md/information-programs.md` line 13 so it no longer claims this alias "sets truth frequency".
2. Publish `confidence` as the band itself (or a band-qualified label such as `bandScaledDraw`) and keep the seeded draw only in `evidenceStrength`; this prevents an agent from mistaking a draw for calibration.
3. Name one live decision consumer for the band: e.g. pass `reliability`/`confidence` into an `adviceSalePriceMultiplier`-style bounded decision, or a seeded elevator-queue/contractor-availability modifier, so a rumour can change a work order or quote. Until then, disclose in the tool output that the band is an unvalidated prior.
4. Persist a bounded claim-outcome record and publish a rolling hit rate to replace `trackRecord: 'not-recorded'`.

**Evidence labels:** source-verified (symbols/lines above); "no live consumer" is grep-verified across `src/` for the named fields and the alias. No runtime probe.
