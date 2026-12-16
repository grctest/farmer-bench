# Stage 4 - Quality

## What works (source-verified)

- Milk components and pricing derive from persisted herd truth:
  `deriveMilkComponents`, `milkComponentPricing` and `milkSccDiscountFactor`
  discount high cell counts; `milkGrade` grades the lot and `milkOutletBlock`
  derives grade, hold, quarantine and tank-temperature dump truth once for the
  processor and every alternate outlet.
- `milkSpoilageShare(tankTempC)` prices hours in a warm tank as a cold-chain
  break, so warmed milk loses value even without a full dump.
- A product spill quarantines the milk lot and herd until paid cleanup, and
  antibiotic withdrawal blocks the sale.

## Gaps for an agent

- The SCC discount and the dump share both reduce payable milk, but the sale
  readout does not itemise which share came from heat versus SCC versus
  withdrawal (Low).
- `milkSpoilageShare` and `tankDumpShare` are two warm-tank curves with
  different shapes; nothing documents which is applied at which outlet
  (Medium).

## Verdict

**Functional**: warmed/dumped milk is scored and discounted at settlement.
