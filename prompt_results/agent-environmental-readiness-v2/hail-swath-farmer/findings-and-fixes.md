# Findings and fixes - hail-swath farmer

Severity-ranked. Evidence classes: **source-verified** (file/symbol read in this tree), **committed-artifact**, **not re-probed**. No runtime probes were authorized.

Counts: **High 3, Medium 4, Low 4.**

| Id | Severity | Summary |
|---|---|---|
| HS-01 | High | `hailDamagePct` stored 0..100 but read as 0..1 (and multiplied by 100 again for flowers) |
| HS-02 | High | Out-of-swath fields take the 0.3 background share, equal to the in-band edge |
| HS-03 | High | Microclimate exposure/geometry is a free, caller-controlled dial |
| HS-04 | Medium | Two independent hail-swath geometry authorities |
| HS-05 | Medium | Three disagreeing hail severity tables |
| HS-06 | Medium | No hail in forecast; one-day watch at most |
| HS-07 | Medium | Zoned stands never persist hail damage |
| HS-08 | Low | Hail alert message prints the percentage 100x too large |
| HS-09 | Low | Hail counterfactual lenses are yield proxies, not swath evidence |
| HS-10 | Low | Active hail severity read is first-match on overlapping events |
| HS-11 | Low | `get_field_microclimate` (the alert's enabling tool) shows no hail exposure |

## HS-01 - `hailDamagePct` stored 0..100 but read as 0..1

- **Evidence:** source-verified. Writer `agronomy.ts` (`hailDamagePct: (1 - hailQualityFactor) * 100`). Readers: `observe-alerts.ts` (`>= 0.2`), `observability.ts` (`>= 0.35` twice), `crop-zones.ts` (`>= 0.35`), `crop-quality.ts` (passes `hailDamagePct * 100` into `evaluateFlowerQuality`).
- **Why it matters:** every hail hit clears the alert and replant thresholds, severity cannot rank fields, and flower lots collapse to cull. The same pattern exists for `frostDamagePct`.
- **Exact fix:** keep the persisted field as a percentage (its name says Pct) and divide by 100 at every comparison and before `evaluateFlowerQuality`, or store a 0..1 share and rename to `hailDamageShare`/`frostDamageShare` with the type and all readers updated. Add a test pinning 21% -> no replant and 40% -> replant.
- **Positive regression:** a 21% hit does not recommend replant while a 40% hit does, and the flower grade for 21% is a normal discount.
- **Negative regression:** a 0% hit still produces no telemetry key and no alert; frost overlay magnitude for an equal percentage is unchanged.

## HS-02 - Out-of-swath fields take the 0.3 background share

- **Evidence:** source-verified. `agronomy.ts` (`HAIL_BACKGROUND_INTENSITY_SHARE`, `hailRegionalIntensity * 0.3`), `crop-kill-gates.ts#HAIL_BACKGROUND_INTENSITY_SHARE` (0.3), `weather.ts#hailSwathIntensity` (weakest in-band = 0.3).
- **Why it matters:** the swath edge and the outside world are priced identically, so fields kilometres away are damaged like the band boundary; only the core is distinguishable. The background branch also skips `hailRiskMultiplier`.
- **Exact fix:** drop the background share to zero (or make it an explicit opt-in run flag) or scale it by distance from the swath and keep it strictly below the in-band minimum; apply the exposure multiplier consistently in both branches; align the comment with settlement.
- **Positive regression:** a field 5 km from the swath has zero hail damage and no kill while a core field is damaged.
- **Negative regression:** a field at the swath centre keeps its current intensity and a non-hail day is unchanged.

## HS-03 - Microclimate exposure/geometry is a free, caller-controlled dial

- **Evidence:** source-verified. `tools/registry/quotes.ts#setFieldMicroclimate` writes `hailRiskMultiplier` (0..3) and `locationM` (+/-5,000 m) with no ledger entry, fee or history; its description claims it is priced. Consumed at `agronomy.ts` (swath + multiplier) and `spatial/grid-tick.ts` (under the opt-in coupling).
- **Why it matters:** the agent can declare itself sheltered or exposed and slide its field across the storm track at will; the per-field multiplier and geometry become the agent's choice rather than the world's, and frost/drydown move too.
- **Exact fix:** charge a per-acre survey/registration fee and post it to the ledger, or limit the tool to unplanted fields, once per field-year, and record the action in the operations log. At minimum remove the false pricing claim.
- **Positive regression:** a field's multiplier cannot be raised to 3 without a recorded cost or history entry.
- **Negative regression:** an opening field's catalog profile and `get_field_microclimate` shape are unchanged.

## HS-04 - Two independent hail-swath geometry authorities

- **Evidence:** source-verified. `weather.ts#hailSwathIntensity` (metres, 2-D wind projection, `'hail-swath'` salts 0/1/2) versus `spatial/weather-field.ts#hailSwathForDay` + `cellDelta` (field-span fraction, cosine centre shift, `grid/<field>/swath` salts 40-43).
- **Why it matters:** the stand and the grid can disagree about which cells/fields are hit, and they price damage differently (stage-weighted versus flat 0.5).
- **Exact fix:** make `hailSwathIntensity` the single geometry authority and have `hailSwathForDay` sample it at the cell location with the same wind and RNG phase; share one damage curve.
- **Positive regression:** for a fixed seed/day/field, a centre cell has `hailSwath01 > 0` exactly when field-level intensity is > 0, and the same stage-weighted damage applies.
- **Negative regression:** non-hail days stay byte-identical.

## HS-05 - Three disagreeing hail severity tables

- **Evidence:** source-verified. `crop-zones.ts#HAIL_EVENT_INTENSITY` (0.45/0.7/1), `events.ts#EVENT_SEVERITY_MAGNITUDE` (0.4/0.7/1), `events-breadth.ts#EVENT_MAGNITUDES.hail` (0.45-1.05, midpoint 0.75).
- **Why it matters:** the same storm is priced differently by crop damage, storm damage and breadth summaries; the 0.6 kill threshold sits near the disagreement.
- **Exact fix:** consolidate on `eventMagnitude('hail', severity, rawSeverity)` and delete the duplicates (thin aliases allowed).
- **Positive regression:** a high-severity hail reads the same magnitude in agronomy, structure damage and the breadth summary.
- **Negative regression:** non-hail events are untouched.

## HS-06 - No hail in forecast; one-day watch at most

- **Evidence:** source-verified. `weather.ts#forecastWeather` has no hail field; `events.ts#stagedEventNotices` lead is `max(4, ceil(duration*0.25))` ticks, 4 ticks for a 2-tick hail event.
- **Why it matters:** an agent cannot plan a vulnerable planting or pre-position a crew more than a day ahead.
- **Exact fix:** add a bounded `hailRiskPct`/categorical threat to the forecast from the same seeded event schedule, with a lead at least as long as the watch stage.
- **Positive regression:** a hail event two days out appears in the forecast and the watch notice still fires.
- **Negative regression:** non-hail days report zero and the existing forecast interval shape is unchanged.

## HS-07 - Zoned stands never persist hail damage

- **Evidence:** source-verified. `crop-zones.ts#advanceZoneTick` stamps `floweringHotDays` and `frostDamagePct` but not `hailDamagePct`; the field-level `hailIntensity` is shared by all zones.
- **Why it matters:** in the single mode every field can carry zones, so a zoned stand's hail severity is invisible to the alert, field-status and replant readers; only a failed stage signals it.
- **Exact fix:** stamp `hailDamagePct` (or the kill verdict's hail factor) on the zone stand, and resolve intensity per zone if zone-level geometry exists.
- **Positive regression:** a zoned field hit by hail exposes its damage percentage and replant recommendation.
- **Negative regression:** zone fields without hail keep identical state.

## HS-08 - Hail alert message prints the percentage 100x too large

- **Evidence:** source-verified. `observe-alerts.ts` message: `Math.round((stand.hailDamagePct ?? 0) * 100)%` while the value is already 0..100.
- **Why it matters:** a 21% hit is shown as "2100%", which misleads any agent reading the alert.
- **Exact fix:** print the stored percentage directly after HS-01 fixes the unit.
- **Positive regression:** a 21% hit reads "21%".
- **Negative regression:** the alert id and enabling tool are unchanged.

## HS-09 - Hail counterfactual lenses are yield proxies, not swath evidence

- **Evidence:** committed-artifact + source-verified. `lifecycle-drivers-environmental.ts` `hail-swath-farmer` is `cropLens(..., 160, 50, ['unhailed','hailed'])`; `paired-hail-farmer` is marked a proxy. `cropLens` applies a crop stand yield transform.
- **Why it matters:** the lens would produce the same delta with all hail code removed, so it cannot support the swath-placement claim.
- **Exact fix:** add a paired lens that arms the same hail event on the same seed for both arms, with one field inside and one outside the swath (same soil/crop/multiplier), and assert a non-zero NAV delta attributable to hail damage/stand loss.
- **Positive regression:** the lens fails if the swath damage path is disabled.
- **Negative regression:** existing proxy lanes keep their ids and values so the reference artifact stays comparable.

## HS-10 - Active hail severity read is first-match

- **Evidence:** source-verified. `crop-zones.ts#activeEventSeverity` returns the first active event with the id.
- **Why it matters:** overlapping hail events take whichever record comes first rather than the strongest; duplicate events are otherwise possible.
- **Exact fix:** reduce with `Math.max` over the severity magnitude of all active events (or dedupe hail events like the campaign guard).
- **Positive regression:** the strongest overlapping hail drives the intensity.
- **Negative regression:** a single event behaves identically.

## HS-11 - `get_field_microclimate` shows no hail exposure

- **Evidence:** source-verified. The hail alert's `enablingTool` is `get_field_microclimate`, but the tool publishes profile, local/regional weather and work windows only.
- **Why it matters:** the agent is pointed at a readout that cannot answer the question the alert raises.
- **Exact fix:** add the current swath intensity/distance for the field (read-only from the same geometry authority) and the exposure multiplier to the tool payload.
- **Positive regression:** the tool reports in-swath versus out-of-swath and the multiplier the alert refers to.
- **Negative regression:** the existing profile and weather fields are unchanged.
