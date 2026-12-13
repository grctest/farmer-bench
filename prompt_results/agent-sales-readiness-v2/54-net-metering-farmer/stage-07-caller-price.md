# Stage 7 - Caller price: is a caller-supplied price rejected and the engine quote used?

## What the docs intend

`lat.md/enterprise-economics.md`: price comes from the catalog-backed power tariff, never from a sale caller. `settlePowerExport` accepts "no caller price or kWh".

## What the source does

`settlePowerExportTool` (`tools/registry/diversification.ts:99-140`):

```
const quote = powerExportQuoteCents(state);
const ignoredArgs = ['priceCents', 'tariffCentsPerKwh', 'exportKwh']
  .filter((key) => input[key] !== undefined);
...
const result = settlePowerExport(state, state.clock);
```

`powerExportQuoteCents` (`power-system.ts:596-616`) derives `exportableKwh` from `power.exportMeterKwh` and the tariff from `catalogPowerPrices` (`power-system.ts:68-86`, defaults 8 c/kWh export, 8 c/kWh buy). The settlement engine never reads the caller's price or kWh; the response echoes them back under `ignoredArgs`. Tool descriptions state that caller price and quantity arguments are ignored (`diversification.ts:306`, `:318`).

## Assessment

The authoritative half is correct: the engine quote is used and no caller value can move the credit. The gap (F3, low) is that the arguments are silently ignored rather than refused. The input schema for these tools declares no price/kWh keys, so strict schema validation would normally reject them, but the handler reads them from `asRecord(args)` and reports `ignoredArgs` instead of returning `VALIDATION_ERROR`. Compare `buy_water_right`, which also reports ignored args (`tools/registry/water.ts:361`), and `REJECTED_PRICE_ARG_KEYS` in `input-schema-fallbacks.ts:770` - the codebase distinguishes "rejected" from "read-only ignored" and this tool sits in the latter bucket.

Runtime status: not re-probed.
