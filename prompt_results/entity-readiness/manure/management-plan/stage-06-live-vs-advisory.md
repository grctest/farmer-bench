# Stage 6 - Live path versus advisory

`manureManagementStatus` must return `mmp_required|safo_exempt` with filing and annual-update status, and any documented-but-uncalled helper must be identified honestly.

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Classification field | Pass | source-verified | `src/farmbench/engine/manure-management.ts:283-290` returns `mmpRequired` and `classification: 'mmp_required' | 'safo_exempt'` |
| Initial filing status | Pass | source-verified | `initialFilingStatus` required_not_filed/filed/not_required (`:291-295`) |
| Annual update status | Pass | source-verified | `annualUpdateStatus` (`:303-311`) plus `annualFeeDueYearIndices` (`:268-272`) |
| Cadence authority is live | Pass | source-verified | `#mmpCadenceStatus:160-188` called from `manureManagementStatus:281` (the prompt's named "new" authority) |
| Needs catalog | Pass (documented) | source-verified | `manureManagementStatus(state, catalog)` reads animal facility definitions; a missing facility is warned, not thrown (`:236-249`, `facilityWarnings` at `:330`) |
| Exposed to the agent | Pass | source-verified | `get_mmp_status` (`src/farmbench/tools/registry/compliance.ts:778-...`); `get_waste_status`; `manage_manure` storage status includes `mmpCadence` (`src/farmbench/tools/registry/manure-storage.ts:167`) |
| Prompt-named helpers have callers | Pass (corrected) | source-verified | `manureStorageSafe` is called at `manure-storage.ts:1199` and `registry/manure.ts:623`; `manureReconciliation` at `manure-storage.ts:567`, `713`, `1214` and `registry/manure-storage.ts:135` - contrary to the prompt's "appear to have no production callers" |

## Full trace

- **Public tool/action:** `get_mmp_status`, `get_waste_status`, `manage_manure`.
- **Handler:** `src/farmbench/tools/registry/compliance.ts:778-...`; `src/farmbench/tools/registry/operations.ts:71-...`.
- **Mutation:** none (read).
- **Night caller:** `sweepMmpDeadlines` reads the same plan seam (`src/farmbench/engine/compliance.ts:626-638`).
- **Observation:** the status payloads above.
- **Ledger effect:** none.
- **Source symbols:** `manureManagementStatus`, `mmpCadenceStatus`, `mmpCadenceWindow`.
- **Evidence class:** source-verified.

## Analysis

The live path is honest and documented: classification, initial filing, annual update, arrears, construction review and cadence all come from persisted state, and the payload labels fee collection and filing as provisional simulation. The two helpers the prompt suspected of being dead are in fact called on production paths.

## Stage findings

None.
