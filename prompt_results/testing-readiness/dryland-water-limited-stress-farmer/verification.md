# Verification log - dryland / water-limited stress farmer

## Probes executed

Play CLI, seed 1, from `/workspace/farmer-bench`:

```
bun src/farmbench/cli.ts play --seed 1 --commands '[
  "call {\"name\":\"get_water_status\",\"args\":{}}",
  "call {\"name\":\"buy_water_right\",\"args\":{\"fieldId\":\"F-001\",\"sourceId\":\"river_surface_right\",\"years\":1}}",
  "call {\"name\":\"test_well\",\"args\":{\"fieldId\":\"F-001\"}}",
  "call {\"name\":\"get_water_status\",\"args\":{}}",
  "quit"
]'
```

Recorded: opening rights/wells empty and 0 mm capacity; river purchase at 282,000c giving 80 ML / 315 LPM with the misleading regression warning; well test at 25,000c; post-purchase 2.802 mm/day capacity and 80,000,000 L remaining.

## Verified by reading source only (runtime not re-probed)

- `checkIrrigationFeasibility` gate order and codes; `wellCapacityMm`; drought availability; caller-input refusal keys.
- `remainingMlForRight` vs the status `remainingLitres`; `pumpedTodayLitres` subtraction.
- `setVariableIrrigation` bounds and per-zone settlement.
- Water-operations frost arm/Night resolution, pivot service, stock water, drainage outlet.
- Tile drainage, failed-infrastructure gating, power outage behavior.
- Winterisation, burst-pipe, frost planting/protection constants and gates.
- `soil.ts#waterStress` -> `legacyWaterQuality` -> `etWaterQualityFactor` min cap; `etDeficitYieldFactor`; the advisory `yield.ts#waterStress` alias.
- Prevented-planting claim requirements and dedupe key.

## Not executed

- No full or partial scored season (dryland or otherwise); profitability stays open (D8-6).
- No `bun test`, coverage, golden, `check` chain or benchmark script.
- No live model provider.
- No phases/Night ticks for the scheduling, drainage, frost or burst actions (each would need a tick on the 1 m grid).
