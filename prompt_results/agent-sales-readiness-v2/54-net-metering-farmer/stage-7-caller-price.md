# Stage 7 - Caller price

Persona move: "I will try to name my own export price or kWh and see whether the engine pays it."

Docs consulted: `lat.md/tools.md#Tool contracts and perception`, `lat.md/tool-domains.md#Ignored argument policy`, `lat.md/markets and channels` (`marketing-channels.md#Direct channels`), `lat.md/enterprise-economics.md#Final energy settlement guards`.

## What works

- The shared handler `settlePowerExportTool` reads the caller args only to disclose them: `ignoredArgs` collects `priceCents`, `tariffCentsPerKwh` and `exportKwh` when present, and every result (OK, lien block, grid down, nothing to settle) echoes them - `src/farmbench/tools/registry/diversification.ts` (`:98-143`). The state transition itself calls `settlePowerExport(state, state.clock)` with no caller price or quantity (`:124`).
- `settlePowerExport` computes its own quote from state: `powerExportQuoteCents(state, prices)` reads `exportMeterKwh` and `catalogPowerPrices` (`power-system.ts`, `:598-618`, `:654-655`), and the tool never passes a `prices` argument.
- Caller price aliases are filtered out of the provider-facing schema for sale tools: `REJECTED_PRICE_ARG_KEYS` includes `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/tools/input-schema-fallbacks.ts`, `:752-762`; `markets.ts#IGNORED_SALE_PRICE_ARGS`, `:221-236`), applied by `fallbackArgKeysFor` (`:1401-1420`) unless the tool genuinely reads the key (`PRICE_ARGS_USED_BY_TOOL`, `:783-793` - `sell_power_export` is not there).
- The energy-contract revenue path likewise derives prices from `catalogPowerPrices()` rather than the caller (`diversified-enterprises.ts`, `:962`, `:1023`).

## What is broken or missing

1. **"Rejected" is an echo, not a refusal.** A caller price on `sell_power_export` does not fail the call; the engine settles at its own quote and reports the args as ignored. That is consistent with the project's ignored-argument policy (`tool-domains.md#Ignored argument policy`) but an agent that reads `OK` plus `ignoredArgs` may still believe its price influenced the result. A `CALLER_PRICE_IGNORED` result code or a `priceAuthority: 'engine'` field would remove the ambiguity.
2. **The engine price is a constant, not a catalog authority.** `catalogPowerPrices` accepts a `PowerPriceCatalog` but no caller in `src/farmbench` ever passes one; all five call sites are no-argument (`power-system.ts`, `:611`; `diversified-enterprises.ts`, `:411`, `:962`, `:1023`). So the "catalog-backed" price is really `POWER_BUY_CENTS_PER_KWH`/`POWER_EXPORT_CENTS_PER_KWH` = 8, disconnected from `utility.json`'s 12 (`:9`) and `water.json`'s 12/11 (`:11`, `:22`).
3. **`tariffCentsPerKwh`/`exportKwh` are not in the generated provider schema**, so the handler's echo branch for those two keys is only reachable through the broader dispatch validation, not a normal native call. Minor: the disclosure is honest where it fires, but it is not part of the advertised surface.

## Fix

- Keep the engine quote (correct), and make the disclosure explicit - e.g., return `priceAuthority: 'engine'` and a `CALLER_PRICE_IGNORED` advisory code when any of the three keys is present.
- Pass the real catalog prices into `catalogPowerPrices` from the loaded `utility.json` row, or delete the parameter so the constant is the single declared authority.
- Add `tariffCentsPerKwh`/`exportKwh` to the rejected-key list (or the schema) so the echo contract is uniform for every ignored key.

## Evidence summary

- Works: `diversification.ts#settlePowerExportTool` (`:98-143`) -> `power-system.ts#settlePowerExport` (`:632-757`); schema filter `input-schema-fallbacks.ts#fallbackArgKeysFor`.
- Gap: ignored rather than rejected, constant price authority, two echo keys outside the provider schema.
