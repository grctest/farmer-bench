# Stage 9 - When to sell or cull, and price by quality

Verdict: **Partially functional.** The spent-hen classification, the shared sale gate, the
150-cent spent-hen floor and the 12-month lateness cap are implemented and state-derived.
The live-sale price curve pays a prime young hen less than a spent hen, the three live
outlets do not agree on one layer price, and egg lots can become unsellable after the last
herd is removed.

## Evidence matrix

| # | Claim | Evidence class | Source | Result |
|---|---|---|---|---|
| 9.1 | A hen is `spent_hen` at age >= 400, condition <= 2 or health < 70 | source-verified | `livestock-cohorts.ts:1537-1548` |
| 9.2 | Months late is capped at 12 | source-verified | `livestock-cohorts.ts:1542-1544`; curve cap `livestock-ration.ts:1477-1488` |
| 9.3 | Cull eligibility is decided from persisted state, not a caller label | source-verified | `cullQuoteForHerd` (`registry-livestock.ts:2587-2622`); `sellLivestock` accepts a caller class only when MORE discounted (`2755-2780`) |
| 9.4 | The sale gate (standstill, quarantine, zone, withdrawal, deadstock, certificate) runs before any cull | source-verified | `livestock-sale-gate.ts:471-755`; consumed by live sale `registry-livestock.ts:2640-2717`, process `animal-care.ts:1283-1314`, cull `animal-care.ts:1038` | Confirmed |
| 9.5 | A spent hen earns at least 150 cents/head | source-verified | `registry-livestock.ts:2786-2793,2605-2612`; catalog `spent-hens` 150 (`products/livestock.json:179-192`) |
| 9.6 | A prime young hen prices on the cull curve without the floor | source-verified | `livestock-breeding.ts:113-164` (2 kg x 75 c/kg x condition factor); `registry-livestock.ts:2781-2793` |
| 9.7 | Prime live sale can pay less than a spent-hen sale | source-derived | condition 3: 2 x 75 x 0.8 = 120 cents < 150 floor; condition 2 (spent) is floored at 150 | **Medium finding LH-F8** |
| 9.8 | All live outlets agree on one layer price | source-verified | live sale uses the cull curve + floor (`registry-livestock.ts:2786-2793`); `send_to_processing` pays the flat catalog `spent-hens` price for layers (`markets.ts:1709-1711`); `cull_livestock` uses its own transport-adjusted engine value (`animal-care.ts:1117-1148`) | **Medium finding LH-F8** |
| 9.9 | Egg price is per graded dozen, not a flat 320 | source-verified | `registry-livestock-sales.ts:612-683,1226-1245`; grade table `grade-discounts.ts:15-67` |
| 9.10 | No outlet lets the caller override the grade or price | source-verified | `sellLivestockProduct` refuses price args (`registry-livestock-sales.ts:517-530`) and ignores grade/premium args (`487-516`); `sellLivestock` ignores price args (`registry-livestock.ts:2739-2752`); `process_livestock` ignores `grade`/`weightKg` (`animal-care.ts:1210-1217`) |
| 9.11 | The spent-hen lot can be sold after the last bird is processed | source-verified | `removeHead` deletes the zero-head herd (`animal-care.ts:250-255`); `sell_product` is livestock-domain-gated (`registry.ts:1041-1078`) | **Medium finding LH-F20** |
| 9.12 | The spent-hen cull clock uses the true age of a hatchery-placed cohort | source-verified | `cullClassForHerd` reads `herd.daysSinceBirth` (`livestock-cohorts.ts:1538`), which `placeChicks` does not stamp for layers (`poultry.ts:507-517`) | **Medium finding LH-F5** |
| 9.13 | Processor acceptance requires welfare >= 50 and capacity | source-verified | `processorDeliveryAcceptance` (`livestock-processing.ts`); call `markets.ts:1750-1777` |

## Trace

- **Public tools/actions** - `manage_livestock action:sell` (head, animalIds, cullClass,
  monthsLate, price args ignored), `cull_livestock`, `send_to_processing` (herdId),
  `sell_product` (eggs, spent-hens).
- **Registration/availability** - `manage_livestock` with a herd; `cull_livestock` and
  `send_to_processing` in the livestock domain; `sell_product` livestock-gated.
- **Handler** - `sellLivestock` (`registry-livestock.ts:2720-...`), `cull_livestock`
  (`animal-care.ts:~1000-1150`), `send_to_processing` (`markets.ts:~1600-1800`),
  `sellLivestockProduct` (`registry-livestock-sales.ts:476-...`).
- **Engine mutation** - `removeHeadAndValue`, `recordSale`, `livestockSaleBookValueEntries`,
  `appendHerdMovement`, inventory lot removal.
- **Scheduler/Night caller** - none; sales are synchronous. Processing pickup can schedule a
  `pickup` item (`registry-livestock-sales.ts:1618-1627`).
- **Persisted state and invariants** - herd head/value, movements, genetics status,
  inventory lots; `assertLivestock`, `assertInventorySeams`.
- **Observation/alert** - `cullClass`, `monthsLate`, `reason`, `priceCentsPerHead` on the
  cull quote; sale-gate codes and enabling tools (`livestock-sale-enabling-tool`).
- **Ledger/NAV settlement** - sale proceeds against removed book value
  (`livestockSaleBookValueEntries`), one posting; indemnity paths in stage 5.
- **Exact source symbols** - `cullClassForHerd`, `cullPriceCurve`,
  `defaultCullPriceCentsPerHead`, `cullQuoteForHerd`, `livestockSaleGate`,
  `liveHeadSaleGateBlock`, `processorDeliveryAcceptance`, `settledLotPriceCents`.
- **Evidence class** - source-verified / source-derived. No runtime probe.
