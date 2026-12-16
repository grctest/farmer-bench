# Verification record: manure → digester → power → nutrient

## What was checked and how

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats. No **runtime-probed** or **committed-artifact** claim.

## Source files inspected

- `src/farmbench/engine/diversified-enterprises.ts` (`DIGESTER_MIN_HEAD` `:260`; `DIGESTATE_HANDLING_COST_CENTS_PER_KG` `:293`; `byproductSaleGate` `:303`; `diversifiedLifecycleKey` `:447`; `nextDiversifiedAssetId` `:485`; `digesterNavDeltaCents` `:1032`; `buildDigester` `:1066`; `settleBiogasRevenue` `:1202`; `retireDiversifiedEnterprise` `:1350`; `applyDigestate` `:1494`)
- `src/farmbench/tools/registry/diversification.ts` (`powerExportLienBlock` `:82`; `settlePowerExportTool` `:98`; `sell_power_export` `:300`; `settle_power_export` `:312`; `build_digester` `:325`; `settle_biogas_revenue` `:347`; `apply_digestate` `:381`)
- `src/farmbench/engine/soil.ts#applyNutrients` (by symbol from `lat.md/crops.md#Nutrients and fertilizer`)

## Limits

- No 365-day run proves repeatability or economics.
- The retire/rebuild id-reuse path was derived from source arithmetic, not exercised.
