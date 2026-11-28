# FarmBench sales and valuation audit prompts

Each file in this folder is a standalone audit prompt for whether **one narrow sales, pricing or valuation mechanic** works end-to-end through FarmBench's public tool surface over a full 365-day season. The 91 production prompts in [`prompts/`](../prompts/) ask whether a farming strategy is implemented; the 55 prompts in [`prompts/environmental-prompts/`](../prompts/environmental-prompts/) ask whether natural forces reach the simulation; these ask whether **value is formed, captured, and settled correctly** — from price paths and grade haircuts to contracts, buyers, livestock, equipment, energy and ecosystem credits.

Each prompt follows the six-section audit structure and is deliberately suspicious: a documented helper with no live caller, a notice-only tool, a caller-supplied price that should be rejected, or a value that never reaches cash, receivables, NAV or buyer standing is a **finding**, not a passing result. Findings must cite a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe. Results go to `prompt_results/agent-sales-readiness-v2/<scenario>/`, kept separate from the generic `agent-readiness/` audits and the `agent-readiness-v*` sweeps.

Use one prompt at a time. They are written to give a future agentic coding session a focused target, the exact `lat.md` docs and source symbols to inspect, and a concrete list of questions to answer.

## Price formation and fluctuation

| Prompt | Sales lens | Primary systems under test |
|---|---|---|
| [01-seasonal-price-path-farmer.md](01-seasonal-price-path-farmer.md) | Seeded seasonal price path | Mean reversion, harvest pulses, price provenance |
| [02-report-day-announcement-farmer.md](02-report-day-announcement-farmer.md) | Report-day price steps | Opt-in rhythm, notices, lead alerts |
| [03-cash-bid-weight-advice-farmer.md](03-cash-bid-weight-advice-farmer.md) | Noisy bids and weight advice | Read-only signals, limit-order notice |
| [04-price-spike-event-farmer.md](04-price-spike-event-farmer.md) | Event-driven price jump | Close multiplier, event wiring, realized proceeds |
| [05-supply-shock-pricing-farmer.md](05-supply-shock-pricing-farmer.md) | Input shocks without commodity shocks | Shock catalog, re-quotes, rationing |
| [06-macro-coupling-farmer.md](06-macro-coupling-farmer.md) | Commodity-to-input pass-through | Betas, zero energy leg, reference prices |
| [07-price-forecast-farmer.md](07-price-forecast-farmer.md) | Promised versus real price forecasts | Weather-only forecast variables and skill scoring |
| [08-advice-rumour-price-signal-farmer.md](08-advice-rumour-price-signal-farmer.md) | Noisy price advice | Accuracy, bias, lag, rumour reliability |
| [09-futures-margin-liquidation-farmer.md](09-futures-margin-liquidation-farmer.md) | Margin and mark-to-market | Initial/maintenance margin, forced liquidation |
| [10-futures-curve-farmer.md](10-futures-curve-farmer.md) | Absent term structure | Entry at spot, expiry, carry trade |
| [11-options-pricing-farmer.md](11-options-pricing-farmer.md) | Premium and time value | Catalog premium, intrinsic value, margin calls |
| [12-limit-order-price-provenance-farmer.md](12-limit-order-price-provenance-farmer.md) | Parked fills and untagged constants | Notice-only orders, registers, base prices |
| [64-flower-holiday-demand-farmer.md](64-flower-holiday-demand-farmer.md) | Holiday flower demand spikes | Seasonal pulses, capacity, unsold perishability |

## Quality to sale value

