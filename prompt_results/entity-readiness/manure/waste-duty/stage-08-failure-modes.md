# Stage 8 - Failure modes and recovery

Each guard must reject specifically, non-destructively and recoverably without minting cash or nutrients.

**Verdict: Partial.**

## Evidence matrix

| Forced guard | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Storage overflow | Pass | source-verified | Headroom cap plus one-time fine (`src/farmbench/engine/manure-storage.ts:571-616`) |
| Missed collection | Pass | source-verified | Dated marker and `COLLECTION_MISSED` with `collect_waste` (`src/farmbench/engine/waste-system.ts:476-512`) |
| Expired dead-stock deadline | Partial | source-verified | Deadline check exists but uses a hardcoded 0.5 severity (`:662`); disposal compounding is bounded (`lat.md/livestock-systems.md#Welfare and husbandry`) |
| Setback breach | Pass | source-verified | Committable with efficacy cut and recorded violation (`src/farmbench/engine/manure-application.ts#manureSetbackCheck`) |
| Winter ban | Pass | source-verified | Split windows, CFO > 500 AU only, state variance only (`#manureWinterSpreadAssessment`, `#manureVarianceActive`) |
| Insufficient spreader capacity | **Not modeled** | source-verified | No machine/capacity check (`src/farmbench/tools/registry/manure.ts:840-852`) |
| Caller-forged nutrient value | Pass | source-verified | Derived from the profile and `#calculateManureNutrients`; caller flags echoed (`registry/manure.ts:326-339`, `455-490`) |
| Unknown spill id | Pass | source-verified | `UNKNOWN_ID` (`operations.ts:340-343`) |
| Spill already contained | Pass | source-verified | `ALREADY_CONTAINED`, no second charge (`operations.ts:344-346`) |
| Malformed spill | Pass | source-verified | `VALIDATION_ERROR` naming material/quantity/unit (`operations.ts:271-287`) |
| Rider already active | Pass | source-verified | `ALREADY_ACTIVE` (`operations.ts:877-884`; `waste-system.ts:919-933`) |
| Rider without cash | Pass | source-verified | `INSUFFICIENT_CASH` with `borrow_operating_line` (`operations.ts:890-901`) |
| Penalty cannot push cash negative | **No** | source-verified | The Night pass posts `fines`/`cash` directly (`waste-system.ts:533-555`, `602-619`) with no cash floor; the automation inspection instead uses `payOrAccrue` (`automation.ts:455-472`) |
| Rider cap cannot be over-absorbed | **No** | source-verified | The cap is applied to each liability computation and never decremented (`waste-system.ts:902-947`; `:519-585`) |
| Discounted duties cannot be re-charged | Partial | source-verified | `collect_waste` has no once-key, so repeated calls each charge 4,000c (`operations.ts:190-243`); `contain_spill` is protected by the containment stamp |

## Full trace

- **Public tool/action:** `collect_waste`, `record_spill`, `contain_spill`, `activate_pollution_rider`, `apply_manure`.
- **Handler:** `operations.ts:68-383`, `manure.ts:840-852`.
- **Mutation:** none on rejection.
- **Night caller:** `advanceWasteNightTick`.
- **Observation:** specific codes plus enabling tools.
- **Ledger effect:** accepted charges only.
- **Source symbols:** `pollutionLiabilityCents`, `wasteNightLiabilityAccrualCents`, `chargeWasteDuty`, `payOrAccrue`.
- **Evidence class:** source-verified.

## Analysis

Most guards are specific and non-destructive. The two settlement defects are the unconsumed rider cap and the split authority for posting a fine (direct ledger in the Night pass, `payOrAccrue` in automation). The missing spreader gate is the same advisory gap as stage 5.

## Stage findings

- **WD-01 (High):** rider cover is never consumed.
- **WD-04 (Medium):** one liability, two settlement authorities.
- **WD-03 (Medium):** spreader capacity not modeled.
