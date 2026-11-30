# Stage 5 — Response

## What the agent needs

The agent must be able to scout, replant or file insurance on damaged fields, with severity driving the decision.

## What works

- `set_field_microclimate` is bounded (±5000 m centroid, 0–3 multiplier) and writes a persisted profile (`quotes.ts:949-1041`). [source-verified]
- `observe-alerts.ts:1029-1034` raises a hail-damage alert with an enabling tool. [source-verified]
- Docs: `lat.md/tool-domains.md#Work-order tools`, `lat.md/crops.md#Crops and soil#Planting timing and weather losses`. [source-verified]

## What is broken or missing

- **H-05 (Medium):** `set_field_microclimate` has no charge or once-per-day cooldown — the state transition only writes the profile (`:1022-1038`), despite the tool description claiming it is "Bounded and priced from the engine profile helper". [source-verified] Repositioning is free, so diversification is trivially unconstrained.
- **H-06 (Medium):** `report_crop_loss` (`tools/registry/insurance.ts:245-...`) has no hail-specific basis, and `crop-zones.ts#cropWeatherStress:1468-1477` derives `replantRecommended` from emerged population/crusting only, not hail severity. [source-verified]

## How to fix

Add a bounded reposition charge/cooldown; accept `hailDamagePct` as a claim basis and add `hailReplantRecommended` from `deathCause === 'hail'`.

## Renewal (current source)

Stage remains partial: `set_field_microclimate` (`quotes.ts:949-1041`) still writes centroid/multiplier with no charge or cooldown (F3), and scouting/replant decisions ignore hail severity (F4). The enabling hail-damage alert is live.
