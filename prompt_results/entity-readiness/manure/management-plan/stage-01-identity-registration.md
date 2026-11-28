# Stage 1 — Identity and registration — MMP compliance

Verdict: **Partially functional**. Entity: `manure management plan`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Exposed | `manage_manure` / `action: register`, generated closed schema from `TOOL_ARG_KEYS_BY_NAME['manage_manure']` (action, facilityId/facility_id, kind, capacityKg)`, domain `field_work`, phase `M/A/E`; one registry entry (`tools/registry/manure-storage.ts:27-69`), provider-visible, no placeholder. | source-verified |
| Reachable | `availableToolsForState` filters by phase and domain prerequisite (`tools/registry.ts:714-731`); registration needs only cash ≥ `capacityKg × per parent facility kindc` and a unique id; no certification gate. | source-verified |
| Executed | Handler normalizes aliases via `stringArgAny`/`numberArg` and calls `registerManureFacility` (`manure-storage.ts:296-344`); rejects duplicate id `ALREADY_CONTAINED`, over-cap `RECORD_CAP_EXCEEDED` (MAX_MANURE_FACILITIES = 12), bad capacity `VALIDATION_ERROR`, no cash `INSUFFICIENT_FUNDS`. | source-verified |
| Effective | Stores `{kind:manure management plan, capacityKg, levelKg:0, conditionPct:100}`; posts one `storage` debit and `cash` credit via `pay` (`:205-252`); NAV-neutral until structured. | source-verified |
| Observable | `manage_manure action:status` publishes capacity, level and `daysToFull` (`tools/registry/manure-storage.ts:70-103`); `manureAlerts` publishes fill alerts (`manure-storage.ts:942-1029`). | source-verified |
| Settled | Ledger/cash posted once; `assertManureStorageState` requires unique ids, kind in the three-kind table and 1 ≤ level ≤ capacity (`invariants-extra.ts:1129-1188`). | source-verified |
| Repeatable | Registration is idempotent-safe by duplicate rejection; a second registration of the same id is non-destructive. | source-verified |

## Findings touching this stage

- **M-03 (Medium, open)** — Facility condition never decays; NAV carries full registration cost indefinitely. Fix: Add a bounded condition decay for `manureStorage.facilities` in a Night pass, or document the no-wear policy and lock the NAV basis explicitly in `lat.md/environmental-systems.md`.
- **M-04 (Medium, open)** — No scouting/status surface beyond `manage_manure action:status`. Fix: Add facility fill/days-to-full to `scout_field`, or document `manage_manure action:status` as the sole facility read in `lat.md/environmental-systems.md`.
- **M-05 (Low, open)** — Storage invariant hardcodes facility/windrow/haul caps. Fix: Import the named constants into `invariants-extra.ts` and add a bounded feedstock-vs-facility mass-reconciliation check.
- **M-06 (Low, open)** — Prompt identity premise is stale: facility, species and duty tables are distinct. Fix: In audit prompts and facing docs, name `MANURE_STORAGE_KINDS` as the sole pricing/capacity authority for manure management plan, with `MANURE_PROFILE_BANDS`/`WASTE_DUTY_REGULATIONS` identified as separate species and duty tables.

## Source anchors

- `src/farmbench/engine/manure-storage.ts#MANURE_STORAGE_KINDS` (manure management plan: 18,000 (largest storage kind)c fine, per parent facility kindc/kg capacity)
- `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` / `#haulManure` / `#applyFinishedCompost`
- `src/farmbench/engine/compliance.ts#sweepMmpDeadlines`; `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`
- `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState`; `src/farmbench/engine/state/manure-invariants.ts#assertManureManagementPlanState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (two catalog manure facility instances, optional `manureStorage` seam registered by the agent), horizon one 365-day crop year with a second-year replay for durability. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, source mtimes 2026-11-28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs and suggest probes; they do not establish current status. Success at runtime is never claimed from source alone.
