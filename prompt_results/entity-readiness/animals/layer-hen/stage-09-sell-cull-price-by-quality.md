# Stage 9 — When to sell or cull, and price by quality

**Stage verdict: Partially functional.** State-derived cull classes, condition/health gates, catalog spent-hen pricing, withdrawal/quarantine gating and a months-late cap are live; three outlets apply a common sale gate. But the purchased flock never reaches the 400-day age signal (LH-02), and the `manage_livestock action:sell` outlet pays a 25% spent-hen discount while `send_to_processing`/catalog lot paths pay 150¢/head (LH-05). Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Spent hen at age ≥400, condition ≤2 or health <70; 12-month late cap | source-verified | `livestock-cohorts.ts#cullClassForHerd:1256-1272` | pass as rule, unreachable by age (LH-02) |
| Cull eligibility/price from persisted state, caller cannot upgrade | source-verified | `registry-livestock.ts#cullQuoteForHerd:1319-1350`, `#sellLivestock:1434-1513` (`callerDiscount >= stateDiscount` rejected) | pass |
| Spent hen sold at right time earns 150¢/head | source-verified | catalog `spent-hens` 150¢ (`products/livestock.json:179-185`); `markets.ts:1087-1089`; vs `livestock-ration.ts:1110-1122` 0.25× at `registry-livestock.ts:1493-1501` | **partial (LH-05)** |
| Too-early sale forfeits remaining lay | source-verified | eggs accrue from live head (`livestock-tick.ts:1032-1049`); removing head stops future units | pass |
| Too-late cull wastes feed past months-late cap | source-verified | `monthsLate = min(12, ...)` `livestock-cohorts.ts:1265-1267`; price floor 0.5× `livestock-ration.ts:1116-1118` | pass |
| No caller grade/price override at any outlet | source-verified | `PRODUCT_PRICE_ARGS` rejection `registry-livestock-sales.ts:283-295`; ignored cull args `registry-livestock.ts:1446-1492`; `markets.ts:1096-1108` | pass |
| Eggs priced per graded dozen, not flat 320 | source-verified | `registry-livestock-sales.ts:745-751` | pass except range/grade persistence (LH-01, LH-09) |
| All outlets enforce the same gate | source-verified | `livestock-sale-gate.ts#livestockSaleGate:236-338`; used by `registry-livestock.ts:1373`, `registry-livestock-sales.ts:221-225`, `markets.ts:995-1023`, `animal-care.ts:840-871` | pass |

## Public tool / action and exact schema

- `manage_livestock action:sell` — `herdId`, `head`, optional `priceCentsPerHead`/`priceCentsPerKg` (ignored), `cullClass`, `monthsLate`, `commissionBps`, `shrinkPct`, `transport`, `transportHours` (`tools/livestock/livestock.ts:17`; handler `registry-livestock.ts:1434-1670`).
- `sell_product product=spent-hens|eggs` — catalog product id, `qty|quantity`, `inventoryLotId`, `channel` (`tools/registry/markets.ts:540-542`, handler `registry-livestock-sales.ts:258`).
- `send_to_processing` — `herdId`, `speciesId`, `headCount`, `pickupDay`; layer payout = catalog spent-hens per head (`tools/registry/markets.ts:930, 1087-1089`).
- `process_livestock` — mints the spent-hens lot from live head (`tools/registry/animal-care.ts:775-945`).
- `cull_livestock` — `tools/registry/animal-care.ts:629`.

## Registration / availability predicate

`manage_livestock` requires a herd; `sell_product`, `send_to_processing` require the livestock domain (`registry.ts:485-517`); `process_livestock` requires a herd (`animal-care.ts:779`). Each outlet calls the same `livestockSaleGate` before moving cash/inventory.

## Handler

