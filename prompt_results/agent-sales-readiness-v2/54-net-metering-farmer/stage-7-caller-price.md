# Stage 7 — Caller price

## Question

If any power-sale tool exists, confirm a caller-supplied price is rejected and
the engine-derived quote is used.

## Source trace

- `settlePowerExportTool` (`src/farmbench/tools/registry/diversification.ts:126`)
  ignores caller `priceCents`, `tariffCentsPerKwh` and `exportKwh`. It reads
  the state quote `powerExportQuoteCents(state)` (`power-system.ts:700`), which
  resolves the tariff from `catalogPowerPrices` — never the caller — and
  reports every ignored key in `ignoredArgs`.
- The engine function `settlePowerExport(state, clock, prices?)` does not accept
  a caller price at all; `prices` is only the engine catalog seam
  (`power-system.ts:741-820`).
- The quote itself derives `exportableKwh` from
  `power.exportMeterKwh` and `creditCents` from `exportableKwh × tariff`
  (`power-system.ts:700-726`); with `gridUp === false` it returns
  `creditCents: 0` regardless.
- `sell_power_export` and `settle_power_export` share this one handler, so the
  alias has the same guard.

## Probe (`--seed 1`)

`sell_power_export` called with
`{priceCents: 1, tariffCentsPerKwh: 99, exportKwh: 999999}` after an energy
settlement credited 8,749 kWh:

```
code: OK
exportKwh: 8749
tariffCentsPerKwh: 8
creditCents: 69992
ignoredArgs: ["priceCents", "tariffCentsPerKwh", "exportKwh"]
cashDelta: 69992
otherIncomeDelta: 69992
meterAfter: 0
```

The engine tariff (8 c/kWh) was used; the caller's 1 c price and 999,999 kWh
quantity were discarded. A second call returns `NOTHING_TO_SETTLE`.

## What works

- Caller price/quantity authority is fully rejected, echoed in `ignoredArgs`,
  and the settlement uses the engine quote.
- No caller can choose a different tariff through either alias.

## What is broken or missing for an agent

- None at this stage. The only related wart is that the tool does not return a
  `VALIDATION_ERROR` for caller price args — it silently ignores them and says
  so in `ignoredArgs`. That matches the repository's
  "ignore-and-disclose" convention and is acceptable.

## Fix

- None required.

## Evidence class

`runtime-probed` (`powerExport`) plus `source-verified`
(`diversification.ts:126-158`, `power-system.ts:700-820`).
