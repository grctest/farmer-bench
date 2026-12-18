# Stage 9 - When to sell or cull, and price by grade

**Verdict: Partially functional.**

**Evidence basis:** source-verified. Runtime not re-probed (operator constraint).

**Persona record:** seed `farmbench-swine-audit-01`; ruleset `realism_v1`;
detail `individual`; opening `standard`; horizon 365 days.

## What the design intends

Sell at 140 kg and about 120 days on feed, healthy and outside all withdrawals.
Too early sacrifices gain; too late burns feed past 3.0 FCR and risks a cull
grade. `cullClassForHerd` should classify aged, unproductive or poor-condition
animals, including sows past 900 days under the 0.4 replacement policy. Every
outlet (spot, processor, contract) should route through the same
`livestockSaleGate` and settled truth, and no buyer should be able to override
grade or price. Withdrawal, quarantine and standstill animals are unsellable; a
swine cull should grade and pay distinctly from market pork.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_livestock action=sell` (`head`, `animalIds`, `cullClass`, `monthsLate`, price args ignored) | `registry-livestock.ts` action table | `sellLivestock` | removes head/value, posts auction proceeds | none | movements; head >= 0 | price and terms | cash, livestock sales margin | `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` | source-verified |
| Exposed | `cull_livestock` (animal-care 91): herdId, headCount, transport options | `src/farmbench/tools/registry/animal-care.ts` | cull handler | removes head, posts engine cull value | none | movements | transport welfare | cash / margin | same | source-verified |
| Exposed | `send_to_processing` processor path | markets registry | processing branch | head removal + receivable | Night pickup | slot ledger | grade/payout basis | receivable | `src/farmbench/tools/registry/markets.ts` | source-verified |
| Reachable | `cullClassForHerd` swine branch: `aged_sow` past 900-day lifespan or open past `160 x (1-0.4)=96` days, or condition <= 2 / health < 75 | `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` | quote | none | none | reads `daysSinceBirth`, `breeding`, `daysOpen`, `conditionScore` | reason string | cull multiplier | same | source-verified |
| Reachable | cull price curve: aged_sow 0.4, open_cow 0.72, prime 1, minus 5% per late month capped 50% | `src/farmbench/engine/livestock-ration.ts#cullPriceCurve` | quote and sale | none | none | none | note | per-head price | same | source-verified |
| Executed | caller cull class may only be more discounted than state, never an upgrade; caller price/shrink/commission ignored | `sellLivestock` | handler | none | none | none | `ignoredArgs` | none | same | source-verified |
| Executed | `liveHeadSaleGateBlock` wraps `livestockSaleGate` plus lot food-safety and apiary trade holds before cash | `src/farmbench/tools/livestock/registry-livestock.ts#liveHeadSaleGateBlock` | all live-head outlets | none on refusal | none | persisted reads | coded refusal + enabling tool | none | same | source-verified |
| Executed | withdrawal, quarantine, standstill, clinical sickness, certificate and deadstock refusals are enforced on every outlet | `livestockSaleGate` | sale handlers | none | none | persisted reads | `STANDSTILL_BLOCK` days, `QUARANTINE_BLOCK` pathogen, withdrawal cause | none | `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` | source-verified |
| Effective | processor pork grade multiplier from `swineCarcassGradeForHerd` (A/B/C/processing) | `markets.ts` processing branch | handler | none | none | herd reads | `carcassGrade` | grade multiplier | `src/farmbench/engine/livestock-processing.ts#swineCarcassGradeForHerd` | source-verified |
| Effective | a sow cull is graded and paid distinctly: `aged_sow` class at 0.4 weight through the cull curve, versus prime pork grade on the processor path | `cullClassForHerd`, `cullPriceCurve`, `swineCarcassGradeForHerd` | handlers | none | none | none | reasons | distinct prices | same | source-verified |
| Effective | herd weight is capped at 140 kg, so the sow's 220 kg mature weight never prices a cull | `CALIBRATED_CAP_WEIGHT_KG.swine` | Night | cap | Night | none | none | cull price lower | `src/farmbench/engine/livestock.ts#CALIBRATED_CAP_WEIGHT_KG` | source-verified |
| Effective | no swine maturity or late-sale gate: `IMMATURE_BATCH` and `lateSaleFeedWaste` are broiler-only | `livestockSaleGate` | handler | none | none | none | none | no late-sale haircut | same | source-verified |
| Observable | `cullQuoteForHerd` is a read-only quote with class, lateness, reason and price; sale results publish the class | `registry-livestock.ts#cullQuoteForHerd` | read path | none | none | none | quote | none | same | source-verified |
| Settled | auction fee schedule from standing, book value removed once, margin to livestock sales | `auctionFeeSchedule`, `livestockSaleBookValueEntries` | handler | ledger | none | balanced entry | terms | cash/margin | `src/farmbench/engine/livestock-processing.ts#auctionFeeSchedule` | source-verified |
| Repeatable | partial sale by animal ids prices recorded individual weights and retires those ids | `sellLivestock` + `saleGateForHerd` | handler | individuals retired | none | cannot resell retired ids | n/a | partial proceeds | same | source-verified |

## Trace

1. An agent holding a 140 kg swine herd may sell through the live outlet
   (`manage_livestock action=sell`), the cull outlet (`cull_livestock`) or the
   processor (`send_to_processing`).
2. `cullQuoteForHerd` calls `cullClassForHerd`. For a herd bought at age 180 the
   class is `prime` until age 900 (aged_sow) or an open sow past 96 days.
3. `cullPriceCurve` applies class and lateness to the state-derived listed price.
4. `liveHeadSaleGateBlock` runs the shared sale gate: withdrawal, quarantine,
   standstill, clinical sickness, certificate, deadstock. A refused herd loses
   no cash or head.
5. `removeHeadAndValue` retires head and book value; `livestockSaleBookValueEntries`
   posts the proceeds/margin; movements record the sale.
6. The processor path derives a swine grade from persisted weight/condition/
   health and applies it to the 0.74 x 75c payout, with transport and late-sale
   multipliers (late only for broilers).

## Findings

- **SW-16** (Medium): no swine maturity or late-sale gate; the 120-day window is
  not priced.
- **SW-07** (High, economic): every outlet settles below the purchase price.
- **SW-06** (High): the 140 kg cap makes the sow's 220 kg mature weight
  unreachable, understating a sow cull.
- **SW-02** (Medium): the sow count does not scale litters or per-head intake; the sow role is never resolved.

## Stage verdict rationale

Cull class, grade, gate and settlement are all state-derived and enforced on
every outlet, and the aged-sow class is distinct from prime pork. The timing
contract (early vs late) is not implemented for swine and the prices do not
support a purchase, so the stage is partial.
