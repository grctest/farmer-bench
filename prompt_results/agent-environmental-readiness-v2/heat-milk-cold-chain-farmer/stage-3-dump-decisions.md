# Stage 3 — Dump decisions (heat–milk cold chain)

## Intent

`lat.md/livestock.md#Dairy and processing` intends that a forced dump actually removes saleable milk and that the agent is warned while it can still act.

## Verified implementation

- `tankDumpNotice` (`engine/dairy-operations.ts:375-394`) now raises `WARM_TANK` for a warm non-failed tank and `COOLER_FAILURE` for the event case; it stays quiet when nothing dumps (`:385`). `source-verified`.
- The observation-layer alert builds the notice with the **real graded share** (`observe-alerts.ts:1317-1326`), so the dead-code defect reported in the prior audit is gone. `source-verified`.
- The live tick emits the notice from `tankDumpShareValue` and posts a priced dump record (`livestock-tick.ts:549-568`). `source-verified`.
- Real removal: `livestock-tick-helpers.ts:516` returns 0 product units at a full dump and `:533` scales partial removal by `(1 - tankDumpShareValue)`. `source-verified`.

## Verdict

**Mostly works.** One gap: the sale-time full-dump rejection in `tools/livestock/registry-livestock-sales.ts:996-1001` returns `code: 'COOLER_FAILURE'` with only `data: { productId, tankTempC, tankDumpShare }` — **no `enablingTool`**. The agent is told the sale failed but not which tool fixes the chain. This is finding **F4** (LOW).

## Fix

Add `enablingTool: 'manage_livestock action:cool_tank'` to that result (and consider `service_cooler` once F1 is fixed), matching the already-normalised alert path at `observe-alerts.ts:2341`.
