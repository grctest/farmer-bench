# 05 — Frost protection and winterisation

**Docs:** `lat.md/land-water.md#Irrigation hazards and frost`. **Source:** `engine/water-rights.ts:677` (`winterisationStatus`), `:709` (`burstPipeOutcome`), `:902` (`frostPlantingGate`), `:1007-1019` (`frostProtectionOutcome`), `:1466` (winterisation in observation). Evidence `S`,`R`.

## Runtime probe (`R`)

```
frostProtectionOutcome({forecastMinC:-2, protectedCrop:true}) -> survivalFactor 0.85, cost 18000
frostProtectionOutcome({forecastMinC: 3, protectedCrop:true}) -> survivalFactor 0.70, cost 18000
frostProtectionOutcome({protectedCrop:false})                -> survivalFactor 1, cost 0
```

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| `frostPlantingGate` override | gated by forecast, state-derived | guarded |
| Frost protection outcome cap | `Math.min(1, 0.5 + lift)` = 0.85 worst case | guarded (bounded) |
| Winterisation deadline | `winterisationStatus` published in observation (`:1466`) | guarded |
| Burst pipe charge / block | `burstPipeOutcome` + `enablingTool:'repair_burst_pipe'` (`:790,806`) | guarded |

## Gap

The 0.85 cap is not published in the tool response (`manage_water_ops` frost-arm) nor in `lat.md/land-water.md`, so an agent may treat frost protection as full insurance. See F-2.
