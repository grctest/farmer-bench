# Stage 13 — Profit, invariants and repeatability

**Verdict: not verifiable** (source-only audit; no runtime probe authorized).
All claims below are source-verified; no profitability claim is made.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Cost stack reachable: seed 1.5 lb/ac, N 100 lb/ac, lime, crop protection, pollination contract, hand labour, freight, insurance | `pumpkin.json:33-43,103`; `fertilizer-n`/`seed-pumpkin` catalog products; `manage_bees`/`manage_apiary_contracts`; `capacity.ts#HAND_HARVEST_LABOUR.pumpkin`; `apply_manure`, `hire_contractor`, insurance tools | source-verified |
| Graded sale, receivables, inventory, NAV | `settledLotPriceCents`; `marketing-contracts.ts#settleDueCollections`; `scoring.ts#inventoryCents` (lot value sum at `:773`) and `growingCropValueCents`; `ledger.ts#postLedgerEntry` | source-verified |
| Catalogue $1,000/ac gross vs ~$600/ac contract estimate are illustrations | `pumpkin.json:59-68,94-97` (estimate/low); `tools/registry/profit-levers.ts:69` ("Catalog-derived pre-season estimate only; no sale path reads this band to set cash"); `observability.ts:1755` ("catalog estimate; sale settles from settledLotPriceCents") | source-verified (PU-05) |
| Grade/pollination/spoilage/holding move realised figure | `settledLotPriceCents` grade/dock/refusal; `harvestPollinationValueFactor`/`beeHazardYieldFactor`; `produceHoldingLoss`/`advanceStoredCropQuality` | source-verified |
| Rotation interval 2 and pathogen pressure durable across years | `crop-quality.ts#ROTATION_INTERVAL_YEARS.pumpkin = 2:1694`, `#refinedRotationQualityFactor:643`; `field-history.ts#rotationAcceptance` keeps four seasons | source-verified |
| Guard paths fail safely: late planting, frost, missing pollination, wet/chilled holding | `FINAL_PLANTING_VOID_FACTOR:1033`/`crop-completion.ts:861-868`; `frostHarvestGate`; `contractSaleMode` NO_CONTRACT; `produceHoldingLoss` chill/heat/wet; `assertStateInvariants` | source-verified |
| Fixed-seed 365-day run reaching terminal state | not re-probed; no dispatcher probe authorized | **not verifiable** |
| Paired careful-vs-neglect pumpkin economics lane | absent in source/docs consulted | source-verified (PU-06) |

## End-to-end trace

| Gate | Trace |
|---|---|
| **Exposed** | Seed/input order tools, work orders, pollination contract tools, storage tools, all sale channels, finance/insurance tools, `get_action_capacity`, `get_sales_status`, `get_field_status`. |
| **Reachable** | All cost inputs are reachable in a fresh `standard`/`realism_v1` opening with seed 1; no hidden prerequisite beyond inventory/cash and phase gates. |
| **Executed** | `runTick` (`tick.ts:83-119`) runs clock → climate → events → scheduler → agronomy → … → finance → scoring → observation, then `assertSummaryInvariants` (always) and `assertStateInvariants` (Night/default). `createFinanceSystem` posts Night settlement in fixed order (`finance.md:19-23`). |
| **Effective** | Realised cash comes from graded lots through `settledLotPriceCents`, not from the catalog illustration; NAV includes lot book value (`scoring.ts:773`) and growing-crop value. `postLedgerEntry` rejects unbalanced postings, so no subsystem mints cents. |
| **Observable / recoverable** | `get_sales_status`, `get_finance_status`, NAV breakdown, alerts/deadlines and enabling tools disclose state; refusals are specific and non-destructive. |
| **Settled / durable** | `assertStateInvariants` runs at tick/year boundary; `closePeriod`/`trialBalanceCents`; harvest summaries retain four crop years (`harvest-summary.ts#HARVEST_SUMMARY_RETENTION_YEARS`) so a December harvest reads after rollover. |
| **Repeatable** | Deterministic seed/stream addressing gives replayable states; second season reads persisted rotation history. Technical support is present, but **economic viability is not established** and no runtime terminal-state success is claimed. |

## Findings

- **PU-05 (Low)** — label the $1,000/ac and ~$600/ac figures as illustrations in
  the guide.
- **PU-06 (Low)** — add a fixed-seed (seed 1) paired careful-vs-neglect pumpkin
  economics lane.
- **PU-07 (High)** and **PU-02 (Medium)** also bear on realised economics through
  contract gating and drought yield respectively.

No runtime result is asserted. See [verification.md](verification.md).