| Prompt | Sales lens | Primary systems under test |
|---|---|---|
| [13-grain-grade-haircut-farmer.md](13-grain-grade-haircut-farmer.md) | Grade discounts at settlement | Live helper versus published grade table |
| [14-moisture-shrink-drying-farmer.md](14-moisture-shrink-drying-farmer.md) | Wet-grain money | Shrink, drying fees, dead moisture helpers |
| [15-mycotoxin-phi-downgrade-farmer.md](15-mycotoxin-phi-downgrade-farmer.md) | Forced sample grade | Mycotoxin, spray interval, residue penalties |
| [16-test-weight-protein-farmer.md](16-test-weight-protein-farmer.md) | Test weight and protein | Grade bands, nitrogen-derived protein |
| [17-stored-quality-aging-farmer.md](17-stored-quality-aging-farmer.md) | Stored-quality regrading | Nightly loss, drying recovery |
| [18-milk-components-scc-farmer.md](18-milk-components-scc-farmer.md) | Components and SCC | Multipliers, rejection, cold-chain dumps |
| [19-egg-shell-quality-farmer.md](19-egg-shell-quality-farmer.md) | Shell quality multiplier | Live revenue versus guide premiums |
| [20-honey-grade-buyer-bands-farmer.md](20-honey-grade-buyer-bands-farmer.md) | Honey grade and buyer bands | Grade, standing caps, unused premium field |
| [21-wool-fish-carcass-grading-farmer.md](21-wool-fish-carcass-grading-farmer.md) | Animal-product grading | Lot grades, dressing yields, acceptance helper |
| [22-stone-bruise-rock-ingestion-farmer.md](22-stone-bruise-rock-ingestion-farmer.md) | Physical damage dockage | Stone dockage, rock repair and downtime |
| [23-certification-premium-farmer.md](23-certification-premium-farmer.md) | Certification price bump | Active premium, failed audit, transition claim |
| [24-welfare-premium-farmer.md](24-welfare-premium-farmer.md) | Welfare price bands | Premium, penalty floor, processor acceptance |
| [25-identity-preserved-settlement-farmer.md](25-identity-preserved-settlement-farmer.md) | IP conformity premium | Gates, cleanout, off-type, failed-lot discount |
| [26-traceability-chain-audit-farmer.md](26-traceability-chain-audit-farmer.md) | Lot lineage and custody | Traceability risk, chain audit, residue test |
| [27-buyer-reputation-farmer.md](27-buyer-reputation-farmer.md) | Counterparty standing | Price and terms multipliers, blacklisting |
| [28-nav-forced-liquidation-farmer.md](28-nav-forced-liquidation-farmer.md) | Book value versus realized | NAV buckets, haircuts, rankable outcomes |
| [63-flower-grade-premium-farmer.md](63-flower-grade-premium-farmer.md) | Florist grade haircuts | Lot-sourced grades, standing interaction, no regrading |

## Channels, buyers and contracts

| Prompt | Sales lens | Primary systems under test |
|---|---|---|
| [29-spot-sale-anti-mint-farmer.md](29-spot-sale-anti-mint-farmer.md) | Caller-price rejection | Engine quote, friction, every mint path |
| [30-elevator-settlement-ticket-farmer.md](30-elevator-settlement-ticket-farmer.md) | Ticket adjustments | Inspection defects, bin mixing, dockage |
| [31-haul-booking-queue-farmer.md](31-haul-booking-queue-farmer.md) | Delivery slots and queues | Bookings, freight, missed-window standing |
| [32-delivery-enforcement-farmer.md](32-delivery-enforcement-farmer.md) | Delivery-required seam | Opt-in enforcement, deferred spot sales |
| [33-elevator-buyer-ranking-farmer.md](33-elevator-buyer-ranking-farmer.md) | Net-revenue buyer ranking | Basis override, queues, competitor occupancy |
| [34-forward-hta-min-price-farmer.md](34-forward-hta-min-price-farmer.md) | Contract settlement variants | Locked, spot, spread, floor, shortfall |
| [35-contract-default-appeal-farmer.md](35-contract-default-appeal-farmer.md) | Buyer default | Haircut, blacklist, appeal markers |
| [36-roll-cancel-force-majeure-farmer.md](36-roll-cancel-force-majeure-farmer.md) | Contract exit paths | Fees, spot buyback, evidence gates |
| [37-coop-patronage-farmer.md](37-coop-patronage-farmer.md) | Co-op value split | Cash/equity, capital calls, failure |
| [38-direct-channel-farmer.md](38-direct-channel-farmer.md) | Direct premiums | Standing scaling, capacity, labour, gates |
| [39-specialty-contract-farmer.md](39-specialty-contract-farmer.md) | Programme documents | Identity gates, caller marks, failed lots |
| [40-malting-barley-settlement-farmer.md](40-malting-barley-settlement-farmer.md) | Malting specification | Protein, moisture, germination, feed price |
| [41-value-added-goods-farmer.md](41-value-added-goods-farmer.md) | Finished-good prices | Published prices, spoilage rejection |
| [42-processing-custom-slaughter-farmer.md](42-processing-custom-slaughter-farmer.md) | Processor settlement | Dressing yield, slots, receivables, acceptance |
| [43-live-animal-auction-farmer.md](43-live-animal-auction-farmer.md) | Auction deductions | Bids, reserve, commission, unsold loss |
| [44-negotiated-sale-farmer.md](44-negotiated-sale-farmer.md) | Bilateral bargaining | Hidden reservation, concessions, price band |
| [59-florist-direct-bunch-farmer.md](59-florist-direct-bunch-farmer.md) | Florist direct bunch channel | Standing premium, bunch capacity, labour, grade gate |
| [61-flower-bouquet-value-added-farmer.md](61-flower-bouquet-value-added-farmer.md) | Bouquets and wreaths | Finished-good price, shelf life, grade preservation |
| [62-flower-specialty-contract-farmer.md](62-flower-specialty-contract-farmer.md) | Recurring florist contracts | Delivery slots, variety identity, shortfall, settlement |
| [65-oilseed-sunflower-buyer-farmer.md](65-oilseed-sunflower-buyer-farmer.md) | Oilseed sunflower pounds | ¢/lb buyer, 30 lb/bu basis, no bunch-unit leakage |

