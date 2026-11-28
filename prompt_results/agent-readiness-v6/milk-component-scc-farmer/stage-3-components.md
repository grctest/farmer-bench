# Stage 3 — Components (Fully functional)

Fat/protein derivation, component pricing and worker skill now feed realized milk value.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `deriveMilkComponents:577`, `milkComponentPricing:727`, `milkSettlementValueCents:674`, `milkSccDiscountFactor:568` (`dairy-operations.ts`) |
| Effective | Pass | source-verified | collect calls `milkComponentPricing({...components,scc,antibioticScreenPositive,skillFactor:workerSkillFactor(state,boundMilker)})` (`registry-livestock.ts:1343-1348`) |
| Settled | Pass | source-verified | `netMultiplier` folds into collect/settlement value; ledger posted once |

## Trace

`milkComponentPricing` clamps `skillFactor` to 0.5..1.25 (`:755-757`) and folds it into `netMultiplier` (`:766`). Prior MC-02 (no live caller) is resolved. Component bases and premiums/penalties are legacy-calibrated but live; `CALIBRATED_DAIRY`/`woodLactationYieldLbPerDay` are advisory calibration references, not the settlement path.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Skill reaches price | source-verified | `registry-livestock.ts:1347`; `dairy-operations.ts:755-766` |
| Component pricing live | source-verified | `dairy-operations.ts#milkComponentPricing:727` |

Finding MC-02 resolved. No runtime probe.
