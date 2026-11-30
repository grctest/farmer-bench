# Stage 6 — Settlement

## What the agent needs

The extreme's effects must flow into harvested bushels, revenue and any disaster assistance where applicable.

## What works

- Heat-killed stands settle at ~0 via the failed-stand path (`agronomy.ts:1399-1412`); flowering heat reduces `dailyQualityProduct` and therefore `biologicalYield` (`yield.ts:28-33`). [source-verified]
- `get_disaster_campaign` exposes active stages and compound factor for incident response; disaster-aid paths exist in the wider engine. [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Yield and harvest`, `lat.md/events-markets.md#Markets and risks#Events`. [source-verified]

## What is broken or missing

- With the dome trigger unreachable (D-01) and severity uncorrelated to crop stress (D-03), no settlement consequence is actually produced by a dome on the audited seeds. [runtime-probed][source-verified]

## How to fix

After D-01/D-02/D-03, assert a seeded dome changes harvested bushels and revenue, and that any applicable assistance is posted once.

## Renewal (current source)

Stage is functionally wired but inert on the audited seeds: heat-kill and flowering quality reach `biologicalYield` (`agronomy.ts:1399-1412`, `yield.ts:28-33`), and severity/compound now reach crop stress, but the dome cannot fire from weather (F1) with no multi-day injection (F2), so no settlement consequence is produced.
