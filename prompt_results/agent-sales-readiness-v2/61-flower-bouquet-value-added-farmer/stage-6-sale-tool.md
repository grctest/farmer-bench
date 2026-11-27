# Stage 6 — Sale tool

Intent: `sellFinishedGoodLot` must be exposed, reachable and posted to cash through the dispatcher (`lat.md/tool-catalog#Markets and logistics`, `lat.md/marketing-channels`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO` in CLI command modules, no dispatcher reached). Source-verified route below.

**Source symbols inspected:** `sellFinishedGoodLot` (`tools/registry/markets.ts:111-211`), `sell_product` (`:651-699`), `sellSpotLot` (`engine/markets.ts`, called at `:181` and `:624`), `finishedGoodSaleGate` (`:171`), `buyerStandingBlock` (`:132`), `lienSaleGuard` (`:140`).

- `sellFinishedGoodLot` is a **private** function (not exported, not registered). Its only caller is `sell_product` at `:675`, gated by `finishedGoodPriceCentsPerKg(product) !== undefined` at `:669`. Therefore `sell_product product=processed_bouquet` is the real agent-facing action; the literal tool name in the prompt does not exist (F-01, Medium).
- The helper enforces: engine price only (`:125-128`), positive quantity (`:129-131`), buyer standing (`:132-133`), sufficient inventory (`:134-139`), lien release (`:140-143`), spoiled batch (`:144-148`), provenance/lineage (`:149-170`), finished-good gate (`:171-180`), then `sellSpotLot` (`:181-191`) and `recordBuyerSale` (`:192-196`) which posts cash.
- `sell_direct` has a parallel finished-good branch (`market-channels.ts:660-688`) with the same spoil/gate checks, so both routes settle.
- Dispatcher registration: `tools/registry.ts:76` imports `marketsToolEntries` and `:161` spreads it into the registry (alongside `...specialtyMarketToolEntries` at `:163` and `...marketChannelsToolEntries` at `:164`). `sell_product` is therefore the reachable tool name; `sellFinishedGoodLot` is not in any `ToolDefinition` table.

**Verdict:** `works` via `sell_product`; `dead/missing` for the prompt-named tool. Cash effect is source-verified only; the fixed-seed probe was blocked.

**Findings:** F-01 (tool name/visibility), F-04 (parallel implemented branches risk drift).
