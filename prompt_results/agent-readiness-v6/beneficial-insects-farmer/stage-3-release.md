# Stage 3 - Release (release_beneficials, manage_greenhouse beneficials)

Verdict: **Partially functional** - consumed lot keeps its stored value; greenhouse guilds are missing. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `release_beneficials` in `fieldWorkToolEntries`; `manage_greenhouse action=beneficials` in `greenhouseToolEntries`. Beneficial aliases include `beneficialId`, `beneficial_id` and the greenhouse-only `beneficial`. |
| Reachable | pass | Requires an active crop targeted by the beneficial; the greenhouse path additionally requires an under-cover structure. |
| Executed | pass | `src/farmbench/engine/beneficials.ts#releaseBeneficials` validates crop fit, active-release cap (6; it filters expired first - resolved M-61-3), cash, then records a bounded dated release with a unique id (`uniqueBeneficialReleaseId`). |
| Effective | **partial** | When a `beneficial:<id>` inventory lot exists, `consumeBeneficialLot` decrements `quantity` but leaves `lot.valueCents` untouched (`src/farmbench/engine/state/storage-state.ts#InventoryLotState` stores value as a scalar), so the consumed input keeps its full book value after cash was charged (BI-01). |
| Observable / recoverable | pass | Rejections are specific (`INCOMPATIBLE_BENEFICIAL`, `INSUFFICIENT_INVENTORY`, `INSUFFICIENT_FUNDS`, `RECORD_CAP_EXCEEDED`); the greenhouse path rejects a duplicate release of the same organism on the same day (`beneficialReleasedToday`). |
| Settled / durable | **partial** | Cash posts once to `crop_protection`; the lot value is not written down. |
| Repeatable / economical | **partial** | Under cover, `beneficialTargetsCrop` rejects every organism for typical greenhouse crops because no beneficial targets their guilds; `releaseGreenhouseBeneficials` only counts dated records (BI-02). |

## Trace

- Tools: `release_beneficials {fieldId, beneficialId, lotId?}`, `manage_greenhouse {action:'beneficials', beneficialId|beneficial, lotId?}`.
- Handler: field-work and greenhouse registries.
- Engine: `releaseBeneficials`, `consumeBeneficialLot`, `isActiveBeneficialRelease`, `releaseGreenhouseBeneficials`, `beneficialTargetsCrop`.
- Persisted state: `field.beneficials` (active cap 6; globally unique ids), greenhouse `beneficialReleaseRecords`.
- Observation/alert: status and alerts.
- Ledger/NAV: `crop_protection` debit; inventory value.
- Exact symbols as above.

## Notes

BI-01 and BI-02 in findings-and-fixes.md.
