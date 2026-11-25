# Stage 7 — Caller price

The brief asks whether caller-supplied prices are rejected in favour of engine quotes. For the power-export tools the answer is yes: the tariff and kWh are state-derived, and caller price/quantity keys are collected into `ignoredArgs` and echoed. General sale paths also reject caller marks, though no separate price-mint vector exists here.

## What works

- `sell_power_export` ignores `priceCents`, `tariffCentsPerKwh` and `exportKwh` and reports them in `ignoredArgs` on both success and failure (`src/farmbench/tools/registry/diversification.ts:176-208`); `settle_power_export` does the same (`:220-241`). [[lat.md/tool-domains#Schema fallbacks]]
- `settlePowerExport` takes only `(state, clock)` — there is no parameter through which a caller could supply a price or kWh (`src/farmbench/engine/power-system.ts:359-379`). The quote is `exportableKwh × POWER_EXPORT_CENTS_PER_KWH` (`:342-356`).
- Result data echoes `exportKwh`, `tariffCentsPerKwh` and `creditCents` (`power-system.ts:432-437`; `diversification.ts:189-195`) so the agent can audit the engine quote.
- For context, general sale paths reject caller marks through `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts`), so the no-caller-price property is project-wide.

## What is broken or missing for an AI agent

- The ignored keys are still present in the generated schemas (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.sell_power_export`/`tools.settle_power_export` = `['action','exportKwh','priceCents','tariffCentsPerKwh']`), inviting callers to supply them; rejection is silent apart from the echo.
- The flattened `ignoredArgs` does not distinguish a rejected price from a rejected quantity, and there is no dedicated rejection code for caller pricing.
- **F-07:** no NAV/standing reconciliation in the settlement result.

## How to fix

1. Remove ignored price/quantity keys from the generated schemas or mark them deprecated with a tool-description note.
2. Add a `CALLER_PRICING_IGNORED` result code/data field and a spoofed-price regression test asserting zero cash delta from a fake price.
3. Add the settlement ticket from F-07.

## Evidence

`src/farmbench/tools/registry/diversification.ts:176-208,220-241`; `src/farmbench/engine/power-system.ts:342-356,359-439`; `src/farmbench/tools/input-schema-fallbacks.json` (`tools.sell_power_export`, `tools.settle_power_export`); `src/farmbench/engine/market-sale-paths.ts`. [[lat.md/tool-domains#Schema fallbacks]] Probe unavailable (EIO), see F-10.
