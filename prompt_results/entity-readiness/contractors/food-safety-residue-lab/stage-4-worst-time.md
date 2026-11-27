# Stage 4: Worst time and failure consequences

Checks marketing during withdrawal/positive screen rejects the lot and may fine.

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
| Exact source symbols | `food-safety.ts#residueTestAcrossLots#lotConsumptionBlock#apiarySaleBlocked`; `registry-livestock-sales.ts:628-706`; `food-safety-residue-lab.ts#ignoredResultArgs` |

## Stage-specific reality

Sale-side `residueTestAcrossLots` uses `withdrawalActive` from `matchingWithdrawalActive`, giving a 0.65 residue risk on a failing draw (`food-safety.ts:124,153-183`), and a failed sale posts the 30,000c fine once under a `fineKey` marker plus a buyer-standing -10 hit (`registry-livestock-sales.ts:628-706`). `lotConsumptionBlock` rejects held, unsound, untraceable or failed-result lots. `apiarySaleBlocked` rechecks honey at sale time rather than only at harvest (`food-safety.ts:516-536`). A forged `passed`/`result` argument is echoed in `ignoredArgs` (`food-safety-residue-lab.ts:22-34`).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Marketing during withdrawal rejects and fines | registry-livestock-sales.ts:615-706 | source-verified | full |
| Caller cannot self-certify negative result | food-safety-residue-lab.ts:22-34,101 | source-verified | full |
| Agent lab positive screen unreachable | food-safety-residue-lab.ts:108-121 | source-verified | defect — H-1 |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | full |
| Reachable | full |
| Executed | full |
| Effective | partial |
| Observable | full |
| Settled | full |
| Repeatable | source-only |

## Findings

H-1

## Stage verdict

Buyer-side enforcement is strong; lab-side positive screen is not reachable.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
