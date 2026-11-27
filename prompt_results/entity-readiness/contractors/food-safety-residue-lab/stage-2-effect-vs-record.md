# Stage 2: What it does vs what it only records

Checks that a test result changes sale eligibility and that a positive screen is reachable.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `src/farmbench/tools/registry/food-safety-residue-lab.ts#foodSafetyResidueLabToolEntries`: `run_residue_test` (order 63.71), `cancel_residue_test` (63.72), `clear_honey_residue`; read surface `get_food_safety_status` in `w3-read-tools.ts`. |
| Exported schema | `run_residue_test` has a hand-written closed schema: `lotId` (minLength 1), `testKind` enum ['antibiotic-screen','foreign-matter'], optional `productId`, `sampleId`; required lotId+testKind. Caller result/fee/fine keys are echoed in `ignoredArgs`. |
| Registration / availability | Each entry registered once; `TOOL_BY_NAME` duplicate guard; domain `observe`, phase M/A/E. |
| Handler | `run_residue_test` calls `residueTestRequired`, `matchingWithdrawalActive`, `traceabilityComplete`, `residueTestOutcome`, `withPersistedResidueResults` and `postLedgerEntry`; sale-side gates call `residueTestAcrossLots`, `lotConsumptionBlock` and `apiarySaleBlocked`. |
| Engine mutation | Persists `residueTestResult` on the lot, posts a 1,500c `professional_fees`/`cash` pair, and recomputes cash. Sale paths persist `residueFinePosted`, violation and standing hits. |
| Scheduler / Night caller | Withdrawal clocks advance via tick-based arithmetic (`withdrawalTicks` converted from catalog days) in livestock treatment paths; no separate Night lab queue. |
| Persisted state / invariants | Lot `residueTestResult`, `apiaryResidueViolation`/honey hold, `extendedSystems.marketSalePaths.residueFinePosted`; `assertFoodSafetyState` and `assertApiaryContracts` validate seams from `assertStateInvariants`. |
| Observation / alert | `get_food_safety_status` publishes residueRequired, withdrawalActive, lot hold and apiary block (`w3-read-tools.ts:420-476`); rejection codes carry enabling tools. |
| Ledger / NAV settlement | Fee posts at test time; 30,000c fine posts at a failed livestock sale (`registry-livestock-sales.ts:639-666`) with buyer standing -10; honey holds clear through `clearApiaryResidueViolation`. |
| Exact source symbols | `food-safety.ts#residueTestOutcome#lotConsumptionBlock#RESIDUE_TESTED_PRODUCTS`; `food-safety-residue-lab.ts#run_residue_test`; `registry-livestock-sales.ts:615-670` |

## Stage-specific reality

`withPersistedResidueResults` stamps the lot; `lotConsumptionBlock` (`food-safety.ts:437-499`) returns `RESIDUE_HOLD_ACTIVE` for a persisted failed result or active lot hold, and livestock sale paths call `residueTestAcrossLots` with `withdrawalActive` from state (`registry-livestock-sales.ts:615-670`). However `run_residue_test` refuses to test while withdrawal is active (`food-safety-residue-lab.ts:108-121`) and `residueTestOutcome` gives baseline residue risk 0 when no withdrawal (`food-safety.ts:123,153-155`), so a positive antibiotic screen cannot be produced by the lab tool (H-1). Its persisted `fineCents` is forced to 0 (`food-safety-residue-lab.ts:156`).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Result gates every sale outlet | food-safety.ts:437-499; sale caller scan | source-verified | full |
| Positive screen reachable through lab tool | food-safety.ts:123,153-155; food-safety-residue-lab.ts:108-121 | source-verified | not reachable — H-1 |
| Lab result carries published fine | food-safety-residue-lab.ts:156 | source-verified | not wired — H-1 |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | full |
| Reachable | full |
| Executed | full |
| Effective | partial |
| Observable | full |
| Settled | partial |
| Repeatable | source-only |

## Findings

H-1

## Stage verdict

Sale-side enforcement is real; the advertised positive-screen/fine path is not reachable from the lab service itself.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
