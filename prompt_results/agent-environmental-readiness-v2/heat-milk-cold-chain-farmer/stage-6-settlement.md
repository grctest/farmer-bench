# Stage 6 — Settlement

**Question:** do milk sales and dump costs settle to cash/NAV?

**Source-verified chain (no runtime probe run):**
- Inventory units are created by `productUnitsPerHead` (`livestock-tick-helpers.ts:477-539`) and written through `advanceHerdForTick` → `LivestockUpdate` (`livestock-tick.ts:1260-1273`), so a dump physically removes `productUnits`.
- Full-dump ledger debit: `src/farmbench/engine/livestock-tick.ts:568-581` posts `dumpedMilkLossCents` (loss of held units) on the night path.
- Sale settlement: `src/farmbench/tools/livestock/registry-livestock-sales.ts:356` (`sellLivestockProduct`) is exposed through `sell_product` (`src/farmbench/tools/registry/markets.ts:654,773`) and `sell_direct` (`registry/market-channels.ts:758`). The handler applies `milkSettlementValueCents` (`:987-990`), then the dump/share and spoilage haircuts (`:995-1025`), and finally posts inventory reduction and cash through the shared sale path (`:1285-1291` echoes `tankDumpShare`).
- `lat.md/enterprise-economics.md#Chains and sale paths` confirms the ledger is the single settlement authority and caller price keys are ignored.

**Observed behavior (source-derived):** a full dump produces zero saleable units plus a ledger loss; a partial dump produces fewer units and a proportional revenue cut; a sale attempted with a still-warm tank suffers a second spoilage haircut. No runtime transaction was executed, so no numeric year total is claimed.

**Assessment:** Settlement is live and non-cosmetic. The only gap is that `COOLER_FAILURE` at sale (`:996-1001`) returns the pre-audit state with a code but no `enablingTool` hint, unlike `manage_dairy`'s machine gates.

**Fix (LOW):** add `enablingTool: 'manage_dairy action=cool_tank'` to the `COOLER_FAILURE` sale result so an agent can recover in one step.
