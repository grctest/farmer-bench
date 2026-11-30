# Stage 4 — Compliance and deadlines — Waste duty

Verdict: **Partially functional**. All evidence **source-verified** against current `src/`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Exposed | `get_waste_status`; enabling tools `collect_waste`/`contain_spill`; `get_mmp_status`/`file_report` for MMP duties. | source-verified |
| Constants | `WASTE_COLLECTION_INTERVAL_DAYS = 7`, `NOTICE_TO_COMPLY_DAYS = 14`, `DEAD_STOCK_DEADLINE_MIN_HOURS = 24`/`MAX_HOURS = 72` (`waste-system.ts:27,33,58-60`); `POLLUTION_RIDER_DEFAULT_CAP_CENTS = 0` (`:648`). | source-verified |
| Executed | `advanceWasteNightTick` (`waste-system.ts:346+`) posts one `COLLECTION_MISSED`/year and spill/notice fines via markers; `wasteInspectionOutcome` (`:687-724`) from `automation.ts:320`. | source-verified |
| Specific notice | Dated, marker-deduped notices with enabling tools (`observe-alerts.ts:2310-2312`); construction-review codes mapped to `file_report` (M-01 fixed). | source-verified |
| Rider path | `pollutionLiabilityCents` (`:656-670`) requires `riderActive`; production caller omits it → liability always base penalty (M-09). | source-verified |
| Dead stock | Compounding poster gated to `realism_v1`/seam (`livestock-husbandry.ts:1496-1497`) — M-10. | source-verified |
| Settlement | Fines debit `fines`, credit `cash` once via `postLedgerEntry`. | source-verified |

Findings: **M-09** (High, rider never activated), **M-10** (Medium, realism gate).

Now fixed: **M-01** (`observe-alerts.ts:2310-2311`), **M-02** (`manure-invariants.ts:207`).

Anchors: `waste-system.ts#advanceWasteNightTick`, `#wasteInspectionOutcome`, `#pollutionLiabilityCents`; `automation.ts:320-327`; `livestock-husbandry.ts#advanceDisposalCompounding`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — M-09 resolved; M-10 disposal compounding gated to realism_v1**. Current authority/authorities: `manure-management.ts#mmpCadenceStatus`, `manureManagementStatus`, `MMP_RECORD_RETENTION_YEARS`. No dispatcher probe, live provider, `bun test` or full suite was run.
