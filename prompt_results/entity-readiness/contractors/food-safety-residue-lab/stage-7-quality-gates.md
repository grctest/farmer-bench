# Stage 7: Service quality and gates

Checks outcome reads treatment records, withdrawal, lineage and apiary state.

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
| Exact source symbols | `food-safety.ts#residueTestOutcome#traceabilityComplete#matchingWithdrawalActive#apiarySaleBlocked#clearApiaryResidueViolation`; `food-safety-residue-lab.ts#sourceHerdIdsOf` |

## Stage-specific reality

`residueTestOutcome` draws on stable `events` stream coordinates keyed by product+lot (`food-safety.ts:160-200`) and reads `withdrawalActive` and `traceable` from callers that derive them from state. `traceabilityComplete` checks lot lineage (`food-safety.ts:310-341`); `matchingWithdrawalActive` scopes source herds for processed goods (`:70-95`); `apiarySaleBlocked` fires for honey with unresolved violation or active withdrawal hold (`:516-536`); `clearApiaryResidueViolation` is the recovery path (`:539+`).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Outcome reads persisted treatment/lineage | food-safety.ts:70-200; food-safety-residue-lab.ts:36-44 | source-verified | full |
| Honey block live at sale | food-safety.ts:516-536; markets.ts:727 | source-verified | full |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | full |
| Reachable | full |
| Executed | full |
| Effective | full |
| Observable | full |
| Settled | full |
| Repeatable | source-only |

## Findings

none recorded for this stage

## Stage verdict

Quality gates are live; no advisory-only lot gate found.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
