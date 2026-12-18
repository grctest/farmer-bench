# Stage 10 — Sale economics by quality grade

**Verdict: partially functional** (PU-07 High: misleading no-contract guidance;
the settlement choke point itself is correct). All claims source-verified.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Base 4 ¢/lb; specialty/direct channels rather than grain elevator | `pumpkin.json:64-68`; `markets.json:64-99` (`direct_local`, `direct_csa`); `specialty-contracts.ts#fresh_pumpkin:888-912` | source-verified |
| `GRADE_DISCOUNTS` applied by every outlet | `market-sale-paths.ts#GRADE_DISCOUNTS:367-368` (alias of `grade-discounts.ts#GRADE_DISCOUNTS:15-67` including `immature` 0.2, `chilled` 0.25, `rotted` 0.4); `qualityAdjustedPriceCents:397` | source-verified |
| `settledLotPriceCents` shared by spot/direct/specialty/lease/livestock flower paths | callers: `registry/markets-tool-sell-spot.ts:632`, `registry/markets.ts:807`, `registry/market-channels.ts:1204`, `registry/markets-specialty.ts:1266`, `registry/logistics.ts:1757`, `engine/lease-engine.ts:157`, `engine/markets.ts:874` | source-verified |
| No caller-supplied price/grade overrides | `settledLotPriceCents:476-718` uses state-derived lot quality and engine quote; caller price keys echoed as ignored | source-verified |
| Contract gate at settlement | `timing-curves.ts#CONTRACT_GATED_CROPS:1042-1067`, `#CONTRACT_SALE_STRICT_CROPS:1069-1072`, `contractSaleMode:1082-1090`; `market-sale-paths.ts:576-604` (`NO_CONTRACT` refusal) | source-verified |
| `contractSettlementMode`, fallback 0.8 | `timing-curves.ts#contractSettlementMode:1102-1108`, `#CONTRACT_FALLBACK_FACTOR = 0.8:1111`; harvest factor `crop-completion-harvest.ts:955-966` | source-verified |
| `buildSettlementTicket` is the grain/elevator ticket path | `elevator.ts#buildSettlementTicket:922`; produce unit routing refuses non-`bu` lots at elevator (`market-sale-paths.ts#bushelOnlyLotBlock`) | source-verified |
| Misleading "0.8× spot fallback" guidance | `observability.ts:843-853`; `registry-work-order-planting.ts:404-412` vs `contractSaleMode` | source-verified (PU-07) |

## End-to-end trace

| Gate | Trace |
|---|---|
| **Exposed** | `sell_spot`, `sell_direct`, specialty delivery/settlement tools, `sign_forward_contract`/`sign_marketing_contract`, `settle_elevator` (not for lb lots), `get_market_report`, `get_sales_status`. All provider-visible via `TOOL_REGISTRY`. |
| **Reachable** | A sale needs an existing lot, correct unit (`lb` acceptable to spot/direct; elevator refuses non-`bu`), cash/inventory state and the contract gate. `availableToolsForState` applies phase/state prerequisites. |
| **Executed** | Each outlet resolves the engine quote then calls `settledLotPriceCents`, which applies grade haircut, lot-carried DON/germination/bruise/moisture/dock, buyer standing and delivery penalties, and enforces `NO_CONTRACT` for strict crops. No caller price enters. |
| **Effective** | A bruised or immature pumpkin lot earns less cash via `grade-discounts.ts`; an over-held/chilled lot is docked via storage quality; an unsigned pumpkin lot is refused at **every** outlet (no 0.8 spot fallback), with `enablingTool: sign_forward_contract`. |
| **Observable / recoverable** | `get_field_status` contract block, `get_sales_status`, deadline wall for signed deliveries, specific codes `NO_CONTRACT`/`UNSELLABLE_CROP`/`CROP_QUALITY_REFUSED`/`NON_BUSHEL_LOT` and persisted refusal reason on the lot. **But the field-status note and planting warning misdescribe the gate (PU-07).** |
| **Settled / durable** | `sellSpotLot`/channel handlers post balanced `crop_sales`/`cash` entries once by lot id; `assertLedgerBalanced` and invariants hold. `lienSaleGuard` blocks pledged lots. |
| **Repeatable** | Sale is keyed by lot id; a second sale of the same lot is refused (`incomePostedStamp`/once-key), so no graded lot is sold twice. |

## Finding

- **PU-07 (High)** — correct the advertised fallback in `get_field_status` and
  the planting warning to match `contractSaleMode('pumpkin', false) = 'no_contract'`.
  Exact fix and regressions in `findings-and-fixes.md`.
