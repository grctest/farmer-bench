# Stage 3 — Quote and price authority

**Verdict: Fully functional.**

`powerExportQuoteCents` prices the **state meter** at the catalog-backed 8¢/kWh tariff with integer kWh and integer cents. Both sale tools ignore caller-supplied kWh and price and echo them in `ignoredArgs`. The quote is linear in the metered balance, so below-floor and above-floor seasons derive different quotes rather than a fixed number.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Status |
|---|---|---|---|
| Quote reads state meter | `src/farmbench/engine/power-system.ts#powerExportQuoteCents` L607–610 (`exportableKwh = Math.max(0, Math.round(state.extendedSystems?.power?.exportMeterKwh ?? 0))`) | source-verified | Confirmed |
| Tariff from catalog/state, default 8 | `catalogPowerPrices` (`power-system.ts` L69–87), `POWER_EXPORT_CENTS_PER_KWH = 8`, `POWER_BUY_CENTS_PER_KWH = 8` | source-verified | Confirmed |
| Integer kWh and cents | `Math.round(...)` for kWh (L607–610) and `Math.round(exportableKwh * tariff.exportCentsPerKwh)` (L616) | source-verified | Confirmed |
| Settlement ignores caller price/kWh | `settlePowerExport(state, clock, prices?)` computes its own quote (L655) and accepts no per-call price/kWh; `settlePowerExportTool` echoes `ignoredArgs` from `priceCents`, `tariffCentsPerKwh`, `exportKwh` (diversification.ts L104–107) | source-verified | Confirmed |
| Below/above-floor seasons derive quote | quote is `round(meterKwh × 8)`; meter is `round(kwhGenerated × 0.5)`; `kwhGenerated` varies with seasonal weather and condition (stage 2) | source-verified (arithmetic) | Confirmed |
| `buyCentsPerKwh` exposed but not used for export credit | quote returns both buy and export tariffs; `creditCents` uses `exportCentsPerKwh` (L611–617) | source-verified | See note |

## End-to-end trace

- **Public tool / action / schema.** `sell_power_export` (order 132.4) and `settle_power_export` (order 132.5), both `domain: markets`, `phase: 'M/A/E'`. Generated closed schemas; caller price/quantity keys are not authoritative. `priceCents` is an audited echoed source key (`ECHOED_SOURCE_ARG_KEYS` via `REJECTED_PRICE_ARG_KEYS` in `runner/tool-validation.ts` L112–116); `tariffCentsPerKwh`/`exportKwh` are not honoured by any handler.
- **Registration / availability predicate.** Two distinct registered names, one shared handler `settlePowerExportTool(state, args, alias)` — canonical passes `alias=false`, alias passes `alias=true` (diversification.ts L97–143). `findTool` resolves by exact registered name; no `TOOL_NAME_ALIASES` entry for either, so `providerVisibleTools`/`exportToolSchemas` expose exactly one descriptor per name (`registry.ts` L968–970, L1157+). No placeholder/shadow registration.
- **Handler.** Computes `quote = powerExportQuoteCents(state)` **before** any lien/grid check (L104), builds `quoteData` and `ignoredArgs`, then calls `settlePowerExport(state, state.clock)` with **no** caller prices. Response data always includes the derived `exportKwh`, `tariffCentsPerKwh`, `creditCents`.
- **Engine mutation.** None in the quote itself; it is a pure read. The derived quote is consumed by `settlePowerExport` for the ledger posting (stage 4).
- **Scheduler / Night caller.** Quote is re-derived on demand (status, observation, settlement); no cached/forwarded caller value.
- **Persisted state / invariants.** `exportMeterKwh` validated non-negative finite (`invariants-extra.ts` L377–378); quote output is derived, never stored as an authoritative price.
- **Observation / alert.** `get_power_status.exportQuote` (operations.ts L1018) and `slices.energyExport` (observe-views.ts L1792–1795) publish the same derived quote.
- **Ledger / NAV settlement.** Price authority for the on-farm leg uses `catalogPowerPrices().buyCentsPerKwh` (diversified-enterprises.ts L962, L982); export leg uses `catalogPowerPrices().exportCentsPerKwh` through `powerExportQuoteCents`. Both default to 8, so the two legs currently use the same rate.
- **Evidence class:** source-verified.

## Reality walk / counterfactual arithmetic

- **Below-floor metered season:** let `kwhGenerated = 100` kWh → `exportKwh = round(100×0.5) = 50` → `quote = round(50×8) = 400`¢.
- **Above-floor metered season:** let `kwhGenerated = 1,000` kWh → `exportKwh = 500` → `quote = 4,000`¢.
- The quote changes with the meter; there is no fixed 8¢ floor being paid regardless of generation. The only floor in the design (`ENERGY_CONTRACTED_FLOOR_SHARE = 0.4`) applies to the **on-farm contracted** cash leg, not the export meter (diversified-enterprises.ts L969–983).
- **Caller-supplied price/kWh:** if an agent passes `priceCents: 1`, `tariffCentsPerKwh: 999`, `exportKwh: 1e9`, the handler still computes `powerExportQuoteCents(state)` and reports those keys under `ignoredArgs`; the posted cash uses the state-derived quote.
- **Note (non-finding):** `creditCents` uses `exportCentsPerKwh`, while the prompt phrase "8¢/kWh buy tariff" names `buyCentsPerKwh`. Both constants are 8 and no caller passes a catalog to the tools, so they are currently equivalent. If catalog buy/export prices ever diverge, the export leg follows the export tariff by design; this is recorded in `verification.md` as drift to watch, not a current defect.

Back to the [pack index](README.md).
