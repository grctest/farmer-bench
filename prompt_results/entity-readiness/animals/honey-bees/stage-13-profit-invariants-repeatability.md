# Stage 13 - Profit, invariants and repeatability

## Verdict

**Partially functional, economic result not established.** The ledger, NAV, invariants and once-keys are durable and replay-safe, but no fixed-seed 365-day apiary was run. Source arithmetic shows a thin honey margin against the winter reserve, with pollination fees carrying the enterprise; that is arithmetic, not a profitability proof.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Ledger | Establish debits `apiary` 25,000c and credits cash; feed moves inventory to the apiary reserve and expenses consumed syrup; treatment/requeen/split move inventory to chemical/veterinary; harvest posts inventory/livestock_sales and labor/cash; disposal posts losses; sale posts cash; contracts post once-keyed deposit, refund and settlement legs | tool handlers, `postLedgerEntry`, `postOnceKeyedLedgerEntry` | source-verified |
| NAV | `apiary` hive values (sum of `valueCents`) are a NAV bucket with its own haircut; the honey-grade quality adjustment is separate | `src/farmbench/engine/scoring.ts` (`apiary` bucket, `assembleNav`) | source-verified |
| Invariants | Every tick validates apiary numeric bounds, unique colony ids, treatment/queen consistency, high-water mark, contract settlement and chain audit | `src/farmbench/engine/state/invariants.ts`, `#assertApiaryContracts` | source-verified |
| Once-per-year/per-key | Winter loss stamps `winterLossAppliedYearIndex`; deposit/refund/settlement and chore overtime are ledger once-keys; harvest is once per apiary day | `createApiarySystem`, `src/farmbench/engine/apiary-booking-fee.ts` | source-verified |
| Guard paths | `buy_livestock` cannot buy bees; the 31st colony is `CAPACITY_EXCEEDED`; a second treatment during withdrawal is refused; forced treatment condemns and flags residue; bloom spray docks the contract fee and can cost drift health; a mown strip reaches dearth; a lost colony reconciles its contract | stages 1, 3, 5, 9, 12 | source-verified |
| Repeatability | Constants are stateless and keyed by year/day; the 45-day regrowth window uses `yearIndex*365 + day` ordinals, so it crosses the year boundary; mite growth, queen failure and winter loss are re-derived each year | `bloomBonusForField`, `createApiarySystem` | source-verified |
| **Fixed-seed year** | Not executed in this audit (rules forbid the full suite and runtime probes without authorisation) | - | not re-probed |

## Source arithmetic (one colony, catalog rates)

- Nectar inflow per tick at 20,000 bees, 80% health, placement 1, water 1: `0.08/4 * 2 * 0.8 = 0.032 kg` before forage weather. Over 181 nectar days at forage 1.0 that is 23.2 kg (51 lb); at forage 0.8 it is 18.5 kg (41 lb).
- The winter ration is 15 kg per colony, consumed from honey first. A colony that is not harvested leaves roughly 3.5-8 kg (8-18 lb) of honey after winter at those forage levels.
- Honey values at the catalog 500c/lb: about 4,000-9,000c per colony-year, against a 25,000c establishment cost and a winter-loss expectation near 30% of hive value.
- Pollination contracts are the larger lever: the calibrated midpoint is 7,750c per delivered hive, and a settled contract pays `fee * fulfilled * (1-dock) * forage * coverage * risk`. One accepted contract per farm-year is enforced (`DUPLICATE_YEAR`), so the fee is capped by one contract.

These numbers show the enterprise is not obviously unprofitable, but they also show that honey alone barely clears the winter reserve and hive losses. Only a fixed-seed 365-day run can establish the economic result, and it was not run.

## Findings

No finding of its own; the repeatability gaps it inherits are HB-01 to HB-16.
