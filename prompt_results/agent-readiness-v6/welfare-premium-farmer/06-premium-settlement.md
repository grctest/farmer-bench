# Stage 6 — Premium settlement

Goal: distinguish the welfare price multiplier (a discount/premium on price)
from the processor welfare floor (a hard refusal), verify cash vs receivable
timing, inventory/head removal, and `livestockSaleGate` parity across outlets.

Seed / ruleset / opening / horizon as in the README (seed 1 intended,
`realism_v1`, layer herd `H-001`, 365 days). No runtime probe.

## Evidence matrix

| # | Outlet | Welfare gate | Welfare price effect | Cash / receivable | Gate parity | Evidence | Class |
|---|---|---|---|---|---|---|---|
| 6.1 | `sell_product` (livestock products / `processed_*` lots) | no hard welfare floor | `welfarePremiumMultiplier(welfareScore)` in `settlementStageMultiplier`; processed `meat-chicken` uses the lot's `processingQuality.welfareScore` | cash at sale | `livestockSaleGate` for head-removing product sales | `registry-livestock-sales.ts:1175-1200`, `:1345-1355` | source-verified |
| 6.2 | `manage_livestock action=sell` | no floor (discount only) | `welfarePremiumMultiplier` × `procedureSaleMultiplier` via `procedureAdjustedSaleCents` | cash | `livestockSaleGate` via `liveHeadSaleGateBlock` | `registry-livestock.ts:2840-2860`, `:2883` | source-verified |
| 6.3 | `manage_livestock action=auction` | no floor | `welfarePremiumMultiplier` on the book value before the bid ladder | cash | `livestockSaleGate` | `registry-livestock-depth.ts:412-425`, `:286` | source-verified |
| 6.4 | `cull_livestock` | no floor | **none** (only `transportWelfare`) | cash | `livestockSaleGate` | `registry/animal-care.ts:1307`, `:1140-1160` | source-verified |
| 6.5 | `process_livestock` | no floor | stamps `processingQuality.welfareScore` into the lot; priced at sale | none (lot minted) | `livestockSaleGate` | `registry/animal-care.ts:1171-1550`, `:1318` | source-verified |
| 6.6 | `manage_livestock action=processor_delivery` | **floor**: `welfare < WELFARE_MINIMUM_STANDARD` → `DELIVERY_REJECTED`; `processorDeliveryAcceptance` floor; transport score floor | `acceptance.priceMultiplier / welfareMultiplier` × `transportOutcome.payoutMultiplier` | **receivable** (`PROC-…` scheduled item) | `livestockSaleGate` | `lib/livestock-processing.ts:1006-1070`, `:1160-1195`; `registry-livestock-depth.ts:598-790` | source-verified |
| 6.7 | `send_to_processing` | **floor** via `processorDeliveryAcceptance` + `processorTransportSettlement` | `transportOutcome.payoutMultiplier` (includes welfare) × `processorStanding.priceMultiplier` | **receivable** | `livestockSaleGate` | `registry/markets.ts:2210-2335` | source-verified |
| 6.8 | `DELIVERY_WELFARE_FLOOR = WELFARE_MINIMUM_STANDARD` (single constant, no local duplicate) | — | — | — | — | `livestock-processing.ts:521`; `livestock-welfare.ts:21` | source-verified |
| 6.9 | `farmMeetsWelfareStandard` is **not** a sale gate; it is a certification gate | — | — | — | — | `certifications.ts:484`; reported in `registry-livestock-depth.ts:604` | source-verified |
| 6.10 | `livestockSaleGate` callers: sell, auction, processor_delivery, cull_livestock, process_livestock, sell_product (x2), send_to_processing | — | — | — | parity | `rg livestockSaleGate(` (8 call sites) | source-verified |
| 6.11 | `settleDueProcessing` (Night) posts `cash`/`receivables` once-keyed `PROCESSING-PAYMENT:${id}` and writes off `missedPickupCents` once-keyed `PROCESSING-MISSED-PICKUP:${id}:${n}` | — | — | receivable → cash at due day | — | `engine/market-system.ts:1146-1230` | source-verified |
| 6.12 | `processorPickupFromSale` and processor delivery both stamp `processedLotProvenance` / `sourceHerdId` so a later catalogue sale cannot remove live head twice | — | — | — | — | `livestock-processing.ts:529-560`; `lat.md/tool-plumbing.md` | source-verified |
| 6.13 | `computeNav` includes livestock value via `livestockNavValueCents` and receivables from the ledger | — | — | — | — | `scoring.ts:1141`, `:857-900` | source-verified |
| 6.14 | Live-head gate ordering: clinicalSick → working animal → standstill → quarantine → material-vector → control zone → withdrawal → deadstock → certificate → broiler maturity | — | — | — | — | `livestock-sale-gate.ts:494-700` | source-verified |
| 6.15 | Rejections after a cleared gate still return the gate's state (predictable evasion fine) | — | — | — | — | `livestock-sale-gate.ts:693` | source-verified |

## End-to-end trace (receive → cash)

1. **Exposed** — `sell_product` order 52 (`markets`, `M/A/E`),
   `send_to_processing` order 66 (`markets`, `M/A/E`), `cull_livestock`/`process_livestock`
   orders 92/92.5 (`livestock`, `M/A/E`), `manage_livestock` order 81.
2. **Reachable** — `LIVESTOCK_ONLY_TOOLS` adds a `livestock` domain
   prerequisite for `sell_product`/`send_to_processing` except for inventory
   lots / apiary; `sell_product` stays reachable for orphaned product lots
   (`registry.ts:1086-1125`).
3. **Executed** — `sell_product` → `sellLivestockProduct`; `send_to_processing`
   → gate → slot plan → `processorDeliveryAcceptance` → removal →
   `postLedgerEntry` (receivable) → scheduled item; `settleDueProcessing` at
   Night pays cash.
4. **Effective** — `welfarePremiumMultiplier` multiplies the settlement stage
   at `sell_product`, live sell and auction; the processor floor refuses below
   score 50; book value/head removed (`removeHeadAndValue`); `processingQuality`
   carries welfare into the processed lot.
5. **Observable** — response includes `welfareScore`, `welfareMultiplier`,
   `transportScore`, `carcassGrade`, `lateSaleFeedWaste`; `get_herd_status`
   publishes pending processor pickups; `namedDeadlines` includes scheduled
   pickups; observation alerts name enabling tools.
6. **Settled/durable** — `postLedgerEntry` balanced; receivable → cash at due
   day; `assertStateInvariants` + `assertSummaryInvariants` check ledger/cash
   parity each tick.
7. **Repeatable** — once-keys on the payment and pickup write-offs; the sale
   gate is re-run on every retry.

## Notes / defects

- **WP-14 (Medium)** — `cull_livestock` applies neither the welfare multiplier
  nor the procedure multiplier (and ignores caller transport), so a
  welfare-certified herd realises no premium on the cull outlet.
- **WP-15 (Low/Medium)** — `procedureSaleMultiplier` is only applied in
  `manage_livestock action=sell` (and the cull quote used by sell /
  `send_to_processing` for beef/dairy). The JSDoc on
  `procedureAdjustedSaleCents` says "every outlet", but auction,
  processor_delivery, `cull_livestock` and product-lot sales never apply it.
- **WP-16 (Low)** — welfare-floor `DELIVERY_REJECTED` responses omit
  `enablingTool` (herd-level and `processorDeliveryAcceptance` branches in
  `registry-livestock-depth.ts` and `registry/markets.ts`).
- `farmMeetsWelfareStandard` does not gate any outlet — verified.
