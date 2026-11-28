# Stage 6 — Settlement (heat–milk cold chain)

## Intent

`lat.md/enterprise-economics.md` intends that dumps and spoilage realize a cash cost, not just a notice.

## Verified implementation

- `sellLivestockProduct` (`tools/livestock/registry-livestock-sales.ts:356`) is the single sale mutation and is reached by `sell_product` / `sell_direct` and the `markets.ts:773` redirect. `source-verified`.
- The milk branch (`:986-1026`) applies component pricing via `milkSettlementValueCents`, then `revenueCents *= (1 - dumpShare)` and `revenueCents *= (1 - milkSpoilageShareApplied)`, with `daysUncollected` derived from persisted `lastMilkDay`. `source-verified`.
- A full dump (`dumpShare >= 1`) blocks the sale with `COOLER_FAILURE` (`:996-1001`). `source-verified`.
- The nightly dump ledger is priced and posted separately (`livestock-tick.ts:549-568`), so the physical removal and the cash consequence are both real. `source-verified`.
- Sale arguments (`product`, `quantity`, `channel`, `species`, weight) are expressible through generated schema keys merged by `input-schema-fallbacks.ts#fallbackArgKeysFor` (`:881-896`). `source-verified`.

## Verdict

**Works.** Heat-driven losses settle through cash. The only residual is the missing `enablingTool` on the `COOLER_FAILURE` result (finding F4, stage 3).
