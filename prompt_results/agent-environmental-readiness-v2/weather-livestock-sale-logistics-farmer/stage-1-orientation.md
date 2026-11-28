# Stage 1 — Orientation (weather–livestock sale logistics)

## Intent

`lat.md/events-markets.md`, `lat.md/marketing-channels.md` and `lat.md/weather.md` intend that the agent sees sale-ready animals, the processor pickup schedule, channel terms and pickup risk before confirming a sale.

## Verified implementation

- `get_herd_status` finds the next due `processing` item, sorts by absolute ordinal (`foundation.ts:226-242`), and computes `processorPickupRisk` from the **forecast** via `dailyWeather(seed, dueDay)` (`:243-262`): `precipExcess = (precipMm - 8)/20`, `heatExcess = (tMaxC - 32)/8`, `forced = precipMm >= 28 || tMaxC >= 35`, mapped to `low|medium|high`. `source-verified`.
- `processorPickupDue` is published alongside the risk (`foundation.ts:535`). `source-verified`.
- Historic misses remain a separate field `pickupMisses` (`foundation.ts:429`). `source-verified`.

## Verdict

**Works.** The prior high-severity "no forward risk" finding is resolved. An agent can see tomorrow's forecast 30 mm rain as `high` risk before committing a `channel: 'processor'` sale.
