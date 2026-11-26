# Stage 01 — Identity and registration — manure stockpile

Gate classification: **Exposed Pass; Reachable Partial; Effective Partial (F-01)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `stockpile` priced 8,000¢ fine (smallest) | `engine/manure-storage.ts#MANURE_STORAGE_KINDS:40-44` |
| source-verified: 0.4¢/kg capacity cost (cheapest) | `manure-storage.ts#MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY:208-214`, `#manureFacilityRegistrationCostCents:217-230` |
| source-verified: `MAX_MANURE_FACILITIES = 12` | `manure-storage.ts:53`, `:254-256` |
| source-verified/absent: no compliance write on registration | `manure-storage.ts#registerManureFacility:233-280` vs `manure-management.ts#manureManagementStatus:73-114` |
| source-verified/absent: no `stockpile` in profile/regulation tables | `manure-application.ts:37-66`, `waste-system.ts:439-491` |
| source-verified/absent: no scouting read | `tools/registry/field-work.ts:403`, `tools/registry/wildlife.ts:28` |
| committed-artifact: optional storage seam | `lat.md/environmental-systems.md#Manure storage and valorization:37-41` |

## Full implementation trace

Public tool/action: `manage_manure action:register kind:stockpile` (field_work, M/A/E), aliases `verb`/`facility_id`/`capacityKg`.

Schema/registration: one `manureStorageToolEntries` entry (`tools/registry/manure-storage.ts:26-197`); `TOOL_REGISTRY` uniqueness asserted (`registry.ts:452-462`).

Availability: no state predicate; cash ≥ cost, M/A/E.

Handler → engine mutation: validates kind/capacity/id, rejects with registered codes (`VALIDATION_ERROR`, `ALREADY_CONTAINED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`), posts `storage` debit / `cash` credit, appends `ManureFacilityRecord`.

Scheduler/Night: `advanceManureStorageNight` reads the record at `finance-system.ts:147`.

Observation/alert: `manage_manure action:status` + `manureAlerts` fill alerts.

Ledger/NAV/settlement: balanced posting; `scoring.ts#navCore:722-743` has no facility bucket.

Invariants: `assertManureStorageState` (`state/invariants-extra.ts:1064-1123`) caps 12/12/24 and checks kind/level.

Evidence class: source-verified; no runtime probe.

## Conclusion

The cheapest facility is genuinely registerable and priced. There is no stockpile-specific deadline or setback state: applicable gates are the generic `apply_manure` rules, not a facility-bound compliance record.
