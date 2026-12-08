# Verification - dairy-cull and replacement farmer

## Fixed setup

Seed 42, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days, livestock detail `individual`. **Runtime: not re-probed** (no authorized dispatcher probe; no `bun test`; no model provider).

## What was verified

| Claim | Class | How |
|---|---|---|
| Cull value applies a condition factor and ignores caller price | source-verified | read `livestock-breeding.ts:90-167`, `registry-livestock.ts:2539-2574,2694-2729` |
| Caller cull class/lateness can only worsen | source-verified | `registry-livestock.ts:2703-2724` |
| Cull class derived from SCC/yield state | source-verified | `livestock-cohorts.ts#cullClassForHerd` (lat.md cites) |
| `buy_livestock` seeds caller lactation day at catalog price (DC-01) | source-verified | `registry-livestock-sales.ts:1846-1859,1939-1945,2095-2097`; `dairy-operations.ts:304-318` |
| Arrival standstill, quarantine, withdrawal, certificate share one gate | source-verified | `livestock-sale-gate.ts:405-691` |
| Processor capacity is a persisted slot ledger checked before head removal | source-verified | `livestock-processing.ts#withProcessorSlotBooking` (lat.md cites) |
| Auction fees/reserve/shrink are engine-owned | source-verified | `livestock-processing.ts:540-643`; `registry-livestock-depth.ts:87-88,376-418` |
| Replacement target has live readers but is advisory | source-verified | `registry-livestock-depth.ts:937`, `foundation.ts:420` |
| Scheduled processor pickups settle on Night | source-verified | `market-system.ts:437` |

## What was not verified

- No 365-day run: profitability, empty-stall economics and a second buy-cull-replace cycle are **not established**.
- Milk cold-chain and dairy processing were not audited (out of scope except where turnover changes them).
- Exact runtime dispatcher normalization for every argument alias was not exercised.

## rg/grep queries used

- `export (function|const) (cullValueCents|defaultCullPriceCentsPerHead|DEFAULT_CULL_WEIGHT_KG|gestationLossProbability|advanceHerdGestation)` in `engine/livestock-breeding.ts`
- `export (function|const) (cullClassForHerd|saleGateForHerd|nextGeneticsRecordSequence|MOVEMENT_RECORD_CAP|ANIMAL_PAGE_LIMIT)` in `engine/livestock-cohorts.ts`
- `export (function|const) (livestockSaleGate|appendHerdMovement|HERD_MOVEMENT_CAP|movementPage|issueMovementCertificate|certificateForHerd|procedureAdjustedSaleCents|LIVESTOCK_SALE_GATE_CODES)`
- `export (function|const) (auctionFeeSchedule|AUCTION_BID_SPREAD_FRACTION|processorDeliverySlots|DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD|processorPickupFromSale|auctionSale|cullSettlementCents|processorTransportSettlement|processorDailyCapacity)` in `engine/livestock-processing.ts`
- `replacementTargetForHerd|replacementRate` across `src/farmbench`

## Evidence summary

10 source-verified claims, 0 committed-artifact, 0 runtime-probed, 0 historical-only claims used as proof. Findings: 0 Critical, 1 High (DC-01), 0 Medium, 3 Low (DC-02, DC-03, DC-04). No finding was invented beyond source.

## Verdict

**Partially functional** overall. Technical support is strong for cull signals, sale gates and outlet settlement; the replacement-purchase path has DC-01. Economic viability is **not established**.

## Enhancement pass

**Re-verified (source-verified):** DC-01 (`registry-livestock-sales.ts:1850-1859,1936-1945,2063,2095-2097`; `dairy-operations.ts:304-318`), DC-02 (`registry-livestock-depth.ts:937`; `foundation.ts:420`), DC-03 (same current call sites vs the prompt's `:719`/`:324`), DC-04 (`livestock-constants.ts:56-81`; `registry-livestock-sales.ts:1500,1735`).

**New:** none - no additional defect in the buy-cull-replace area met the source-verified evidence standard.

**Could not re-verify:** any 365-day turnover economics, empty-stall dynamics or a second buy-cull-replace cycle; no dispatcher probe was authorized, so runtime is not re-probed.

**Queries used:** `lactating|lactationDay|purchaseLactationDay|purchase_price_cents_per_head`, `export function purchaseLactationDay`, `replacementTargetForHerd`, `HERD_HOUSING_CAPS|divergentHerdCapacitySpecies`, `HERD_CAPACITY_CAPS`, `weightKg|weight_kg|ignoredPurchaseArgs`.

**Evidence-class summary:** source-verified - all four originals; committed-artifact - `lat.md/livestock.md`, `lat.md/livestock-systems.md`; runtime-probed - none; historical - the prior DC-02 note in the prompt.
