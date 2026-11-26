# Stage 9 — When to sell or cull, and price by grade

**Stage verdict: Partially functional.** Every live outlet funnels through the single `livestockSaleGate`, withdrawal/quarantine/standstill animals are unsellable, caller prices are ignored, and grades/payouts are state-derived. But the age/condition/replacement cull policy for sows is absent, and a processor delivery on an unweighed herd pays zero instead of the grade price. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Spot / processor / contract routes share `livestockSaleGate` | source-verified | `livestock-sale-gate.ts#livestockSaleGate:236`; callers `registry-livestock-sales.ts:568`, `registry-livestock.ts:788`, `markets.ts:991`, `livestock-movements.ts:238` | pass |
| No buyer overrides grade or price | source-verified | `PRODUCT_PRICE_ARGS:157-166`; `market-sale-paths.ts#qualityAdjustedPriceCents`; `markets.ts:1096-1108` ignoredArgs | pass |
| Withdrawal/quarantine/standstill unsellable | source-verified | `livestockSaleGate:266-322`; `saleGateForHerd:1298+`; `herdQuarantined:128` | pass |
| Cull at 140 kg / ~120 d / outside withdrawals | source-verified | `SPECIES_GROWTH_CURVES.swine:64-75` (140 kg, 120 d, 3.0 FCR); sale gate withdrawal check | pass for weight gate when weighed |
| `cullClassForHerd` classifies aged/unproductive/poor-condition sows incl. 900 d / 0.4 replacement | source-verified | `cullClassForHerd:1242-1295` — only `open_cow`/`spent_hen`/`lame_ewe`/`prime`; swine falls into generic `open_cow` branch; no age/lifespan/replacement term | **fail (SW-03)** |
| Cull paid distinctly from market pork | source-verified | `markets.ts:1091-1094` falls to `cull-cow` base for non-fed species; a swine herd sold as pork uses 74% dressing; no distinct swine-cull grade | **fail (SW-03)** |
| Grade price actually reaches cash | source-verified | `market-sale-paths.ts#qualityAdjustedPriceCents`; `markets.ts:1079-1081` | fail when weight = 0 (**SW-04**) |
| Early sale sacrifices gain; late sale burns feed past 3.0 FCR | source-verified | `feedConversionAtWeight:183-194` state-derived; `dailyGainCeilingKg:169-180`; `payoutPerHead` uses live weight | pass when weighed |

## Public tool / action and exact schema

- `sell_product` (pork/piglet/manure) — catalog price, caller price args rejected (`registry-livestock-sales.ts:156-166`).
- `send_to_processing` — `species`, `headCount`, `pickupDay`; `weight`/`avgWeightKg` from state, caller marks ignored (`markets.ts:946-971,1096-1108`).
- `manage_livestock action:sell` / `sell_cull` — `cullClass` is state-derived by `cullClassForHerd`, not caller-upgradable (`livestock-cohorts.ts:1251-1295`).
- `manage_livestock action:movement` — issues cert required by sale gate (`livestock-movements.ts#issueMovementCertificate`).

## Registration / availability predicate

`sell_product` in `LIVESTOCK_ONLY_TOOLS` and registered in markets domain; `send_to_processing` M/A/E; `manage_livestock` gated on herd existence; `buyerStandingBlock` gates processor sales by counterparty standing (`markets.ts:938-945`).

## Handler

`livestockSaleGate` checks arrival standstill → quarantine → withdrawal (`saleGateForHerd`) → movement certificate → evasion fine once-only, returning `enablingTool` for each rejection (`livestock-sale-gate.ts:66-79, 236-337`). Sales handlers then compute payout from catalog price × state-derived grade multipliers and write receivables.

## Engine mutation

Head/value write-down, inventory lot decrement, `state.receivables`, `finance.cashCents` at collection, `livestockEvasionFines`, movement records, `state.scheduled` pickup.

## Scheduler / Night caller

Night finance lifecycle collects due processing receivables (`financial-lifecycle.ts`); `assertStateInvariants:89` runs after each tick and on persisted reads; scheduled pickup day validated against processor slot capacity (`livestock-processing.ts:526`).

## Persisted state + invariants

`invariants.ts:807-812` unique ids; `:854+` non-negative values; contract receivable rules `:1068-1140`; `assertLedgerBalanced` on every state check (`finance.md#Ledger`). No invariant rejects a zero-weight sale or an over-age sow sold as prime.

## Observation / alert

`observe-views.ts:576-590` publishes non-prime culls with `cullClass`, `monthsLate`, `engineQuoteCents`; withdraw/standstill deadlines and enabling tools in `observe-alerts.ts:1280,1317`.

## Ledger / NAV settlement

Sale revenue posts `receivables`/`cash` and is counted once in `computeNav` (`scoring.ts:635, 877`); `deferredSaleClawbackCents` prices deferred exposure (`scoring.ts:1035-1051`).

## Exact source symbols

`livestock-sale-gate.ts#livestockSaleGate:236`, `#livestockSaleEnablingTool:66`, `#postEvasionFine`; `livestock-cohorts.ts#cullClassForHerd:1256`, `#saleGateForHerd:1298`; `registry-livestock-sales.ts#sellLivestockProduct:258`, `#PRODUCT_PRICE_ARGS:157`; `tools/registry/markets.ts#send_to_processing:930`; `market-sale-paths.ts#qualityAdjustedPriceCents`; `scoring.ts#computeNav:635`.

## Gaps

- **SW-03 (High)** — aged/unproductive sows never class as culls; no distinct swine cull grade; 900-day/0.4 policy is a constant with no consumer.
- **SW-04 (High)** — processor payout collapses to zero on an unweighed herd.
