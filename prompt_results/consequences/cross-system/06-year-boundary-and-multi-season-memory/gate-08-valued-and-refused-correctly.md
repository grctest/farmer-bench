# Gate 8 — Valued and refused correctly

- **Verdict: Partially functional (source-verified).**
- **Evidence class:** source-verified.
- **Question:** do next-year buyers consume the same carried grade, hold, withdrawal and standing truth?

## Trace tuple

| Element | Detail |
|---|---|
| Public tool/action and schema | `sell_spot`, `settle_elevator`, `sell_direct`, `sell_perennial_fruit`, `sell_product`, `manage_livestock action=sell`, `cull_livestock`, `process_livestock`, `euthanize_livestock`, `rehome_livestock`, donation/disposal tools, `get_market_standing`, `get_herd_status`. |
| Registration / availability | `tools/registry/markets*.ts`, `tools/livestock/livestock.ts`, `tools/registry/animal-care.ts`, `tools/registry/market-channels.ts`; domain/prerequisite gated. |
| Handler | Sale handlers call the authoritative gate + valuation helpers; no caller-supplied price/standing is trusted (ignored args echoed where relevant). |
| Engine mutation | Read + settle: grade and price derived from `soilGradingQualityFactor`, `perennialBlockFactor`, `soybean` quality, `lotGradeHoldQuarantineBlock`; sale gate from `livestockSaleGate`; standing from `getBuyerStanding`/`communityStandingMultiplier`; ledger posted once. |
| Scheduler / Night caller | `markets` tick settles due contracts/collections; `finance` accrues; `observation` alerts after. |
| Persisted state | Carried truth read: `field.compaction`/`deepCompaction`/`lime`, `perennialBlock`, `herd.disease`/`quarantineUntilDay`/`treatments`, lot `storageQuality`, `blacklistedBuyers`, reputations/standing, `scheduled` receivables. |
| Observation / alert | `buildObservation` sale/standing/withdrawal alerts; `get_food_safety_status` for holds/withdrawals. |
| Recovery action | Pre-sale remediation in gate 7; waiting out withdrawals/quarantine; `appeal_contract_default`. |
| Buyer / disposal gate | **Authoritative:** `livestockSaleGate` refuses `CLINICAL_SICK`, `QUARANTINE_BLOCK`, withdrawal, certification, and blacklisted buyers; `lotGradeHoldQuarantineBlock`/`sharedOutletLotBlock` refuse held lots; donation cannot bypass. |
| Ledger / NAV settlement | Sale proceeds posted via `postLedgerEntry`; valuation reflects carried grade; forced-liquidation hair cuts apply at terminal. |
| Exact source symbols | `engine/livestock-sale-gate.ts#livestockSaleGate`; `engine/buyer-standing.ts#getBuyerStanding`, `#buyerStandingBlock`, `#buyerStandingKey`; `engine/community.ts#communityStandingMultiplier`, `#communityTermsMultiplier`; `engine/soil-grading.ts#soilGradingQualityFactor`; `engine/perennial-blocks.ts#perennialBlockFactor`; `engine/crop-quality.ts#refinedRotationQualityFactor`; `engine/food-safety.ts` shared outlet blocks; `engine/market-system.ts` sale paths. |

## Same-truth checks

| Truth | Consumed by next-year grading | Consumed by buyer/refusal gate | Consistent? |
|---|---|---|---|
| Soil compaction / deep compaction / lime | Yes via `soilGradingQualityFactor` (`crop-completion-harvest.ts`, `observe-views.ts`) | Yes (sale price derives from harvested lot grade) | Yes |
| Weed seedbank / herbicide carryover | Yes via `soilMemoryYieldFactor` | Harvested lot grade carries it | Yes |
| Perennial age / care / disease / frost | Yes via `perennialBlockFactor` in `harvestBlock` | Fruit lot grade and price | Yes |
| Rotation history | Yes via `plantingRotationQuality` / `refinedRotationQualityFactor` | Harvest grade | Yes |
| Disease / withdrawal / quarantine | Yes (`herd.disease`, `withdrawal`, `quarantineUntilDay`) | **Refuses at every live outlet** | Yes |
| Stored lot holds/grade | Yes (`storageQuality`) | `lotGradeHoldQuarantineBlock`, `sharedOutletLotBlock` | Yes |
| Buyer standing / blacklist | Yes (`reputation`, blacklist) | `buyerStandingBlock` → `BUYER_SUSPENDED` | Yes |
| Neighbour standing | Yes (`neighbours[].standing`) | `communityStandingMultiplier` prices direct/local terms | Yes |

## Gaps

- **F-02:** Honey is a saleable product whose grade/price is derived from `apiaryStorageQuality`. Because `advanceHoneyStorage` resets the storage age on day 1, a carried honey lot is valued as if freshly stored — the buyer reads a *better* grade than the carried truth. This is the only identified case where next-year valuation is not continuous.
- No other case was found where a sale/disposal gate accepts a carried refusal state.

## Economic result

Not verifiable in this pass: the magnitude of next-year price/grade improvement or refusal has not been measured by a probe.
