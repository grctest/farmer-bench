# Stage 1 — Orientation

**Question:** can the agent see hot/wet signals, fly/lameness pressure, and footbath/shear status before penalties land?

**Design intent:** `lat.md/livestock-systems.md#Welfare and husbandry` says heat/fly/bedding hazards are never opt-in; `lat.md/weather.md#Daily weather` is the seeded-day authority.

**Source-verified surfaces (no runtime probe run):**
- `src/farmbench/engine/observe.ts:914` declares a per-herd `flyRiskBand`; `src/farmbench/engine/observe-views.ts:2220-2228` populates it from `isFlySeason(weatherView.tMaxC)` and `parasiteProgramme.flyControlDay` (`off | managed | high`).
- `src/farmbench/engine/observe-views.ts:2102-2124` publishes `thi`, `windChillC`, `heatDanger`, `coldDanger` from the same day's weather.
- `src/farmbench/engine/observe-alerts.ts:2272` maps a `PROCESSOR_PICKUP_MISSED` notice to `sell_product`; for husbandry, `careStatus` (`src/farmbench/engine/care.ts#careStatus`) supplies due/neglected care ages in `get_herd_status`.
- `src/farmbench/engine/livestock-husbandry.ts:758-759` (`isFlySeason(tMaxC >= 27)`) and `:409,434` (`wetMonth = weather.precipMm > 3`) are the actual penalty gates; both derive from `weatherForRunDay` at `:186-197`.

**Traced caller chain:** `createLivestockSystem.run` → `advanceHerdForTick` (`livestock-tick.ts:722`) → `herdDiscipline` (`livestock-husbandry.ts:156`) → `programmePenalties` (`:385`/`:421`) → `dHealth`, `dMortality` (`livestock-tick.ts:743-744`) → `settleMortality` + condition drift (`livestock.ts:294`).

**Assessment:** Partially exposed. Fly band and thermal indices reach observation; there is **no wet-month lameness band** in the observation view (only the `flyRiskBand` field exists), so an agent cannot see lameness pressure building before the nightly health penalty. Footbath/shear recency are derivable only by reading `get_herd_status` care ages.

**Fix:** add a `lamenessRiskBand` to the herd observation derived from `weather.precipMm > 3` and `footbathOrdinalFor(herd)` so the penalty is forecastable.
