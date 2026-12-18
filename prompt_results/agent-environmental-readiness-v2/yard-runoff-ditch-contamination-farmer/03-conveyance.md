# Stage 3 — Conveyance: do the waterway helpers carry the routed mass?

**Lens question:** does `waterwayConveyanceShare` and `waterwaySedimentLossKgHa` carry
the routed mass into the waterway?

**Verdict: HALF.** The *field* waterway sediment curve is live and conveyance-aware,
and its result is consumed in real settlement (a source-verified resolution since the
prior audit). But it is a separate chain from `yardRunoffRouting`: the yard-routed
nutrient/effluent mass is **never accumulated into** the waterway load. So "carry the
routed mass into the waterway" is false for this lens.

## Intent from the design docs

`lat.md/land-water.md#Drainage` (lines 43-47) lists `waterwaySedimentLossKgHa` among
the "price failure and erosion" helpers, and notes the optional yard runoff seam
feeds nutrient loss into contamination risk. The two are described as distinct seams.

## What the code does

**Conveyance share.**
`src/farmbench/engine/tile-drainage.ts#waterwayConveyanceShare` (362-366):

```
condition = clamp(waterwayCondition ?? 1, 0, 1)
return clamp(waterwayFraction * 8 * condition, 0, 1)
```

A maintained, wide grassed waterway carries more flow without gullying.

**Sediment curve.**
`waterwaySedimentLossKgHa` (619-637):

```
exposure = 1 - clamp(waterwayFraction) * clamp(waterwayCondition ?? 1)
return round(clamp(rainMm * slopePct * 2 * exposure, 0, 5000))
```

**Live field seam.**
`waterwaySedimentLossForField` (644-659) calls the curve and discounts it by
`(1 - 0.25 * conveyance)`, i.e. the conveyance share reduces loss by up to 25%.

**Real settlement consumer.** `src/farmbench/engine/agronomy.ts:1508-1540`:

```
waterwaySedimentKgHa = managedField && drainage?.tileInstalled === true
  ? waterwaySedimentLossForField({ field: drainage, runoffMm: runoffDepthMm, slopePct })
  : 0
erosionLossKgHa = erosionRateKgHa + waterwaySedimentKgHa
nightlySoilLossKgHa = phase === 'night' ? erosionLossKgHa / 365 : 0
applyErosionSoilDebit(cropNutrients.soil, ...)
```

So the conveyance-aware sediment is a genuine nightly soil debit, not an orphan. It is
also exposed read-only by `get_drainage_risk`
(`src/farmbench/tools/registry/observability.ts:2474-2513`, `sedimentLossKgHa` at 2509).

**The missing join.** Grep confirms `waterwaySedimentLossForField` has exactly two
callers: the agronomy settlement above and the observability readout. Neither accepts
or consumes `YardRunoffRouting`, `contaminationRisk`, or any routed nutrient mass.
`yardRunoffRouting` is called only inside `drainageNightEffects`
(`tile-drainage.ts:777-784`), whose result is used in `advanceDrainageNight` solely to
collect `routedFieldIds` for a notice (`automation.ts:346,373`) — it never writes
sediment, nutrient or waterway state. The two chains are disjoint.

## What works

- `waterwayConveyanceShare` and `waterwaySedimentLossKgHa` are bounded, validated and
  deterministic; a better waterway measurably loses less soil and carries more flow.
- The result is consumed in live Night settlement and in an agent-facing readout.

## What is broken / missing for an AI agent

1. **[Medium]** The yard-routed mass is not an input to either the sediment curve or
   the agronomy erosion term, so a routed yard does not raise waterway sediment or a
   contamination load — the lens's "single conveyance share" has no physical carrier.
2. **[Medium]** `drainageNightEffects` returns `yardRunoff` but only the `decayed`
   field and `pondDepthMm` are persisted (`automation.ts:374-380`); the routed risk is
   discarded after the notice.
3. Observation shows waterway sediment but nothing linking it to a yard route, so an
   agent cannot reconcile the two even if routing were enabled.

## Fix (file/symbol level)

- When `effects.yardRunoff.routedToDitch` is true, fold its load into the waterway
  chain: add a `routedNutrientKgHa`/`routedSedimentKgHa` term to `DrainageNightEffects`
  and have `agronomy.ts` add it to `erosionLossKgHa` (or a dedicated contamination
  bucket) alongside `waterwaySedimentLossForField`.
- Alternatively, extend `waterwaySedimentLossForField` with an optional `routedLoadKgHa`
  input sourced from `runoffForField` and pass it from the agronomy Night settlement;
  keep the curve bounded.
- Persist the routed share on field drainage state so `get_drainage_risk` and
  `get_erosion_status` can display the yard contribution next to waterway sediment.

**Findings:** F5 [Medium]; complements F1/F2.
