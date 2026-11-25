# Stage 4 — Diversified versus concentrated exposure

**Design intent.** The prompt asks whether spreading fields changes correlated flood/dry risk at settlement — i.e. whether diversification is a decision the agent can make.

**Exposed / reachable / functional**

- The underlying physics supports it: `fieldWeather` scales rain by distance to the convective cell (`weather.ts:634-640`), so two fields at different `locationM` receive different rain on the same day; positions come from `fieldLocationFromId` or an explicit profile (`weather.ts:630`, `:670-682`). Zone-level stands also receive `fieldWeather` (`agronomy.ts:1244-1250`).
- `get_field_microclimate` publishes resolved locations, so an agent can at least *see* which fields are clustered (`observability.ts:982-1049`).

**Broken / missing for an AI agent**

- **No diversification lever.** There is no tool that writes `field.microclimate.locationM` (no writer in `src/farmbench/tools`), no field-relocation/siting tool, and positions are deterministic hashes of field IDs (`weather.ts:1132-1144`). Acquiring a new parcel via `buy_land`/auction does not publish a controllable location; the new field's position is again ID-derived.
- At ±5 km box extent and 8.5 km decay (`weather.ts:277`, `calibrated-weather.ts:239`), most ID-derived pairs sit at moderate-to-high correlation; the agent cannot choose a genuinely distant pair to exploit the low-correlation tail.
- No read tool reports pairwise correlation or a diversification score, so the agent cannot compare footprints before settlement.

**Fix.** Add a priced `set_field_microclimate` (or field-siting) tool with bounded `locationM` and a `get_spatial_exposure` read that returns pairwise distances/correlations for the portfolio, then verify that a diversified footprint lowers NAV variance in a paired scenario.
