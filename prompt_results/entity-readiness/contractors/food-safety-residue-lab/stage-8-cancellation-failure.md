# Stage 8: Cancellation, penalties and failure modes

Checks re-sampling/cancel paths and defined positive-result disposal.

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
| Exact source symbols | `food-safety-residue-lab.ts#cancelResidueTest#clear_honey_residue`; `food-safety.ts#lotConsumptionBlock#clearApiaryResidueViolation`; `tools/tool-codes.ts` |

## Stage-specific reality

`cancel_residue_test` is explicitly non-destructive and only refuses unknown lot or already tested (`food-safety-residue-lab.ts:203-260`). Failed sales return `RESIDUE_REJECTED` with a fine outcome and violation marker; blocked honey requires `clear_honey_residue` with a verified flag (`food-safety.ts:539+`; `food-safety-residue-lab.ts:259-313`). Rejection codes (WITHDRAWAL_ACTIVE, UNKNOWN_LOT, VALIDATION_ERROR, TRACEABILITY_INCOMPLETE, RESIDUE_HOLD_ACTIVE, RESIDUE_REJECTED) are registered in `tool-codes.ts`.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Non-destructive re-sample/cancel | food-safety-residue-lab.ts:203-313 | source-verified | full |
| Positive result has rejection/disposal path | registry-livestock-sales.ts:628-706; food-safety.ts:539+ | source-verified | full |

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

L-3

## Stage verdict

Failure paths are recoverable without clearing blocks incorrectly.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
