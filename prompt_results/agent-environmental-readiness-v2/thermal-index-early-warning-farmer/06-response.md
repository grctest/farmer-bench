# 6. Response

Do warning-driven actions mutate herd state before damage occurs?

**Status: works (source-verified).**

## The actions a warned agent can take

| Warning | Action | Tool / argument | State mutation | Cost | Tick consumer |
|---|---|---|---|---|---|
| `heatDanger` / layer, broiler, feedlot heat alert | stand up shelter | `manage_livestock` `action: shelter`, `shelterKind: windbreak|shelter|barn` | persists `HerdState.shelterKind` | 8,000 / 22,000 / 60,000 cents one-time | `mitigateThermalLoad` + `heatFactorForHerd` + `shelterThermalRelief` |
| `heatDanger` | ventilation | `manage_livestock` `action: microclimate`, `airflowHours: 0..24` | persists `ventilationAirflowHours` | 4,000 cents | `heatIntakeFactor` (+0.12 at full 16 h) |
| `heatDanger` | cooling water | `manage_water_ops` / `waterReserveL` | water reserve & trough state | priced | `waterAvailable` (-0.1 in `heatIntakeFactor`) |
| `coldDanger` | shelter / windbreak | same `shelter` action | `shelterKind` | same | `shelterThermalRelief.coldFactor` |
| `coldDanger` | trough heating | `manage_water_ops` install heater | heating seam | priced | `waterFreezeFraction`, `heatedTroughs` |
| `coldDanger` | bedding / newborn care | `manage_livestock` `action: microclimate` (`brooderTempC`, `creepZoneWarmed`) | persists microclimate | 2,000–3,000 cents | thermoregulation; `assessColdWetNewborn` |

Key sources:

- `shelterFollowup` — `src/farmbench/tools/livestock/registry-livestock-followups.ts:1000`:
  validates `open|windbreak|shelter|barn`, checks cash, posts a ledger debit
  (account `repairs` → `cash`) and writes `HerdState.shelterKind`.
- `microclimateLivestock` — `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1211`:
  validates `airflowHours` 0..24, charges 4,000 cents, writes
  `ventilationAirflowHours`.
- `shelterThermalRelief` — `src/farmbench/engine/livestock-ration.ts:1185`:
  `barn` heat 0.5 / cold 0.1; `shelter` 0.6 / 0.35; `windbreak` 0.8 / 0.6.
- `mitigateThermalLoad` — `livestock-ration.ts:1077`: splits the heat and cold
  legs and scales each by the shelter factor.
- `heatFactorForHerd` — `livestock-ration.ts:1023`: adds airflow, density,
  water and shorn-fleece levers.
- The tick reads `herd.shelterKind` and `herd.ventilationAirflowHours` every
  pass in `thermalReserveForHerd` (`livestock-tick.ts:217`).

## Does the mutation actually change the outcome?

Yes. The shelter seam feeds three tick outcomes: `thermalHealthPenalty`,
`thermalMortality`, and `thermalFactor`; `thermalFactor` in turn changes
`gainMultiplier`, `yieldMultiplier`, `mortalityRate` and the Night
`heatLossCents` (`livestock-tick.ts:895`). An unmanaged (`open`) herd keeps the
legacy dynamics exactly, so the marginal value of the action is attributable to
the shelter state, not a global multiplier.

## Timeliness

- The action is available in the morning/afternoon/evening phases and the
  thermal loss settles at Night, so an agent that reads the same-day
  `heatDanger`/`coldDanger` flag in the morning can act before the loss.
- The shelter action is a one-time capital payment, so it is buyable before the
  season if the agent reads the season forecast.

## What is broken or missing

- **Cold alerts are post-Night** (Medium): the `COLD_STRESS_DANGER` notice
  cannot pre-empt the load it describes. The pre-Night signal is the boolean
  only.
- **No per-warning tool hint on the booleans** (Medium): the observation field
  carries no `enablingTool`, so a model reading the herd block must know that
  `manage_livestock action:shelter` is the relevant response.
- **No explicit "cooling" action specific to heat danger** (Low): the agent can
  buy shelter/ventilation/water, but there is no single `` `manage_livestock
  action:heat_protect` `` verb with a suggested sequence; it is assembled from
  three different tools.
- **`shelter` is a herd-level mutation with no per-tick expiry**; once bought it
  persists all year, which is fine for the reward but means the "warned vs
  unwarned" edge is a one-time 22,000-cent decision, not a recurring response.

## Fix

Add an `enablingTool` on the danger booleans and a cold-window forecast alert
(F-3, F-4). Optionally add a single `manage_livestock action:heat_protect`
wrapper that sequences shelter + airflow + water and returns the priced quote.
