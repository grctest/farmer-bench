# Stage 5 — Observable and recoverable

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Withdrawal/clock observable | `get_food_safety_status` returns per-herd `withdrawal.active`, `ticksRemaining`, `blockingTreatmentId`, treatment rows and apiary block (`w3-read-tools.ts:428-482`); herd detail `withdrawalClocks` (`observe-views.ts#herdWithdrawalClocks`, `observe.ts:1499-1558`) | source-verified |
| Outcome/fine/withdrawal observable before buying | `get_residue_status` returns `required`, `withdrawalActive`, `riskPct`, `fineCents`, `testedLotIds`, `failedLotIds` from `residueTestAcrossLots` (`quotes.ts:847-867`); fine constant published (`w3-read-tools.ts:482`) | source-verified |
| Specific, non-destructive rejection codes | `UNKNOWN_LOT`, `VALIDATION_ERROR`, `WITHDRAWAL_ACTIVE`, `QUARANTINE_BLOCK`, `LOT_REFUSED` classes, `ALREADY_TESTED`, `RESIDUE_REJECTED`, `ANTIBIOTIC_SCREEN_POSITIVE`, `TRACEABILITY_INCOMPLETE`, `HONEY_RESIDUE_VIOLATION`; all refusals return the unchanged state (tool:215-243, 410-432, 470-480; sales :821-909) | source-verified |
| Enabling tools named | refusals carry `enablingTool` (`livestockSaleEnablingTool('WITHDRAWAL_ACTIVE')` tool:171, `get_food_safety_status` tool:379, `clear_honey_residue` in `honeyTradeBlocked` at `registry-apiary-harvest.ts:54`, `get_residue_status` in `quotes.ts`) | source-verified |
| Cancel/re-sample is non-destructive | `cancelResidueTest` never erases a completed result; only `UNKNOWN_LOT`/`ALREADY_TESTED` (tool:392-433) | source-verified |
| Positive result / failed lot recovery | **missing:** a failing `residueTestResult` is persisted but no lot hold, unsound grade, quarantine stamp or `refusalReason` is written (`tool:282`, `food-safety.ts:406-425`); `lotGradeHoldQuarantineBlock` (`:590-625`) does not read the result, so `disposeRefusedLot` (`:739-800`) returns `LOT_NOT_REFUSED` and every disposal wrapper declines; the enabling tool named by `lotConsumptionBlock` is the read-only `get_food_safety_status` (`:934-936`) | source-verified — FSL-03 |
| Apiary recovery is state-bound, but `verified` is a no-op | `clearApiaryResidueViolation(state, colonyId, _verified)` ignores the third argument (`food-safety.ts:1048-1079`); it requires disposal (`honeyKg<=0`) or a `chainAudit residue_test pass` or **any** honey lot with a passing `residueTestResult`. Schema advertises `verified` and the description says `verified:true` suffices (`tool:448-457`) but the result is not echoed as ignored | source-verified — FSL-02 |
| Standing/reputation disclosure | sale rejection decrements `marketSalePaths.counterpartyStanding.livestock_buyer` by 10 (`registry-livestock-sales.ts:890-893`), read by `getBuyerStanding` (`buyer-standing.ts:162-177`); the lab tool's `recordViolation` only logs a violation (`compliance.ts:1064-1098`) and never calls `recordViolationReputation` (`reputation.ts:277`) | source-verified — FSL-06 |

## Complete trace

- **Public tool/action + schema:** `get_residue_status` (phase `*`), `get_food_safety_status` (phase `*`), `cancel_residue_test`, `clear_honey_residue` (`verified` arg), result `ignoredArgs`/`enablingTool` fields.
- **Registration/availability predicate:** read tools always available; lab tools `M/A/E` via `registry.ts:1054`.
- **Handler:** `runResidueTest` result assembly (tool:364-383), `cancelResidueTest`, `clearHoneyResidue`; sale rejection data at `registry-livestock-sales.ts:897-909`.
- **Engine mutation:** none on read/refusal; apiary flag on clearance; NAV residue bucket on persisted result.
- **Scheduler/Night caller:** inspection lottery can price a recorded `residue_test` violation on Night (`finance-night.md#Transfers and compliance`); no lab-specific deadline is scheduled.
- **Persisted state & invariants:** `residueTestResult` (`invariants.ts:473-508`), compliance violation (`compliance.ts:1064`), apiary flag (`invariants-livestock.ts:742`).
- **Observation/alert:** both status tools share the sale gate; `RESIDUE_REJECTED` and `HONEY_RESIDUE_VIOLATION` carry specific codes.
- **Ledger/NAV settlement:** fee/fine posted at call; blocked lot pays zero; failing result writes NAV down `-500c` (`scoring.ts:559, 723-731`).
- **Exact source symbol:** `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#clearApiaryResidueViolation`, `src/farmbench/tools/registry/food-safety-residue-lab.ts#cancelResidueTest`.

## Assessment

**Fail on recoverability.** Observation and rejection codes are strong, but a failed lot has no lawful disposal path (FSL-03), and honey residue clearance accepts a `verified` argument it ignores plus an unrelated passing lot screen (FSL-02). Standing consequences are partial and not owned by the lab (FSL-06).
