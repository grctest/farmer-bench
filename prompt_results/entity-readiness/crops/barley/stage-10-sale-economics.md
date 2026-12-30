# Stage 10 — Sale economics by quality grade

## Scope

Feed bid 450 ¢/bu with a malting premium; `GRADE_DISCOUNTS`,
`settledLotPriceCents`, `buildSettlementTicket` on **every** outlet; no
caller-supplied price; freight/shrink/moisture dockage; `feed` vs `malting`
cash gap; `contractSettlementMode` and `CONTRACT_FALLBACK_FACTOR = 0.8`; DON
rejection not paid at malting.

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | pass | `sell_spot`, `settle_elevator`, `sign_specialty_contract` / `settle_specialty_contract`, `sell_direct`, `manage_coop` sale paths, `get_specialty_terms`, `get_elevator_matrix`. |
| Reachable | pass | Buyer/standing and contract requirements; `settle_elevator` needs a hauled lot (`L-...-ELEV`) or lot id. |
| Executed | pass | `settledLotPriceCents` called from `markets-tool-sell-spot.ts`, `logistics.ts` (elevator), `markets-specialty.ts`, `market-channels.ts`, `markets.ts`, `lease-engine.ts`, `animal-enterprises.ts`; `buildSettlementTicket` builds the ticket; malting premium applied in `settle_elevator` and `settle_specialty_contract`. |
| Effective | **partial** | `GRADE_DISCOUNTS`: `malting: 0`, `feed: 0.12`, `sample: 0.15`; `barleyMoistureDockCentsPerBu` applied inside `settledLotPriceCents`; DON ≥50 resolves grade to `sample` (zero-payable) and `malting` with germination <95 resolves to `feed`; caller price keys ignored per anti-mint tests. **But** F-01/F-05 mean a dried in-spec lot can carry `feed` grade at spot while the elevator/specialty claim pays the malting premium. |
| Observable | pass | Lot readout publishes `basePriceCentsPerUnit`, `gradeDiscountRate`, `netQuoteCentsPerUnit`, `proteinPct`, `maltingProteinBandPct`, `germinationPct`, `moisturePct`, `safeStorageMoisture*`, `mycotoxinRiskIndex`, `donRiskPct`, `fusariumRejected`, `blockedReason`/`blockedTool`; `cropQualityOutlook` (advisory storability/germination decay). |
| Settled / durable | pass | `postLedgerEntry` posts cash once; elevator settlement idempotency by ticket id; `ALREADY_SETTLED` on replay; sublots consumed (`consumeInventoryQuantity`). |
| Repeatable / economical | not probed | No fixed-seed run. |

## Loop trace

| Link | Source |
|---|---|
| Tool / action | `sell_spot` (markets-tool-sell-spot.ts), `settle_elevator` (logistics.ts), `settle_specialty_contract` (markets-specialty.ts) |
| Schema | `lotId`, quantity, buyer/channel; caller price/grade keys echoed as ignored; malting claim spec for specialty |
| Registration | `tools/registry/markets-tool-sell-spot.ts`, `logistics.ts` order 54, `markets-specialty.ts` |
| Availability | saleable lot (`assertLotSaleable` severe gate), buyer standing, phase; drying required above 15% |
| Handler | price chain: `lotQualityPricingInputs` → `settledLotPriceCents` → `buildSettlementTicket` → `postLedgerEntry` |
| Engine mutation | inventory decrement, lot removal/partial, elevator ticket record, cash |
| Scheduler / Night | Night `market-system.ts` grain shrink/price aging; settlement on call |
| Persisted state | `state.elevator.settlements`, ledger, inventory, `cropQualityOutlook` |
| Observation / alerts | sell-quote preview, blocked reason + enabling tool, `get_elevator_matrix`, `get_market_report` |
| Ledger / NAV | cash + receivables; inventory value reduced |
| Evidence | `source-verified` |

## Checks and outcomes

- Feed floor: 450 ¢/bu catalog `base_price`; malting premium
  `MALTING_PREMIUM_CENTS_PER_BU = 150`; feed discount
  `MALTING_FEED_DISCOUNT_CENTS_PER_BU = 40`; `GRADE_DISCOUNTS.feed = 0.12`,
  `malting = 0`, `sample = 0.15`.
- `settledLotPriceCents` refuses a lot whose `grade` resolves `sample` with
  `zeroPayable`, applies DON ≥50 → `sample`, germination <95 on `malting` →
  `feed`, and `barleyMoistureDockCentsPerBu`; lot book value is a cap, never a
  floor.
- `contractSettlementMode`: `CONTRACT_GATED_CROPS` includes `barley`;
  `CONTRACT_FALLBACK_FACTOR = 0.8` multiplies settlement when no open
  contract/buyer exists; `ipBackedContractFactor` only for soybean programmes.
- Malting premium: `settle_elevator` re-evaluates `maltingContractClaimStatus`
  from the harvest report (protein, current lot moisture, germination, DON,
  fusarium) and `settle_specialty_contract` gates on
  `MALTING_SPEC_REQUIRED` before paying `price + 150`.
- Freight/handling/shrink: `settle_elevator` runs `wetLotSettlementAdjustment`,
  `crackedGrainDockageCents`, inspection reveal, bin-mixing grade downgrade;
  ticket lines include moisture_shrink, drying_charge, grade_discount,
  cracked_grain_dockage, bin_mixing_dockage, mycotoxin_dockage, handling_fee,
  freight.

## Findings

- F-01 (High) / F-05 (Medium): malting grade vs malting claim inconsistency
  across outlets.
- F-08 (Low): plan's protein spec differs from `MALTING_PROTEIN_BAND_PCT`.
