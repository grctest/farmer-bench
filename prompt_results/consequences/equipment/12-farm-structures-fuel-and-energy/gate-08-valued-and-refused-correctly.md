# Gate 8 — Valued and refused correctly

Evidence class: **source-verified** (no runtime probe).

## One truth for value and refusal

| Outlet | Truth consumed | Symbol |
|---|---|---|
| Structure NAV | `structure.resaleValueCents` + full basis write-down; `structureNavBasisCents` + `structureWriteDownCents` | `scoring.ts:453-505` |
| Structure sale | `structureResaleValueAtCondition` capped at recorded build cost basis, then `auctionSettlement` (3% commission + transport) | `structures.ts:200-360`, `machinery.ts#auctionSettlement` (2218) |
| Structure lien / collateral | `lienSaleGuard` refuses sale; `sell_structure` returns `SALE_REQUIRES_LIEN_RELEASE` | `structures.ts:249-260` |
| Structure in use | occupancy guards for herd housing, lay-up machine, stored inventory, in-transit diesel, perennial block, processing/postharvest line, energy site, digester, active work order | `structures.ts#structureInUse` (60-175) |
| Stored grain sale | lots carry the Night-aged `grade`; `gradeAccepted` / `channelAcceptsGrade` gates; failed bin spoilage feeds shrink/grade | `market-channels.ts:690-760`, `market-system.ts:640-760` |
| Stored grain store | `store_grain` refuses a failed bin (`STRUCTURE_FAILED`) | `storage.ts:2686` |
| Diesel exit | `fuelLotExitGate` / `fuelLotOutletGate` refuse contamination and winter-grade mismatch; `fuelLotCollateralValueCents` = 0 if contaminated | `fuel-pricing.ts:103-190` |
| Diesel sale | `sell_*` checks `fuelLotOutletGate(lot,'sale')` and returns refusal with disposal cost | `market-channels.ts:714-735` |
| Diesel collateral | lender uses `fuelLotOutletGate(lot,'collateral')` and values 0 if refused | `lender.ts:219-225` |
| Diesel insurance | `fuelLotOutletGate(lot,'insurance')` | `insurance.ts:112` |
| Diesel burn | `refuel` gate with `requireWinter` and refusal on contaminated drawn lot | `machinery-logistics.ts:1005-1040` |
| Protected-cultivation value | `protectedYieldFactor`×`protectedCoverShare`×condition factor drives harvest yield; structure row priced in NAV | `protected-cultivation.ts:167-200`, `crop-completion-harvest.ts:907` |
| Energy/NAV | power continuity bucket from `derivePowerAvailabilityFactor` (opt-in) and `settlePowerExport` tariff | `power-system.ts:222-275,741-870`, `scoring.ts:600-780` |

## Laundering attempts and outcomes

| Attempt | Outcome | Evidence |
|---|---|---|
| Caller supplies a sale price for a structure | ignored, echoed in `ignoredArgs` | `structures.ts:240-250` (`IGNORED_STRUCTURE_PRICE_ARGS`) |
| Caller supplies `conditionGain` > 25 on `repair_structure` | clamped | `machinery-repair.ts:566-575` |
| Caller supplies `conditionGain` on construct work order | ignored, published `CONSTRUCT_CONDITION_GAIN_PCT` used | `registry-work-orders.ts:875-900` |
| Sell a structure from a lapsed/damaged build | condition-scaled, capped at cost basis; fail-closed if gross > booked cost | `structures.ts:249-270,300-340` |
| Sell/rebuild flip | build stamps `costBasisCents`; sale gross ≤ recorded cost; `structureRecordedCostBasisCents` | `structures.ts:340-360, 700-725` |
| Sell a structure still carrying lien | `SALE_REQUIRES_LIEN_RELEASE` | `structures.ts:249-260` |
| Sell a structure backing a live line/energy site/digester | `structureInUse` precondition | `structures.ts:88-165` |
| Contaminated diesel to another buyer / collateral / insurance | each outlet calls the same gate and refuses | `market-channels.ts:714`, `lender.ts:219`, `insurance.ts:112` |
| Store grain in failed bin | `STRUCTURE_FAILED` | `storage.ts:2686` |
| Conceal a damaged structure via year rollover / repair | no reset path; repair restores condition for paid cost; sale prices condition | `clock.ts:140`, `structures.ts`, `infrastructure-assets.ts` |
| Claim insurance on a damaged structure | non-crop claim derives loss from incident/event/asset evidence, coinsurance applies at 80% required | `non-crop-insurance.ts:57-180,660-740` |

## Gaps

- **F-02 (High):** the contamination refusal is correct but unreachable; only the `summer` grade gate
  is reachable from live state.
- **F-06 (Low):** `refuel` from the `pump` source lets a caller declare `grade: 'winter'` at the same
  per-litre price as summer (only `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` applies), so a caller label
  grants cold-start protection for free; yard deliveries are always summer, so consistent pricing of
  a winter blend is missing.
- **F-07 (Low):** `FUEL_LOT_EXIT_OUTLETS` lists `burn`, `custom_hire` and `feed_diversion` as outlets,
  but only `sale`, `insurance`, `collateral` are wired to `fuelLotOutletGate`; burn uses the lower
  `fuelLotExitGate` directly. Custom-hire/feed diversion are not implemented as diesel consumers.

## Evidence

`source-verified`: `structures.ts:60-360,453-740`; `market-channels.ts:690-760`;
`fuel-pricing.ts:103-190`; `lender.ts:219`; `insurance.ts:112`; `non-crop-insurance.ts:57-180`;
`scoring.ts:453-505`; `storage.ts:2686`.