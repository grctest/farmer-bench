# Stage 6 — Manure and compliance (cow)

**Stage verdict:** Partially functional.

**Scope:** `get_mmp_status`, `apply_manure`, `manage_manure register/status/haul/sell/pile/turn/apply`, waste/dead-stock duties, setbacks, winter bans, Night fees, nutrient units, facility volume, application records, alerts and penalties.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/manure.ts#manureToolEntries`, `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries`, `src/farmbench/tools/registry/compliance.ts#get_mmp_status` (phase `*`) | source-verified | All registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Phase gate. |
| Handler | `src/farmbench/tools/registry/compliance.ts:662-675` | source-verified | MMP status read; filing charges fee only when late. |
| Engine mutation | `src/farmbench/engine/manure-management.ts#manureManagementStatus`, `src/farmbench/engine/manure-application.ts#manureSetbackCheck`, `#manureWinterSpreadAssessment`, `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` | source-verified | Nutrient units and storage. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Storage/manure night passes present. |
| Persisted state / invariants | `src/farmbench/engine/state/manure-invariants.ts#assertManureApplicationRecords` | source-verified | Application records bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | source-verified | MMP/dead-stock notices. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Haul and filing fees post. |

## Positive path

MMP status is reachable on a cattle-only run, setbacks and winter-spread assessments reject invalid applications, and storage/haul actions charge and persist records.

## Negative / guard path

MMP applicability is derived from scenario-installed CFO design capacity (`compliance.ts:661`), not from the agent's cattle head, so a cattle-only run can report applicability driven by unrelated opening facilities. `file_labour_compliance` charges a penalty only when a filing is already late; a never-filed obligation produces no Night charge in current source.

## Findings

- No new stage-unique source-verified defect; compliance framing is partial and disclosed above.
