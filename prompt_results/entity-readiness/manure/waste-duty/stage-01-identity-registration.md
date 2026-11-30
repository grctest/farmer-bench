# Stage 1 — Identity and registration — Waste duty

Verdict: **Partially functional**. All evidence **source-verified** against current `src/` (HEAD `b170effb`).

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Exposed | `manage_manure action:register` in one registry entry (`tools/registry/manure-storage.ts:27-69`), field_work / M-A-E, provider-visible; duty catalogue exposed via `get_waste_status`. | source-verified |
| Reachable | Cash ≥ `capacityKg × MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY[kind]`; unique id; no certification gate. | source-verified |
| Executed | `registerManureFacility` (`manure-storage.ts:334-382`) rejects `VALIDATION_ERROR`/`ALREADY_CONTAINED`/`RECORD_CAP_EXCEEDED` (12)/`INSUFFICIENT_FUNDS`. | source-verified |
| Effective | Stores `{kind, capacityKg, levelKg: 0, conditionPct: 100}` (`:374`); one `storage`/`cash` posting; NAV now condition-priced (`scoring-nav-helpers.ts:58-70`). | source-verified |
| Observable | `manage_manure action:status` (registry `:70-115`); `manureAlerts` (`:1033-1120`). | source-verified |
| Settled | `assertManureStorageState` bounds level and unique ids (`invariants-extra.ts:1129-1164`). | source-verified |
| Repeatable | Duplicate rejected non-destructively. | source-verified |

Findings: **M-04** (Medium, no scout read), **M-05** (Low, hardcoded caps), **M-06** (Low, stale premise).

Anchors: `manure-storage.ts#MANURE_STORAGE_KINDS`, `#registerManureFacility`; `waste-system.ts#WASTE_DUTY_REGULATIONS`; `invariants-extra.ts#assertManureStorageState`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `manure-storage.ts#MANURE_STORAGE_KINDS`, `MANURE_PROFILE_BANDS`, `waste-system.ts#WASTE_DUTY_REGULATIONS (distinct tables)`. No dispatcher probe, live provider, `bun test` or full suite was run.
