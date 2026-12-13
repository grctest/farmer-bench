# Stage 5 - Application gates and setbacks

Setbacks, winter rules and prohibition gates must gate a real spread action and change the field's nutrient state, not just a report.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Base setbacks | Pass | source-verified | `src/farmbench/engine/manure-application.ts#MANURE_SETBACK_M` (water 30 m, well 30 m, house 90 m) read by `#manureSetbackCheck` |
| Calibrated feet table | Pass | source-verified | `#manureSetbackMetres` (200 ft watercourse, 50 ft incorporated/vegetated buffer, 800 ft Outstanding Iowa Waters) |
| Winter ban is state-context-based | Pass | source-verified | `#manureWinterSpreadAssessment`; caller `snowCoverCm`/`groundFrozen` echoed as ignored (`src/farmbench/tools/registry/manure.ts:455-490`) |
| Variance must be state-issued | Pass | source-verified | `#manureVarianceActive` requires an `emergency_dnr_variance` stamped with the crop year; a caller boolean is ignored (`registry/manure.ts:471-489`) |
| Caller animal-unit capacity ignored | Pass | source-verified | `registry/manure.ts:326-339` echoes `animalUnitCapacity` |
| Real field nutrient mutation | Pass | source-verified | `#calculateManureNutrients` from the profile bands (`manure-application.ts`); handler writes field N/P/K (`registry/manure.ts:420-455`) |
| Application record retained | Pass | source-verified | `ManureApplicationRecord` stored on the compliance seam (`lat.md/environmental-systems.md#Manure application`) |
| Spreader capacity / machinery / labour gate | **Absent** | source-verified | The tool description states "application labor, machinery, and cost are not modeled" (`registry/manure.ts:849`); no machine or capacity check exists in `applyManure` |
| Setback breach is priced | Pass | source-verified | "Free will with fines": committable, efficacy cut, violation recorded for the inspection lottery (`lat.md/environmental-systems.md#Manure application`) |
| Mass is drawn from one pool | Pass | source-verified | Herd pool/storage draw with `storageDrawn` markers (`registry/manure.ts`; `manure-storage.ts:538-555`) |

## Full trace

- **Public tool/action:** `apply_manure` (`src/farmbench/tools/registry/manure.ts:840-852`).
- **Handler:** `applyManure` (`registry/manure.ts:300-838`).
- **Mutation:** field soil nutrients, manure pool/storage, compliance application records (`registry/manure.ts:420-455`, `:700-838`).
- **Night caller:** the storage drawdown reconciles Night `appliedTodayKg` (`manure-storage.ts:538-555`).
- **Observation:** `applicationRules` projection (`registry/manure.ts:833`); compliance requirement rows (`lat.md/compliance-trade.md#Compliance filings`).
- **Ledger effect:** none for the application itself.
- **Source symbols:** `manureSetbackCheck`, `manureWinterSpreadAssessment`, `calculateManureNutrients`, `manureVarianceActive`, `applySoilAmendment` (compost path).
- **Evidence class:** source-verified.

## Analysis

The regulatory gates are unusually well built: state-derived winter context, a state-issued variance only, calibrated setbacks, caller capacity echoed as ignored, and a real nutrient write with an application record. The missing leg is operational: there is no spreader, no machinery hours, no labour and no cost, so an agent can apply manure across many fields with no capacity or cash friction. The tool says so explicitly, which makes it an honest advisory gap rather than hidden state, but it is still a material gap for the "insufficient spreader capacity" failure the brief asks about.

## Stage findings

- **MMP-01 (Medium):** land return has no spreader capacity or operating cost.
