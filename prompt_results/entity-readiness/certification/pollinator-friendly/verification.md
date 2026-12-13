# Verification - pollinator friendly

## Method

Source-first audit of the current tree per the prompt contract:

1. Read the relevant non-test `lat.md/` sections (`compliance-trade.md` certifications and finance authority, `information-programs.md`, `marketing-channels.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`).
2. Traced `TOOL_REGISTRY` -> `certificationToolEntries` (`src/farmbench/tools/registry.ts:173`) -> `availableToolsForState` (`:955-979`) -> dispatch validation/aliasing -> handler -> engine -> Night -> observation -> scoring -> invariants.
3. Read exact source: `src/farmbench/engine/certifications.ts` (whole), `src/farmbench/tools/registry/certification.ts`, `src/farmbench/tools/registry/records.ts`, `src/farmbench/engine/operations-log.ts:1-270`, `src/farmbench/engine/ecosystem-markets.ts:100-280`, `src/farmbench/catalog/ecosystem-markets.ts:1-30`, `src/farmbench/catalog/data/ecosystem-markets/programs.json`, `src/farmbench/tools/registry/advanced-systems.ts:1920-1975`, `src/farmbench/engine/spray-ticket-terms.ts:480-590`, `src/farmbench/tools/registry-work-orders.ts:1790-2140`, `src/farmbench/engine/crop-completion-harvest.ts:380-395,600-640`, `src/farmbench/engine/field-history.ts`, `src/farmbench/engine/state/field-state.ts:115-170,430-445`, `src/farmbench/engine/state/invariants-extra.ts:875-940`, `src/farmbench/engine/observe-views.ts:1160-1300`, `src/farmbench/engine/observe-alerts.ts:670-720`, `src/farmbench/engine/scoring.ts:880-1030,1090-1145`, `src/farmbench/catalog/data/certifications/certifications.json:112-133`, `src/farmbench/catalog/data/markets/markets.json`.

## Persona / evidence parameters

| Parameter | Value |
|---|---|
| Seed | 42 (recorded; not executed) |
| Ruleset | `realism_v1` (`src/farmbench/runner/run-provenance.ts:67`) |
| Opening scenario | `standard` (`src/farmbench/runner/difficulty.ts:44`) |
| Horizon | 365 days |
| Runtime probe | **not re-probed** |

## Evidence classes

All material claims are **source-verified**. No runtime-probed, committed-artifact or historical claim establishes current status.

## Query log (read/grep only)

`pollinator_friendly`, `certificationPracticeReady`, `certificationLowDriftTicketRecorded`, `certificationHabitatWorkRecorded`, `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `readBack`, `bufferM`, `stopRule`, `habitat`, `ecosystemFieldPracticeEligible`, `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS`, `file_log_entry`, `filedByAgent`, `cropStand`, `fieldHistory`, `certificationRecordsComplete`, `certificationEvidenceCorroborated`, `certificationPremiumPct`, `expiresAt`, `certificationNavCents`.

## Not verified

- Runtime behaviour of the enrolment gate or the premium; profitability; a fixed-seed replay.
- Whether a normal agent would discover the optional spray-ticket fields without the tool description.

## Counts

Critical 0, High 0, Medium 4, Low 3. Overall **Partially functional**; economics **not established**.