## Animals, equipment, energy and other assets

| Prompt | Sales lens | Primary systems under test |
|---|---|---|
| [45-cull-cow-sale-farmer.md](45-cull-cow-sale-farmer.md) | Cull sale without counterparty | Price curves, gates, transport welfare |
| [46-calf-piglet-product-farmer.md](46-calf-piglet-product-farmer.md) | Young-stock product coverage | Catalog products, grade multipliers |
| [47-deadstock-versus-cull-farmer.md](47-deadstock-versus-cull-farmer.md) | Disposal versus sale boundary | Deadlines, sale gates, disease control |
| [48-used-equipment-sale-farmer.md](48-used-equipment-sale-farmer.md) | Resale value | Condition scaling, gain/loss, work-order binding |
| [49-machinery-auction-farmer.md](49-machinery-auction-farmer.md) | Equipment auction | Hammer formula, reserve, relist, NAV |
| [50-machine-age-condition-farmer.md](50-machine-age-condition-farmer.md) | Depreciation basis | Hours proxy, repair inflation, NAV |
| [51-structure-land-sale-farmer.md](51-structure-land-sale-farmer.md) | Missing structure sale | Land sale gates, capital gain, NAV buckets |
| [52-land-auction-farmer.md](52-land-auction-farmer.md) | Land clearing | Reserve, neighbour bids, bid outcomes |
| [53-solar-wind-electricity-farmer.md](53-solar-wind-electricity-farmer.md) | Flat energy revenue | Contract payment, capital, decommission, weather |
| [54-net-metering-farmer.md](54-net-metering-farmer.md) | Power sold versus used | No export path, electricity as input only |
| [55-biogas-revenue-farmer.md](55-biogas-revenue-farmer.md) | Digester income | Herd/power gates, flat revenue, digestate |
| [56-ecosystem-credit-sale-farmer.md](56-ecosystem-credit-sale-farmer.md) | Credit payment integrity | Verification, clawback, expiry, NAV gap |
| [57-custom-hire-farmer.md](57-custom-hire-farmer.md) | Service sale margin | Caps, late liability, standing, offer gate |
| [58-forage-seed-byproduct-farmer.md](58-forage-seed-byproduct-farmer.md) | Forage and byproduct sales | RFV pricing, missing seed revenue path |
| [60-flower-cull-compost-farmer.md](60-flower-cull-compost-farmer.md) | Flower cull versus compost | Grade routing, no cull cash mint, disposal boundary |
| [66-agritourism-season-revenue-farmer.md](66-agritourism-season-revenue-farmer.md) | Seasonal agritourism revenue | Offerings, headcount gate, non-crop policy, standing gross |
| [67-hunting-lease-easement-farmer.md](67-hunting-lease-easement-farmer.md) | Easement and hunting-lease income | Enrollment, committed acres, duties, clawback |
| [68-noncrop-insurance-claim-farmer.md](68-noncrop-insurance-claim-farmer.md) | Non-crop indemnity integrity | Policy codec, coinsurance, notice window, recovery cap |
| [69-prevented-planting-indemnity-farmer.md](69-prevented-planting-indemnity-farmer.md) | APH-based prevented planting | Yield history, subsidy split, claim dedupe |

## Additional settlement-authority seams

| Prompt | Sales lens | Primary systems under test |
|---|---|---|
| [70-revenue-protection-guarantee-farmer.md](70-revenue-protection-guarantee-farmer.md) | RMA revenue-protection indemnity | Profile, APH, harvest price, timeliness, one cash posting |
| [71-warehouse-receipt-collateral-farmer.md](71-warehouse-receipt-collateral-farmer.md) | Receipt-backed pledged grain | Eligibility, borrowing base, lien sale guard, release |
| [72-deferred-payment-fee-farmer.md](72-deferred-payment-fee-farmer.md) | Deferred-payment storage fee | Published fee authority, receivable, default haircut, collection |
