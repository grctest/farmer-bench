# Stage 3 — Components

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do fat/protein derivation, Class III bases, component premiums/penalties and grade thresholds reach lot value and cash?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/dairy-operations.ts#deriveMilkComponents` (1155), `#milkComponentPricing` (1389), `#milkSettlementValueCents` (1259), `#milkSccDiscountFactor` (1145) |
| Calibrated | `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DAIRY` (Class III bases, 3.1%/3.8% component gates, SCC bands), `#sccPriceAdjustmentCentsPerCwt` |
| Skill | `milkComponentPricing` clamps caller `skillFactor` to 0.5..1.25 (`dairy-operations.ts:1417-1428`); the collect handler passes `workerSkillFactor(state, boundMilker)` (`registry-livestock.ts:1740`) |
| Sale | `sell_product product=milk` settles at the derived value; `milkOutletBlock` grades temperature/SCC/antibiotic once for processor and alternates |
| Persisted state | milk raw lots, herd SCC, components derived per collect
| Observation/alert | grade/price readout
| Ledger/NAV | milk inventory and sale proceeds
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass (worker skill reaches realized price); Observable pass; Settled pass; Repeatable pass.
