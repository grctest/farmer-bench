# Stage 6: Manure and compliance

MMP status, field application, storage/haul/compost, setbacks, winter bans, fees and observations.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `get_mmp_status`, `apply_manure`, `manage_manure register|status|haul|sell|pile|turn|apply` (`registry/manure.ts#manureToolEntries`, `registry/manure-storage.ts#manureStorageToolEntries`). |
| Reachable | Verified | Animal-unit threshold `mmpApplicable` (500 AU), cash for fees. |
| Executed | Verified (symbol) | `engine/manure-management.ts#manureManagementStatus`, `#mmpCadenceStatus`; `engine/manure-storage.ts#advanceManureStorageNight`. |
| Effective | **Partial** | Setback (`manureSetbackCheck`) and winter-spread (`manureWinterSpreadAssessment`) gates are live in the manure tool, grazing and storage (`registry/manure.ts:481,552`; `engine/grazing.ts:679,811`; `engine/manure-storage.ts:998,1038`) — but synthetic NMP threshold enforcement is **disabled** (COW-B). |
| Observable | Verified (doc) | `manureReadinessObservation` merges MMP/storage/application records with enabling tools (COW-03 resolved). |
| Settled | Partial | Annual fees, overflow and haul costs post; not re-probed. |
| Repeatable | Verified (doc) | Records retained 5 years (`MMP_RECORD_RETENTION_YEARS`). |

## Trace

- Public tool/action: manure/MMP actions above.
- Registration/availability: manure and manure-storage groups.
- Handler: `src/farmbench/tools/registry/manure.ts`, `registry/manure-storage.ts`.
- Engine mutation: application records, storage volume, compost turns, fees.
- Scheduler/Night caller: `advanceManureStorageNight`.
- Persisted state/invariants: `assertManureApplicationRecords` (`engine/state/manure-invariants.ts`).
- Observation/alert: `manureReadinessObservation`; fee/overflow notices.
- Ledger/NAV: annual fee, haul and penalty postings.
- Source symbol: `src/farmbench/engine/manure-management.ts#SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT`.
- Evidence class: source-verified.

## Verdict

Partially functional. Setback and winter gates are real, but the synthetic NMP threshold is disclosed as disabled with no enforcement path, leaving a compliance gap.
