# Stage 03 — Hauling, composting and land return — MMP

Gate classification: **Executed Pass for adjacent tools; Effective Partial (F-02, F-03, F-12)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: application records counted by MMP status | `manure-management.ts:127-128`, `:163` (`manureApplicationRecordCount`) |
| source-verified: filings capture application record ids | `tools/registry/compliance.ts:151-177` |
| source-verified: haul/compost/apply live | `manure-storage.ts:477-714`, `tools/registry/manure-storage.ts:98-191` |
| source-verified: lot resale double-credit | `tools/registry/manure.ts#sellBulkLot:104-116` |

## Full implementation trace

Public tool/action: `apply_manure`, `manage_manure action:haul|sell|pile|turn|apply`, `sell_bulk_lot`, `file_report report_type:mmp`.

Schema/registration: all single entries; closed schemas cover aliases.

Availability: filing requires ≥500 AU; application requires field/herd; no MMP precondition on hauling.

Handler → engine mutation: `apply_manure` writes `compliance.manureApplicationRecords`; filing snapshots their ids into `manureManagementPlan.filings`; haul/compost mutate the separate storage seam.

Scheduler/Night: `advanceManureStorageNight` reads application records for drawdown; MMP sweep ignores them.

Observation/alert: `get_manure_applications` lists records.

Ledger/NAV/settlement: haul and amendment postings real; MMP fee posting separate.

Invariants: record shape validated by `state/manure-invariants.ts#assertManureApplicationRecords`.

Evidence class: source-verified; no runtime probe.

## Conclusion

Land-return tools are live and their records are consumed by MMP filings as evidence, but MMP itself owns no hauling/composting behavior; the adjacent storage loop carries the double-drawdown and double-sale defects.
