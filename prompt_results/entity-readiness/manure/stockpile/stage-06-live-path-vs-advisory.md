# Stage 6 - Live path versus advisory

## Verdict: fully functional

Every helper named in the prompt that matters to the stockpile has a live
production caller. The prompt's premise that `manureStorageSafe` and
`manureReconciliation` have no production callers is stale.

## Evidence matrix

| Symbol | Production callers (non-test) | Status | Source | Evidence |
| --- | --- | --- | --- | --- |
| `advanceManureStorageNight` | `finance-system.ts:198` (Night composer) | live | `manure-storage.ts:558` | source-verified |
| `manureReconciliation` | `advanceManureStorageNight`, `daysToFull`, `manureAlerts`, `manage_manure action:status` | live | `manure-storage.ts:446,567,708,1170`; `registry/manure-storage.ts:135` | source-verified |
| `manureStorageSafe` | `manureAlerts` freeboard branch; `applyManure` unsafe-store branch | live | `manure-storage.ts:1155`; `registry/manure.ts:612` | source-verified |
| `dailyManureKg` | `manage_manure action:status`, `daysToFull` fallback | live | `manure-storage.ts:710`; `registry/manure-storage.ts:133` | source-verified |
| `manureAlerts` | `observe-views.ts:3413` (observation), status tool | live | `manure-storage.ts:1127` | source-verified |
| `mmpCadenceView` | `manureAlerts`, `observe.ts:2833`, status tool | live | `manure-storage.ts:1180,1233` | source-verified |
| `mmpOverduePenaltyCents` | none | advisory / dead wrapper | `manure-storage.ts:1296-1301` | source-verified |

## Trace

- The stockpile's capacity, overflow and mass ledger are all driven by the live Night pass; there is no advisory-only storage path.
- `mmpOverduePenaltyCents` is an uncalled wrapper over `mmpCadenceView().overduePenaltyCents`; it is honestly a helper, not an implemented loop (recorded under SP-04).
- `manureStorageSafe` being called from `applyManure` means an unsafe store actively cuts spread efficacy and records a violation, so the freeboard concept is consequential even though the dedicated alert branch is unreachable (see stage 7).