`sellLivestock` derives `listedPriceCentsPerHead` from `defaultCullPriceCentsPerHead` (`livestock-breeding.ts:140-158`: layer 2 kg × 75¢/kg × condition factor 0.6–1.0 → 120–150¢), derives class from `cullClassForHerd`, only accepts caller classes that are *more* discounted, computes `cullPriceCurve` (`livestock-ration.ts:1094-1128`), applies transport welfare and posts the ledger (`registry-livestock.ts:1433-1670`). `send_to_processing` gates first, requires a delivery slot, then pays `priceFor('spent-hens') × head × acceptance.priceMultiplier` (`markets.ts:995-1160`).

## Engine mutation

Live head removed from herd (`removeHeadAndValue` / `removeHead`), `herd.valueCents` reduced, inventory lots reduced or created, cash/receivables posted, `scheduled` pickup items for processor sales (`registry-livestock.ts:899-910`, `registry-livestock-sales.ts:878-964`, `markets.ts:1130+`).

## Scheduler / Night caller

Processor pickups are scheduled into `state.scheduled` and resolved at Night in `createLivestockSystem` (`livestock.ts:599-656`): a missed pickup reduces the receivable amount by a published penalty and reschedules +3 days with `PROCESSOR_PICKUP_MISSED` notice. Processor daily capacity is derived from state (`livestock-processing.ts:134-156`).

## Persisted state + invariants

`herd.head`, `herd.valueCents`, `herd.conditionScore`, `herd.healthPct`, `herd.daysSinceBirth` (absent for purchased layers), `inventory` lots, `scheduled` pickup items, ledger balances. `assertStateInvariants` checks ledger cash vs `finance.cashCents`, non-negative safe-integer sweeps and id uniqueness (`invariants.ts:89-118`).

## Observation / alert

`cullQuoteForHerd` is exposed through readouts (`registry-livestock.ts:1319`, used at `:1470`); `cullGateBlock` returns enabling tools; processor capacity/slot readback available (`markets.ts:1320`); `get_herd_status` publishes health/condition. Withdrawal/standstill days remaining are published in herd care (`observe-views.ts:1963-1968`).

## Ledger / NAV settlement

`sellLivestock`: revenue = `head × priceCentsPerHead − shrink − commission`, scaled by transport payout multiplier; debit cash / credit `livestock_sales` (or inventory) (`registry-livestock.ts:1569-1660`). `send_to_processing`: catalog 150¢/head × welfare/weight multiplier; receivable or cash. `sell_product`: catalog base × state multipliers (`registry-livestock-sales.ts:745-751`). NAV counts cash, receivables, inventory and herd value (`scoring.ts:452-488, 548-579`).

## Exact source symbols

`livestock-cohorts.ts#cullClassForHerd:1256`; `livestock-breeding.ts#defaultCullPriceCentsPerHead:140`, `#cullValueCents:82`; `livestock-ration.ts#cullPriceCurve:1094`; `registry-livestock.ts#cullQuoteForHerd:1319`, `#sellLivestock:1434`; `livestock-sale-gate.ts#livestockSaleGate:236`; `markets.ts#send_to_processing:930`, layer payout `:1087`; `livestock-processing.ts#processorDeliveryAcceptance:623`; `catalog/data/products/livestock.json:179-185`.

## Gaps

- **LH-02 (High)** — the age signal never advances for a purchased/opening layer herd, so `spent_hen` can only be reached via condition ≤2 or health <70, not the documented 400-day rule; the 12-month late cap is therefore untestable in normal play.
- **LH-05 (High)** — outlet inconsistency: a state-derived `spent_hen` earns `round(120–150 × 0.25 × (1 − late×0.05))` ≈ 30¢/head via `manage_livestock action:sell` but 150¢/head via `send_to_processing` (and `process_livestock`→`sell_product` at grade A). Both use the same sale gate, so a careful agent must choose the processor outlet to get the published salvage value.
- **LH-09 (Medium)** — `process_livestock` hardcodes `grade: 'A'`, so the catalog-lot outlet ignores condition, while `send_to_processing` applies welfare/weight docks.
