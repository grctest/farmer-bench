# Validation evidence — file-size modularization

Captured 2026-11-28:

```
$ node [faithful reimplementation of scripts/check-file-length.ts]
Checked 10924 files; oversized now 330; baseline entries 330; removed-from-baseline 0
VIOLATIONS=12
  engine/observe-views.ts grew to 3521; baseline 3467
  tools/registry/machinery.ts grew to 3164; baseline 3119
  engine/observe.ts grew to 2874; baseline 2805
  tools/registry/finance.ts grew to 2391; baseline 2378
  engine/observe-alerts.ts grew to 2383; baseline 2377
  tools/registry/observability.ts grew to 2618; baseline 2589
  runner/dispatcher.ts grew to 1741; baseline 1697
  engine/machinery-system.ts grew to 1880; baseline 1839
  engine/state/invariants.ts grew to 1552; baseline 1537
  validity/calibration.ts grew to 1599; baseline 1590
  engine/crop-quality.ts grew to 1889; baseline 1888
  tools/registry-work-order-planting.ts grew to 1593; baseline 1591

$ node_modules/.bin/lat check
All checks passed in 31.7s   (exit 0)
$ node_modules/.bin/tsc --noEmit   (exit 0)
$ node_modules/.bin/biome check src tests scripts   (exit 0; 478 warnings)
$ command -v bun   (not found)
```

`lat.md/code-quality-improvements.md:33` corroborates the gate failure and the pre-existing cycle [committed-artifact]. No canonical `bun run file-size`, `check`, graph-gate or reference-year output exists. [runtime-probed]
