# Stage 8 - Failure modes and recovery

Each guard must reject specifically, non-destructively and recoverably without minting cash or nutrients.

**Verdict: Partial.**

## Evidence matrix

| Forced guard | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Storage overflow | Pass | source-verified | Clamp at headroom plus one-time fine and `MANURE_OVERFLOW` notice (`src/farmbench/engine/manure-storage.ts:571-616`); overflow mass is removed from the pool, not minted (`:691-698`) |
| Missed collection | Pass | source-verified | `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` notices and once-per-due-day fines (`lat.md/environmental-systems.md#Night-bound inspection and advisory separation`) |
| Expired dead-stock deadline | Pass | source-verified | `#deadStockDeadlineHours` severity-scaled deadline; disposal compounding has a bounded cap (`lat.md/livestock-systems.md#Welfare and husbandry`) |
| Setback breach | Pass | source-verified | Committable with efficacy cut and violation recorded (`manure-application.ts#manureSetbackCheck`) |
| Winter ban | Pass | source-verified | Split snow/frozen windows, liquid CFO > 500 AU only, state variance only (`#manureWinterSpreadAssessment`, `#manureVarianceActive`) |
| Insufficient spreader capacity | **Not modeled** | source-verified | No machine/capacity gate on `apply_manure` (`src/farmbench/tools/registry/manure.ts:840-852`, `849` says labor/machinery/cost are not modeled) |
| Caller-forged nutrient value | Pass | source-verified | Nutrients derive from `#calculateManureNutrients` and the profile id; caller capacity/flags are echoed as ignored (`registry/manure.ts:326-339`, `455-490`) |
| MMP filing below threshold | Pass | source-verified | `PREREQUISITE` with `statusTool: get_mmp_status` (`src/farmbench/tools/registry/compliance.ts:79-89`) |
| Annual update before initial | Pass | source-verified | `PREREQUISITE` (`compliance.ts:94-103`) |
| Double initial filing | Pass | source-verified | `ALREADY_FILED` (`compliance.ts:104-113`) |
| Annual update with nothing due | Pass | source-verified | `PREREQUISITE` (`compliance.ts:118-131`) |
| Filing without cash | Pass | source-verified | `INSUFFICIENT_FUNDS` with `borrow_operating_line` (`compliance.ts:147-158`) |
| Facility cap | Pass | source-verified | `MAX_MANURE_FACILITIES` refusal (`manure-storage.ts:363`) |
| Late penalty recovery | Pass | source-verified | Filing clears the due years; markers stay so the penalty cannot re-post (`compliance.ts:643-647`, `705-706`) |

## Full trace

- **Public tool/action:** `apply_manure`, `manage_manure`, `file_report`.
- **Handler:** as cited above.
- **Mutation:** none on rejection.
- **Night caller:** `sweepMmpDeadlines`, `advanceWasteNightTick`.
- **Observation:** specific codes plus `enablingTool`/`statusTool` in the refusals.
- **Ledger effect:** fines on accepted breaches only.
- **Source symbols:** `sweepMmpDeadlines`, `manureSetbackCheck`, `manureWinterSpreadAssessment`, `registerManureFacility`.
- **Evidence class:** source-verified.

## Analysis

The regulatory failure paths are specific and recoverable, and the mass/money guards do not mint. The one unmodelled failure is spreader capacity: `apply_manure` has no machine requirement, so "insufficient spreader capacity" cannot occur. That is a documented advisory gap.

## Stage findings

- **MMP-01 (Medium):** no spreader capacity or cost to fail.
