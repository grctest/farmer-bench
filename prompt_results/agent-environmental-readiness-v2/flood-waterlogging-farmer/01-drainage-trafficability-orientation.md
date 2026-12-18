# Stage 1 - Drainage and trafficability orientation

Does the agent see tile capacity, pond depth and field access before it commits
work? **Mostly, but the orientation surface is split across two tools that
disagree.**

## What works (source-verified)

- `get_drainage_status` and `repair_tile` are registered by
  `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`
  (orders 60.01/60.02) and read tile condition, effective capacity, blowout
  state and storm blowout odds from persisted `FieldDrainage`
  (`src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`).
  A blown run returns `repair_tile` as its enabling tool.
- `get_drainage_risk` (`src/farmbench/tools/registry/observability.ts` lines
  ~2449-2516) publishes WFPS, pond depth, tile condition/blowout, effective
  drainage, waterway condition, blowout probability, sediment loss,
  trafficability reason and an enabling tool, for any field (drainage record
  or not).
- Field status publishes water-filled pore space, pond depth (`pondDepthMm`
  from `field.drainage?.pondDepthMm`, plus `pondedMm` when persisted) and the
  trafficability verdict from `src/farmbench/engine/soil.ts#soilTrafficabilityReason`
  (`observe-views.ts` lines ~3523-3536).
- Work windows combine smoke, lightning and trafficability in
  `src/farmbench/engine/work-windows.ts#assessWorkWindow`, with `TRAFFICABILITY`
  as a canonical code and `manage_work_windows`/`install_tile` as enabling
  tools.
- Drainage assets (ditch, culvert, lane, entrance) carry condition, due days and
  repair costs and derate drainage through
  `src/farmbench/engine/infrastructure-service.ts#drainageAssetServiceFactor`.

## Gaps for an agent

- **Pond depth is persisted but not shown by the drainage-status tool.**
  `get_drainage_status` omits `pondDepthMm` (and wet-spot fraction), while
  `get_drainage_risk` shows it. The two tools also quote different blowout
  odds: storm formula with wind vs base formula without. See finding N8.
- **No reopen forecast.** Nothing joins tile capacity, outlet state, pond depth
  and forecast rain into "this field will be underwater for N days" or "workable
  again on day D". `get_drainage_risk` gives today's state only; the 7-day
  forecast exists separately in `get_weather_forecast`.
- **Tiled fields always read pond depth 0.** The wet-spot fraction is never set
  in production, so the pond curve is identically zero on any field with tile
  (finding N1). Fields without tile never persist their pond depth at all.
- **No drainage row before tile exists.** `get_drainage_status` filters to
  fields with a drainage record, so an untiled field - the one that most needs
  an orientation read - has no row there (it does have `get_drainage_risk`).
- Blocked outlets are visible in drainage tools but not in
  `manage_water_ops action:status`, whose `outlets` list only covers
  `outletControl` fields.

## Verdict

**Exposed and functional**: drainage condition, field access and work windows
are readable before committing work. Orientation is duplicated across two
drainage tools with divergent numbers, and there is no "how long until this
field reopens" read - the main decision gap for an agent.
