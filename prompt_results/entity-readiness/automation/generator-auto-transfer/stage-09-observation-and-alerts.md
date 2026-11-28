# Stage 9 — Observation and alerts (`generator_auto_transfer`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| get_automation_status discloses full asset state | operations.ts#get_automation_status | source-verified | pass |
| buildObservation publishes condition alerts and reserve alert | observe-views.ts (lines 2915, 2954) | source-verified | pass |
| test-only helper claim refuted | operations.ts / observe-views.ts call sites | source-verified | pass |

## Complete trace

- **Status tool:** `get_automation_status` returns assets (with `wornOut`, `serviceDue`, `enablingTool`), profiles, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `labour`, `service`, `conditionAlerts` and `security` (camerasPowered, theftDeterrenceFactor). [source-verified]
- **Observation tail:** `observe-views.ts` calls `lowGeneratorReserveAlert` (line 2915) and `automationAssetConditionAlerts` (line 2954) so alerts reach the agent without a dedicated tool call. [source-verified]
- **Last execution:** each Night emits `AUTOMATION_EXECUTED` notices with the rule id, kind and reason; condition/service alerts name the next enabling tool. [source-verified]
- **Refutation:** the prompt's "test-only callers" suspicion is refuted for all three helpers. [source-verified]

## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.
